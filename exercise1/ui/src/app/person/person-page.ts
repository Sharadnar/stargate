import { DatePipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { RETIRED } from '../core/career-status';
import { StargateApi, describeError } from '../core/stargate-api';
import { StatusBadge } from '../core/status-badge';
import { AddDutyForm } from './add-duty-form';
import { DutyTimeline } from './duty-timeline';

@Component({
  selector: 'app-person-page',
  imports: [AddDutyForm, DatePipe, DutyTimeline, RouterLink, StatusBadge],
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

  protected readonly RETIRED = RETIRED;
  protected readonly describeError = describeError;
}
