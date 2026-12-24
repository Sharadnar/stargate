import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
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
  const addDuty = vi.fn(() => of({}));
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

  it('asks for missing details', async () => {
    await show(astronaut);
    await submit();
    expect(page.textContent).toContain('Enter a rank, a duty title and a start date.');
    expect(addDuty).not.toHaveBeenCalled();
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
