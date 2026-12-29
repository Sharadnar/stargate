/** Dates are ISO strings, as the API sends them. */
export interface Person {
  personId: number;
  name: string;
  currentRank: string | null;
  currentDutyTitle: string | null;
  careerStartDate: string | null;
  careerEndDate: string | null;
}

export interface AstronautDuty {
  id: number;
  rank: string;
  dutyTitle: string;
  dutyStartDate: string;
  dutyEndDate: string | null;
}

export interface NewDuty {
  name: string;
  rank: string;
  dutyTitle: string;
  dutyStartDate: string;
}

export interface PeopleResponse {
  people: Person[];
}

export interface CareerResponse {
  person: Person | null;
  /** Missing when the API leaves the history out, which is not the same as an empty history. */
  astronautDuties?: AstronautDuty[];
}
