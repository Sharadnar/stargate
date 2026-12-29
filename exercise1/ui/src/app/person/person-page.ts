import { DatePipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { RETIRED } from '../core/career-status';
import { lastValue } from '../core/last-value';
import { LoadError } from '../core/load-error';
import { StargateApi } from '../core/stargate-api';
import { StatusBadge } from '../core/status-badge';
import { AddDutyForm } from './add-duty-form';
import { DutyTimeline } from './duty-timeline';

@Component({
  selector: 'app-person-page',
  imports: [AddDutyForm, DatePipe, DutyTimeline, LoadError, RouterLink, StatusBadge],
  templateUrl: './person-page.html',
  styleUrl: './person-page.css',
})
export class PersonPage {
  private readonly api = inject(StargateApi);

  /** Bound from the route: /people/:name */
  readonly name = input.required<string>();

  protected readonly career = rxResource({
    params: () => this.name(),
    stream: ({ params: name }) => this.api.getCareer(name),
  });

  protected readonly latest = lastValue(this.career);

  protected readonly RETIRED = RETIRED;
}
