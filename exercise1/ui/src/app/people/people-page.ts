import { Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CAREER_STATUSES, careerStatus } from '../core/career-status';
import { lastValue } from '../core/last-value';
import { LoadError } from '../core/load-error';
import { StargateApi } from '../core/stargate-api';
import { StatusBadge } from '../core/status-badge';
import { GateStatus } from '../gate/gate-status';
import { AddPersonDialog } from './add-person-dialog';

/** How long typing must pause before the gate reacts to the filters. The list itself never waits. */
const TYPING_PAUSE_MS = 500;

@Component({
  selector: 'app-people-page',
  imports: [AddPersonDialog, LoadError, RouterLink, StatusBadge],
  templateUrl: './people-page.html',
  styleUrl: './people-page.css',
})
export class PeoplePage {
  private readonly api = inject(StargateApi);
  private readonly gate = inject(GateStatus);

  protected readonly people = rxResource({ stream: () => this.api.getPeople() });
  protected readonly latest = lastValue(this.people);
  protected readonly search = signal('');
  /** Empty means any status. */
  protected readonly status = signal('');
  protected readonly savedName = signal('');

  protected readonly CAREER_STATUSES = CAREER_STATUSES;

  protected readonly matches = computed(() => {
    const search = this.search().trim().toLowerCase();
    return (this.latest() ?? [])
      .filter((person) => !this.status() || careerStatus(person) === this.status())
      .filter(({ name, currentRank, currentDutyTitle }) =>
        [name, currentRank, currentDutyTitle].some((field) =>
          field?.toLowerCase().includes(search),
        ),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  constructor() {
    effect((onCleanup) => {
      const filtering = this.search() || this.status();
      const found = !filtering || this.matches().length > 0;
      const pause = setTimeout(() => this.gate.searched(found), TYPING_PAUSE_MS);
      onCleanup(() => clearTimeout(pause));
    });
  }

  protected showSaved(name: string): void {
    this.savedName.set(name);
    this.people.reload();
  }

  protected clearFilters(): void {
    this.search.set('');
    this.status.set('');
  }
}
