import { Component, computed, input } from '@angular/core';
import { careerStatus } from './career-status';
import { Person } from './models';

@Component({
  selector: 'app-status-badge',
  template: `<span
    [class.active]="status() === 'Active'"
    [class.retired]="status() === 'Retired'"
    >{{ status() }}</span
  >`,
  styles: `
    span {
      display: inline-block;
      padding: 0.1rem 0.6rem;
      border: 1px solid var(--line);
      border-radius: 6px;
      color: var(--text);
      font-size: 0.8rem;
      white-space: nowrap;
    }

    .active {
      border-color: currentColor;
      background: color-mix(in srgb, var(--active) 14%, transparent);
      color: var(--active);
    }

    .retired {
      border-color: currentColor;
      background: var(--surface-raised);
      color: var(--muted);
    }
  `,
})
export class StatusBadge {
  readonly person = input.required<Person>();
  protected readonly status = computed(() => careerStatus(this.person()));
}
