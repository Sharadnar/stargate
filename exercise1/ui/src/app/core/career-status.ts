import { Person } from './models';

/** The duty title that marks a person as retired. */
export const RETIRED = 'RETIRED';

export type CareerStatus = 'Active' | 'Retired' | 'Not an astronaut';

/** How to label a person, based on the duty the API says they hold. */
export function careerStatus(person: Person): CareerStatus {
  if (!person.currentDutyTitle) return 'Not an astronaut';
  return person.currentDutyTitle === RETIRED ? 'Retired' : 'Active';
}
