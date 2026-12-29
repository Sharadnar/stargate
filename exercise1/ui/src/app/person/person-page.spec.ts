import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { CareerResponse } from '../core/models';
import { StargateApi } from '../core/stargate-api';
import { PersonPage } from './person-page';

const retiree: CareerResponse = {
  person: {
    personId: 1,
    name: 'George Hammond',
    currentRank: 'Major General',
    currentDutyTitle: 'RETIRED',
    careerStartDate: '1995-03-01T00:00:00',
    careerEndDate: '2004-07-09T00:00:00',
  },
  astronautDuties: [
    {
      id: 1,
      rank: 'Major General',
      dutyTitle: 'Base Commander',
      dutyStartDate: '1995-03-01T00:00:00',
      dutyEndDate: '2004-07-09T00:00:00',
    },
  ],
};

const newcomer: CareerResponse = {
  person: {
    personId: 2,
    name: 'Catherine Langford',
    currentRank: null,
    currentDutyTitle: null,
    careerStartDate: null,
    careerEndDate: null,
  },
  astronautDuties: [],
};

describe('PersonPage', () => {
  const getCareer = vi.fn((_name: string): Observable<CareerResponse> => of(retiree));
  const addDuty = vi.fn(() => of({}));
  let fixture: ComponentFixture<PersonPage>;
  let page: HTMLElement;

  async function show(name: string): Promise<void> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StargateApi, useValue: { getCareer, addDuty } }],
    });
    fixture = TestBed.createComponent(PersonPage);
    fixture.componentRef.setInput('name', name);
    page = fixture.nativeElement;
    await fixture.whenStable();
  }

  beforeEach(() => getCareer.mockReset().mockImplementation(() => of(retiree)));

  it('shows a career and its duties', async () => {
    await show('George Hammond');
    expect(getCareer).toHaveBeenCalledWith('George Hammond');
    expect(page.querySelector('app-status-badge')!.textContent).toContain('Retired');
    expect(page.querySelector('dl')!.textContent).toContain('9 Jul 2004');
    expect(page.querySelector('app-duty-timeline')!.textContent).toContain('Base Commander');
  });

  it('shows no career for someone who was never an astronaut', async () => {
    getCareer.mockReturnValue(of(newcomer));
    await show('Catherine Langford');
    expect(page.textContent).toContain('Catherine Langford has never held an astronaut duty.');
    expect(page.querySelector('app-duty-timeline')).toBeNull();
  });

  it("says when there's no one with that name", async () => {
    getCareer.mockReturnValue(of({ person: null }));
    await show('Nobody');
    expect(page.textContent).toContain('There\'s no one named "Nobody" in the system.');
    expect(page.querySelector('app-load-error')).toBeNull();
  });

  it('still confirms the save and shows the career when the refresh fails', async () => {
    await show('George Hammond');
    getCareer.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    for (const [control, value] of [
      ['rank', 'Major General'],
      ['title', 'Advisor'],
      ['startDate', '2006-01-01'],
    ]) {
      const input = page.querySelector<HTMLInputElement>(`[formControlName=${control}]`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    page.querySelector<HTMLButtonElement>('app-add-duty-form button')!.click();
    await fixture.whenStable();

    expect(page.textContent).toContain('Duty added for George Hammond.');
    expect(page.textContent).toContain('These details may be out of date.');
    expect(page.querySelector('h1')!.textContent).toContain('George Hammond');
  });

  // Tests UI-2.1
  it("doesn't show the previous person while the next one loads", async () => {
    await show('George Hammond');
    getCareer.mockReturnValue(new Subject());
    fixture.componentRef.setInput('name', 'Catherine Langford');
    fixture.detectChanges();
    expect(page.textContent).toContain('Loading Catherine Langford…');
    expect(page.textContent).not.toContain('George Hammond');
  });
});
