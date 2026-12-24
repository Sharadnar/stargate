import { Component, inject, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { notBlank } from '../core/not-blank';
import { StargateApi, describeError } from '../core/stargate-api';

@Component({
  selector: 'app-add-person-form',
  imports: [ReactiveFormsModule],
  templateUrl: './add-person-form.html',
  styleUrl: './add-person-form.css',
})
export class AddPersonForm {
  private readonly api = inject(StargateApi);

  readonly added = output();

  protected readonly name = new FormControl('', { nonNullable: true, validators: notBlank });
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');

  protected submit(): void {
    this.success.set('');
    this.error.set(this.name.invalid ? 'Enter a name.' : '');
    if (this.error()) return;

    this.saving.set(true);
    const name = this.name.value.trim();
    this.api.addPerson(name).subscribe({
      next: () => {
        this.saving.set(false);
        this.name.reset();
        this.success.set(`${name} added.`);
        this.added.emit();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(describeError(error));
      },
    });
  }
}
