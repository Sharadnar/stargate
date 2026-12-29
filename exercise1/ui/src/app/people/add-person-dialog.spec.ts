import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { StargateApi } from '../core/stargate-api';
import { stubDialog } from '../../testing/stub-dialog';
import { AddPersonDialog } from './add-person-dialog';

const rejection = (message: string) =>
  throwError(() => new HttpErrorResponse({ status: 409, error: { message } }));

describe('AddPersonDialog', () => {
  const addPerson = vi.fn((): Observable<unknown> => of({}));
  const addDuty = vi.fn((): Observable<unknown> => of({}));
  const saved = vi.fn();
  let fixture: ComponentFixture<AddPersonDialog>;
  let page: HTMLElement;

  function fill(controlName: string, value: string): void {
    const input = page.querySelector<HTMLInputElement>(`[formControlName=${controlName}]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function checkAstronaut(): Promise<void> {
    page.querySelector<HTMLInputElement>('[type=checkbox]')!.click();
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    page.querySelector<HTMLButtonElement>('[type=submit]')!.click();
    await fixture.whenStable();
  }

  const isOpen = () => page.querySelector('dialog')!.open;

  beforeAll(stubDialog);

  beforeEach(async () => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [{ provide: StargateApi, useValue: { addPerson, addDuty } }],
    });
    fixture = TestBed.createComponent(AddPersonDialog);
    fixture.componentInstance.saved.subscribe(saved);
    page = fixture.nativeElement;
    await fixture.whenStable();
    fixture.componentInstance.open();
    await fixture.whenStable();
  });

  it('saves a new name without the extra spaces, then closes', async () => {
    fill('name', ' Daniel Jackson ');
    await submit();
    expect(addPerson).toHaveBeenCalledWith('Daniel Jackson');
    expect(addDuty).not.toHaveBeenCalled();
    expect(saved).toHaveBeenCalledWith('Daniel Jackson');
    expect(isOpen()).toBe(false);
  });

  it('saves nothing when cancelled, and starts empty next time', async () => {
    fill('name', 'Daniel Jackson');
    page.querySelector<HTMLButtonElement>('.secondary')!.click();
    expect(isOpen()).toBe(false);
    expect(addPerson).not.toHaveBeenCalled();

    fixture.componentInstance.open();
    expect(page.querySelector<HTMLInputElement>('[formControlName=name]')!.value).toBe('');
  });

  // Tests SAFE-1.4
  it('refuses a blank name', async () => {
    fill('name', '   ');
    await submit();
    expect(page.textContent).toContain('Enter a name.');
    expect(addPerson).not.toHaveBeenCalled();
  });

  // Tests SAFE-1.4
  it('asks for the missing details of an astronaut before saving anything', async () => {
    fill('name', 'Daniel Jackson');
    await checkAstronaut();
    await submit();
    expect(page.textContent).toContain('Enter a rank, a duty title and a start date.');
    expect(addPerson).not.toHaveBeenCalled();
  });

  // Tests UI-2.2
  it("shows the API's reason and stays open when it rejects a name", async () => {
    addPerson.mockReturnValueOnce(rejection('Name is taken.'));
    fill('name', 'Samantha Carter');
    await submit();
    expect(page.textContent).toContain('Name is taken.');
    expect(saved).not.toHaveBeenCalled();
    expect(isOpen()).toBe(true);
  });

  // Tests UI-2.2
  it('adds the person only once when their duty is rejected and tried again', async () => {
    addDuty.mockReturnValueOnce(rejection('Starts too early.'));
    fill('name', 'Daniel Jackson');
    await checkAstronaut();
    fill('rank', 'Civilian');
    fill('title', 'Archaeologist');
    fill('startDate', '1997-07-27');
    await submit();
    expect(page.textContent).toContain(
      "Daniel Jackson was added, but the duty wasn't. Starts too early.",
    );
    expect(isOpen()).toBe(true);

    await submit();
    expect(addPerson).toHaveBeenCalledTimes(1);
    expect(addDuty).toHaveBeenLastCalledWith({
      name: 'Daniel Jackson',
      rank: 'Civilian',
      dutyTitle: 'Archaeologist',
      dutyStartDate: '1997-07-27',
    });
    expect(isOpen()).toBe(false);
  });
});
