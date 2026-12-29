import { Component, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Observable, concatMap, of, tap } from 'rxjs';
import { notBlank } from '../core/not-blank';
import { StargateApi, describeError } from '../core/stargate-api';

/**
 * A pop-up for adding a person and, for an astronaut, their first duty. The API saves these
 * separately, so the person can be saved when the duty is rejected. The pop-up then stays open so
 * the duty can be corrected.
 */
@Component({
  selector: 'app-add-person-dialog',
  imports: [ReactiveFormsModule],
  templateUrl: './add-person-dialog.html',
  styleUrl: './add-person-dialog.css',
})
export class AddPersonDialog {
  private readonly api = inject(StargateApi);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** Emits the person's name each time something is saved. */
  readonly saved = output<string>();

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: notBlank }),
    isAstronaut: new FormControl(false, { nonNullable: true }),
    duty: new FormGroup({
      rank: new FormControl('', { nonNullable: true, validators: notBlank }),
      title: new FormControl('', { nonNullable: true, validators: notBlank }),
      startDate: new FormControl('', { nonNullable: true, validators: notBlank }),
    }),
  });
  protected readonly personSaved = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  open(): void {
    if (!this.saving()) this.reset();
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  /** A disabled group isn't validated, so the duty's fields are only required for an astronaut. */
  protected toggleAstronaut(): void {
    const { isAstronaut, duty } = this.form.controls;
    if (isAstronaut.value) duty.enable();
    else duty.disable();
  }

  protected submit(): void {
    this.error.set(this.missingDetails());
    if (this.error()) return;

    const name = this.form.controls.name.value.trim();
    this.saving.set(true);
    this.savePerson(name)
      .pipe(concatMap(() => this.saveDuty(name)))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.close();
          this.saved.emit(name);
        },
        error: (error: unknown) => {
          this.saving.set(false);
          const reason = describeError(error);
          if (this.personSaved()) {
            this.error.set(`${name} was added, but the duty wasn't. ${reason}`);
            this.saved.emit(name);
          } else {
            this.error.set(reason);
          }
        },
      });
  }

  private reset(): void {
    this.form.reset();
    this.form.controls.name.enable();
    this.form.controls.duty.disable();
    this.personSaved.set(false);
    this.error.set('');
  }

  private missingDetails(): string {
    const { name, duty } = this.form.controls;
    if (name.invalid) return 'Enter a name.';
    return duty.invalid ? 'Enter a rank, a duty title and a start date.' : '';
  }

  /** Skipped once the person is saved, so trying the duty again doesn't add them twice. */
  private savePerson(name: string): Observable<unknown> {
    if (this.personSaved()) return of(null);
    return this.api.addPerson(name).pipe(
      tap(() => {
        this.personSaved.set(true);
        this.form.controls.name.disable();
      }),
    );
  }

  private saveDuty(name: string): Observable<unknown> {
    const { isAstronaut, duty } = this.form.getRawValue();
    if (!isAstronaut) return of(null);
    return this.api.addDuty({
      name,
      rank: duty.rank.trim(),
      dutyTitle: duty.title.trim(),
      dutyStartDate: duty.startDate,
    });
  }
}
