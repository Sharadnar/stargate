import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { lastValue } from '../core/last-value';
import { LoadError } from '../core/load-error';
import { StargateApi } from '../core/stargate-api';
import { StatusBadge } from '../core/status-badge';
import { AddPersonForm } from './add-person-form';

@Component({
  selector: 'app-people-page',
  imports: [AddPersonForm, LoadError, RouterLink, StatusBadge],
  templateUrl: './people-page.html',
  styleUrl: './people-page.css',
})
export class PeoplePage {
  private readonly api = inject(StargateApi);

  protected readonly people = rxResource({ stream: () => this.api.getPeople() });
  protected readonly latest = lastValue(this.people);
  protected readonly search = signal('');

  protected readonly matches = computed(() => {
    const search = this.search().trim().toLowerCase();
    return (this.latest() ?? [])
      .filter((person) => person.name.toLowerCase().includes(search))
      .sort((a, b) => a.name.localeCompare(b.name));
  });
}
