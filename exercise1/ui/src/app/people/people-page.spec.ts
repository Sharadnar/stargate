import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { Person } from '../core/models';
import { StargateApi } from '../core/stargate-api';
import { stubDialog } from '../../testing/stub-dialog';
import { GateStatus } from '../gate/gate-status';
import { PeoplePage } from './people-page';

const person = (personId: number, name: string): Person => ({
  personId,
  name,
  currentRank: null,
  currentDutyTitle: null,
  careerStartDate: null,
  careerEndDate: null,
});

const astronaut: Person = {
  ...person(1, 'Samantha Carter'),
  currentRank: 'Major',
  currentDutyTitle: 'Mission Specialist',
};

const everyone = [person(1, 'Samantha Carter'), person(2, 'Daniel Jackson')];
const unreachable = () => throwError(() => new HttpErrorResponse({ status: 0 }));

describe('PeoplePage', () => {
  const getPeople = vi.fn((): Observable<Person[]> => of(everyone));
  const addPerson = vi.fn(() => of({}));
  let fixture: ComponentFixture<PeoplePage>;
  let page: HTMLElement;

  async function show(): Promise<void> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StargateApi, useValue: { getPeople, addPerson } }],
    });
    fixture = TestBed.createComponent(PeoplePage);
    page = fixture.nativeElement;
    await fixture.whenStable();
  }

  const names = () => [...page.querySelectorAll('td a')].map((link) => link.textContent);

  function type(selector: string, value: string): void {
    const input = page.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function chooseStatus(status: string): void {
    const select = page.querySelector('select')!;
    select.value = status;
    select.dispatchEvent(new Event('change'));
  }

  async function addSomeone(): Promise<void> {
    page.querySelector<HTMLButtonElement>('.tools button')!.click();
    type('[formControlName=name]', 'Jonas Quinn');
    page.querySelector<HTMLButtonElement>('dialog [type=submit]')!.click();
    await fixture.whenStable();
  }

  beforeAll(stubDialog);
  beforeEach(() => getPeople.mockReset().mockImplementation(() => of(everyone)));

  it('lists everyone by name, linked to their page', async () => {
    await show();
    expect(names()).toEqual(['Daniel Jackson', 'Samantha Carter']);
    expect(page.querySelector('td a')!.getAttribute('href')).toBe('/people/Daniel%20Jackson');
  });

  it.each([
    ['name', 'CARTER'],
    ['rank', 'major'],
    ['duty', 'specialist'],
  ])('searches by %s', async (_field, text) => {
    getPeople.mockReturnValue(of([astronaut, person(2, 'Daniel Jackson')]));
    await show();
    type('[type=search]', text);
    await fixture.whenStable();
    expect(names()).toEqual(['Samantha Carter']);
  });

  it('filters by status', async () => {
    getPeople.mockReturnValue(of([astronaut, person(2, 'Daniel Jackson')]));
    await show();
    chooseStatus('Not an astronaut');
    await fixture.whenStable();
    expect(names()).toEqual(['Daniel Jackson']);
  });

  it('shows everyone again when the filters are cleared', async () => {
    await show();
    type('[type=search]', 'nobody');
    chooseStatus('Retired');
    await fixture.whenStable();
    expect(page.textContent).toContain('No one matches these filters.');

    page.querySelector<HTMLButtonElement>('.message button')!.click();
    await fixture.whenStable();
    expect(names()).toHaveLength(2);
    expect(page.querySelector<HTMLInputElement>('[type=search]')!.value).toBe('');
    expect(page.querySelector('select')!.value).toBe('');
  });

  it('tells the gate the result once typing pauses', async () => {
    await show();
    const searched = vi.spyOn(TestBed.inject(GateStatus), 'searched');
    vi.useFakeTimers();
    try {
      for (const text of ['n', 'no', 'nobody']) {
        type('[type=search]', text);
        TestBed.tick();
        vi.advanceTimersByTime(200);
      }
      expect(searched).not.toHaveBeenCalled();
      vi.advanceTimersByTime(300);
      expect(searched.mock.calls).toEqual([[false]]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('says when there are no people', async () => {
    getPeople.mockReturnValue(of([]));
    await show();
    expect(page.textContent).toContain('No people yet.');
  });

  it('refreshes the list after adding someone', async () => {
    await show();
    getPeople.mockReturnValue(of([...everyone, person(3, 'Jonas Quinn')]));
    await addSomeone();
    expect(names()).toContain('Jonas Quinn');
  });

  it('still confirms the save and shows the list when the refresh fails', async () => {
    await show();
    getPeople.mockImplementation(unreachable);
    await addSomeone();
    expect(page.textContent).toContain('Jonas Quinn added.');
    expect(page.textContent).toContain('This list may be out of date.');
    expect(names()).toHaveLength(2);
  });

  // Tests UI-2.1, UI-2.2
  it('shows that a retry is running, then its result', async () => {
    getPeople.mockImplementation(unreachable);
    await show();
    expect(page.textContent).toContain("Can't reach the Stargate API.");

    const retry = new Subject<Person[]>();
    getPeople.mockReturnValue(retry);
    const button = page.querySelector<HTMLButtonElement>('app-load-error button')!;
    button.click();
    fixture.detectChanges();
    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain('Trying again…');

    retry.next(everyone);
    retry.complete();
    await fixture.whenStable();
    expect(page.querySelector('app-load-error')).toBeNull();
    expect(names()).toHaveLength(2);
  });
});
