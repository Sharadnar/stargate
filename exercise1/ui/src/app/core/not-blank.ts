import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Like Validators.required, but a value of only spaces also fails. */
export function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { blank: true };
}
