import { RETIRED, careerStatus } from './career-status';
import { Person } from './models';

const person = (overrides: Partial<Person> = {}): Person => ({
  personId: 1,
  name: 'Samantha Carter',
  currentRank: 'Major',
  currentDutyTitle: 'Mission Specialist',
  careerStartDate: '1997-07-27T00:00:00',
  careerEndDate: null,
  ...overrides,
});

describe('careerStatus', () => {
  it('treats a missing duty title as not an astronaut', () => {
    expect(careerStatus(person({ currentDutyTitle: null }))).toBe('Not an astronaut');
    expect(careerStatus(person({ currentDutyTitle: '' }))).toBe('Not an astronaut');
  });

  // Tests DUTY-5.1
  it('separates retired from active', () => {
    expect(careerStatus(person({ currentDutyTitle: RETIRED }))).toBe('Retired');
    expect(careerStatus(person())).toBe('Active');
  });
});
