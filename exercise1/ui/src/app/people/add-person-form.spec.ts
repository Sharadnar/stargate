import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { StargateApi } from '../core/stargate-api';
import { AddPersonForm } from './add-person-form';

describe('AddPersonForm', () => {
  const addPerson = vi.fn((): Observable<unknown> => of({}));

  async function submitName(name: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [{ provide: StargateApi, useValue: { addPerson } }],
    });
    const fixture = TestBed.createComponent(AddPersonForm);
    await fixture.whenStable();

    const page: HTMLElement = fixture.nativeElement;
    const input = page.querySelector('input')!;
    input.value = name;
    input.dispatchEvent(new Event('input'));
    page.querySelector('button')!.click();
    await fixture.whenStable();
    return page;
  }

  beforeEach(() => addPerson.mockClear());

  it("shows the API's reason when it rejects a name", async () => {
    const rejection = new HttpErrorResponse({ status: 409, error: { message: 'Name is taken.' } });
    addPerson.mockReturnValueOnce(throwError(() => rejection));
    const page = await submitName('Samantha Carter');
    expect(addPerson).toHaveBeenCalledWith('Samantha Carter');
    expect(page.textContent).toContain('Name is taken.');
    expect(page.textContent).not.toContain('added');
  });

  // Tests SAFE-1.4
  it('refuses a blank name', async () => {
    const page = await submitName('   ');
    expect(page.textContent).toContain('Enter a name.');
    expect(addPerson).not.toHaveBeenCalled();
  });

  it('saves a new name without the extra spaces and confirms it', async () => {
    const page = await submitName(' Daniel Jackson ');
    expect(addPerson).toHaveBeenCalledWith('Daniel Jackson');
    expect(page.textContent).toContain('Daniel Jackson added.');
  });
});
