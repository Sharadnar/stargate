import { Person } from './models';

/** The duty title that marks a person as retired. */
export const RETIRED = 'RETIRED';

export const CAREER_STATUSES = ['Active', 'Retired', 'Not an astronaut'] as const;
export type CareerStatus = (typeof CAREER_STATUSES)[number];

/** How to label a person, based on the duty the API says they hold. */
export function careerStatus(person: Person): CareerStatus {
  if (!person.currentDutyTitle) return 'Not an astronaut';
  return person.currentDutyTitle === RETIRED ? 'Retired' : 'Active';
}
