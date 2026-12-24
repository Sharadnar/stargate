import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { StargateApi, describeError } from '../core/stargate-api';
import { StatusBadge } from '../core/status-badge';
import { AddPersonForm } from './add-person-form';

@Component({
  selector: 'app-people-page',
  imports: [AddPersonForm, RouterLink, StatusBadge],
  templateUrl: './people-page.html',
  styleUrl: './people-page.css',
})
export class PeoplePage {
  private readonly api = inject(StargateApi);

  protected readonly people = rxResource({ stream: () => this.api.getPeople() });
  protected readonly search = signal('');

  protected readonly matches = computed(() => {
    const search = this.search().trim().toLowerCase();
    const people = this.people.hasValue() ? this.people.value() : [];
    return people
      .filter((person) => person.name.toLowerCase().includes(search))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  protected readonly describeError = describeError;
}
