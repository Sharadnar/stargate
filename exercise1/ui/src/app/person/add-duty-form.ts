import { Component, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RETIRED } from '../core/career-status';
import { Person } from '../core/models';
import { notBlank } from '../core/not-blank';
import { StargateApi, describeError } from '../core/stargate-api';

@Component({
  selector: 'app-add-duty-form',
  imports: [ReactiveFormsModule],
  templateUrl: './add-duty-form.html',
  styleUrl: './add-duty-form.css',
})
export class AddDutyForm {
  private readonly api = inject(StargateApi);

  readonly person = input.required<Person>();
  readonly added = output();

  protected readonly form = new FormGroup({
    retiring: new FormControl(false, { nonNullable: true }),
    rank: new FormControl('', { nonNullable: true, validators: notBlank }),
    title: new FormControl('', { nonNullable: true, validators: notBlank }),
    startDate: new FormControl('', { nonNullable: true, validators: notBlank }),
  });
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');

  /** Retiring fixes the title and keeps the current rank, so only the date is left to enter. */
  protected toggleRetiring(): void {
    const { retiring, rank, title } = this.form.controls;
    if (retiring.value) {
      rank.setValue(this.person().currentRank ?? '');
      title.setValue(RETIRED);
      title.disable();
    } else {
      title.reset();
      title.enable();
    }
  }

  protected submit(): void {
    this.success.set('');
    this.error.set(this.form.invalid ? 'Enter a rank, a duty title and a start date.' : '');
    if (this.error()) return;

    const { name } = this.person();
    const { rank, title, startDate } = this.form.getRawValue();
    this.saving.set(true);
    this.api
      .addDuty({
        name,
        rank: rank.trim(),
        dutyTitle: title.trim(),
        dutyStartDate: startDate,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.form.reset();
          this.form.controls.title.enable();
          this.success.set(`Duty added for ${name}.`);
          this.added.emit();
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.error.set(describeError(error));
        },
      });
  }
}
