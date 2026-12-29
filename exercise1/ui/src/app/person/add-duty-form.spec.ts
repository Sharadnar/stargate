import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { Person } from '../core/models';
import { StargateApi } from '../core/stargate-api';
import { AddDutyForm } from './add-duty-form';

const astronaut: Person = {
  personId: 1,
  name: 'Samantha Carter',
  currentRank: 'Major',
  currentDutyTitle: 'Mission Specialist',
  careerStartDate: '1997-07-27T00:00:00',
  careerEndDate: null,
};

describe('AddDutyForm', () => {
  const addDuty = vi.fn((): Observable<unknown> => of({}));
  let fixture: ComponentFixture<AddDutyForm>;
  let page: HTMLElement;

  async function show(person: Person): Promise<void> {
    TestBed.configureTestingModule({
      providers: [{ provide: StargateApi, useValue: { addDuty } }],
    });
    fixture = TestBed.createComponent(AddDutyForm);
    fixture.componentRef.setInput('person', person);
    await fixture.whenStable();
    page = fixture.nativeElement;
  }

  function fill(controlName: string, value: string): void {
    const input = page.querySelector<HTMLInputElement>(`[formControlName=${controlName}]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function submit(): Promise<void> {
    page.querySelector('button')!.click();
    await fixture.whenStable();
  }

  beforeEach(() => addDuty.mockClear());

  // Tests UI-2.2
  it('saves a duty and confirms it', async () => {
    await show(astronaut);
    fill('rank', 'Colonel');
    fill('title', 'Commander');
    fill('startDate', '2004-07-09');
    await submit();
    expect(addDuty).toHaveBeenCalledWith({
      name: 'Samantha Carter',
      rank: 'Colonel',
      dutyTitle: 'Commander',
      dutyStartDate: '2004-07-09',
    });
    expect(page.textContent).toContain('Duty added for Samantha Carter.');
  });

  // Tests SAFE-1.4
  it('asks for missing details', async () => {
    await show(astronaut);
    await submit();
    expect(page.textContent).toContain('Enter a rank, a duty title and a start date.');
    expect(addDuty).not.toHaveBeenCalled();
  });

  // Tests UI-2.2
  it("shows the API's reason and keeps the details when it rejects a duty", async () => {
    const rejection = new HttpErrorResponse({
      status: 400,
      error: { message: 'Starts too early.' },
    });
    addDuty.mockReturnValueOnce(throwError(() => rejection));
    await show(astronaut);
    fill('rank', 'Colonel');
    fill('title', 'Commander');
    fill('startDate', '1990-01-01');
    await submit();
    expect(page.textContent).toContain('Starts too early.');
    expect(page.textContent).not.toContain('Duty added');
    expect(page.querySelector<HTMLInputElement>('[formControlName=rank]')!.value).toBe('Colonel');
  });

  it('records a retirement at the current rank', async () => {
    await show(astronaut);
    page.querySelector<HTMLInputElement>('[type=checkbox]')!.click();
    fill('startDate', '2010-01-01');
    await submit();
    expect(addDuty).toHaveBeenCalledWith({
      name: 'Samantha Carter',
      rank: 'Major',
      dutyTitle: 'RETIRED',
      dutyStartDate: '2010-01-01',
    });
  });
});
