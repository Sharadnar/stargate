import { Component, computed, input, output } from '@angular/core';
import { describeError } from './stargate-api';

/** Says why loading failed and offers a retry. Any content is shown after the reason. */
@Component({
  selector: 'app-load-error',
  template: `
    <div class="panel message" role="alert">
      <p>{{ reason() }} <ng-content /></p>
      <button type="button" [disabled]="retrying()" (click)="retry.emit()">
        {{ retrying() ? 'Trying again…' : 'Try again' }}
      </button>
    </div>
  `,
  styles: `
    button {
      margin-top: 1rem;
    }
  `,
})
export class LoadError {
  readonly error = input.required<unknown>();
  readonly retrying = input.required<boolean>();
  readonly retry = output();

  protected readonly reason = computed(() => describeError(this.error()));
}
