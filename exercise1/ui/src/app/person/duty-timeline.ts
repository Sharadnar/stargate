import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RETIRED } from '../core/career-status';
import { AstronautDuty } from '../core/models';

@Component({
  selector: 'app-duty-timeline',
  imports: [DatePipe],
  templateUrl: './duty-timeline.html',
  styleUrl: './duty-timeline.css',
})
export class DutyTimeline {
  /** Undefined when the API didn't send a history. */
  readonly duties = input.required<AstronautDuty[] | undefined>();

  protected readonly newestFirst = computed(() =>
    [...(this.duties() ?? [])].sort((a, b) => b.dutyStartDate.localeCompare(a.dutyStartDate)),
  );

  protected readonly RETIRED = RETIRED;
}
