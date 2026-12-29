# ACTS requirements

The Astronaut Career Tracking System (ACTS) keeps a record of people and the duties they have held as astronauts.

This document has the requirements twice: a [short list](#short-list) to read, and [detailed statements](#detailed-requirements) to build and test against. Where the original requirements left a question open, the answer is under [decisions](#decisions). The [traceability tables](#traceability) link each requirement to its source and its tests.

## Short list

**Data**
- **DATA-1** Each person is stored once, in the Person table.
- **DATA-2** A person's current astronaut information is stored in the Astronaut Detail table.
- **DATA-3** A person's astronaut duties are stored in the Astronaut Duty table.
- **DATA-4** A person who has never had a duty has no astronaut records.

**People**
- **PER-1** A person is identified by a unique name.
- **PER-2** A person can be added.
- **PER-3** A person can be updated.
- **PER-4** A person can be retrieved by name.
- **PER-5** All people can be retrieved.

**Duties**
- **DUTY-1** A duty can be added for a person.
- **DUTY-2** A person's duties can be retrieved by name.
- **DUTY-3** The current duty has no end date.
- **DUTY-4** Duties do not overlap.
- **DUTY-5** A person is classified as "Retired" when a duty title is "RETIRED".

**Safety and logging**
- **SAFE-1** Every input is validated and cannot inject SQL.
- **SAFE-2** A rejected request gets a clear error and changes nothing.
- **LOG-1** Successes and exceptions are logged in the database.

**User interface**
- **UI-1** A person's duties are displayed.
- **UI-2** The progress and result of each request are displayed.

## Detailed requirements

Each statement describes one behavior that can be tested. "Shall" marks what the system must do. "When" introduces an event, and "if" introduces something unwanted.

"The system" is the API and its database. "The UI" is the web application.

### Data

- **DATA-1.1** The system shall store each person as one row in the Person table.
  - *Verified when:* adding a person creates one row.
- **DATA-2.1** The system shall store at most one Astronaut Detail row per person, with their current rank, current duty title, career start date and career end date.
  - *Verified when:* a person with three duties has one row.
- **DATA-2.2** When a person's first duty is added, the system shall create their Astronaut Detail row with the duty's start date as the career start date.
  - *Verified when:* the row exists and the dates match.
- **DATA-2.3** When a duty is added, the system shall set the person's current rank and current duty title to those of the new duty.
  - *Verified when:* the row matches the newest duty.
- **DATA-3.1** The system shall store each duty as one row in the Astronaut Duty table, with its rank, title, start date and end date.
  - *Verified when:* a person with three duties has three rows.
- **DATA-4.1** The system shall not store Astronaut Detail or Astronaut Duty rows for a person who has never had a duty.
  - *Verified when:* a newly added person has neither.

### People

- **PER-1.1** If a request would give a person a name that another person has, the system shall reject it with status 409.
  - *Verified when:* adding the same name twice fails the second time.
- **PER-1.2** The database shall reject a second person with the same name.
  - *Verified when:* saving a duplicate directly, without the API's checks, fails.
- **PER-1.3** When comparing names, the system shall ignore letter case in every alphabet.
  - *Verified when:* "john doe" and "ZOË" find John Doe and Zoë, and neither can be added as a new person, even directly in the database.
- **PER-1.4** The system shall remove spaces from the start and end of a name before using it.
  - *Verified when:* " John Doe " is treated as John Doe.
- **PER-1.5** The system shall store the capitals in a name as they were given.
  - *Verified when:* "Vala Mal Doran" is returned unchanged, and a person can be renamed from "john doe" to "John Doe".
- **PER-2.1** When given a valid, unused name, the system shall add a person with that name.
  - *Verified when:* the new person can be retrieved.
- **PER-3.1** When given an existing person's name and a valid, unused new name, the system shall change that person's name and keep their duties.
  - *Verified when:* the new name returns the same duties, and the old name returns 404.
- **PER-4.1** When given an existing person's name, the system shall return that person and any current astronaut information.
  - *Verified when:* the response matches the stored data.
- **PER-4.2** If a request names a person who does not exist, the system shall respond with status 404.
  - *Verified when:* every operation that takes an existing person's name returns 404 for an unknown one.
- **PER-5.1** The system shall return all people, including those who have never had a duty.
  - *Verified when:* astronauts and non-astronauts are both in the list.

### Duties

- **DUTY-1.1** When given an existing person's name, a rank, a title and a start date, the system shall add that duty for the person.
  - *Verified when:* the duty can be retrieved.
- **DUTY-1.2** The system shall treat start and end dates as calendar dates, ignoring any time of day.
  - *Verified when:* a start of 14:30 is stored as that date.
- **DUTY-1.3** If the person already has a duty with the same title and start date, the system shall reject the new one with status 409.
  - *Verified when:* a repeat fails, even with a different time of day.
- **DUTY-1.4** The system shall allow different people to have duties with the same title and start date.
  - *Verified when:* both duties are saved.
- **DUTY-1.5** If a duty's start date is after today's date (UTC), the system shall reject it with status 400.
  - *Verified when:* a duty starting tomorrow fails, and one starting today is added.
- **DUTY-2.1** When given an existing person's name, the system shall return the person and all their duties, newest first.
  - *Verified when:* three duties are returned in order.
- **DUTY-3.1** When a duty is added, the system shall store it with no end date.
  - *Verified when:* the new duty's end date is empty.
- **DUTY-3.2** The database shall reject a second duty with no end date for the same person.
  - *Verified when:* saving one directly, without the API's checks, fails.
- **DUTY-4.1** When a duty is added for a person who has a current duty, the system shall set the current duty's end date to the day before the new duty's start date.
  - *Verified when:* a duty starting 10 June ends the previous one on 9 June.
- **DUTY-4.2** If a duty starts on or before the start date of the person's current duty, the system shall reject it with status 409.
  - *Verified when:* an earlier start and the same start both fail, and the next day succeeds.
- **DUTY-5.1** When a duty titled "RETIRED" is added, the system shall classify the person as retired.
  - *Verified when:* the person's current duty title is "RETIRED", and the UI shows "Retired".
- **DUTY-5.2** When a duty titled "RETIRED" is added, the system shall set the person's career end date to the day before that duty's start date.
  - *Verified when:* retiring on 10 June ends the career on 9 June.
- **DUTY-5.3** If a duty titled "RETIRED" is given for a person who has no duties or is already retired, the system shall reject it with status 409.
  - *Verified when:* both cases fail.
- **DUTY-5.4** When a duty is added for a retired person, the system shall clear their career end date.
  - *Verified when:* the career end date is empty, and the career start date and RETIRED duty's start date are unchanged.
- **DUTY-5.5** When a duty title is "RETIRED" in any letter case, or with spaces around it, the system shall store it as "RETIRED".
  - *Verified when:* "Retired" and " retired " are both stored as "RETIRED" and follow the same rules.

### Safety and logging

- **SAFE-1.1** If a required name, rank or title is missing or blank, or a start date is missing or invalid, the system shall reject the request with status 400.
  - *Verified when:* each case returns 400 when sent directly to the API.
- **SAFE-1.2** The system shall pass every input value to the database as a parameter, never as part of the SQL text.
  - *Verified when:* `' OR 1=1 --` matches no one, and a code review finds no SQL built from input.
- **SAFE-1.3** The system shall accept punctuation in names.
  - *Verified when:* O'Neill can be added, retrieved and given a duty.
- **SAFE-1.4** If a required field is blank, the UI shall ask for it and not send the request.
  - *Verified when:* submitting an empty form shows a message and sends nothing.
- **SAFE-1.5** If a name is longer than 200 characters, or a rank or title is longer than 100, the system shall reject the request with status 400.
  - *Verified when:* a value at each limit is accepted, and one character more fails.
- **SAFE-2.1** If the system rejects a request, it shall return a message that says what is wrong.
  - *Verified when:* each 400, 404 and 409 response has a specific message.
- **SAFE-2.2** If an unexpected error occurs, the system shall respond with status 500 and no internal details.
  - *Verified when:* a forced error returns no exception text.
- **SAFE-2.3** If a request fails, the system shall leave people, astronaut details and duties unchanged.
  - *Verified when:* the data is the same before and after.
- **LOG-1.1** When a request succeeds, the system shall store a log entry in the database.
  - *Verified when:* one success entry exists.
- **LOG-1.2** When a request causes an exception, the system shall store a log entry with the error in the database, even if the request's own changes could not be saved.
  - *Verified when:* a failed save still leaves an entry.

### User interface

- **UI-1.1** When a person is opened, the UI shall display each of their duties with its rank, title, start date and end date.
  - *Verified when:* three duties are shown with their details.
- **UI-2.1** While a request is in progress, the UI shall show that it is.
  - *Verified when:* a slow response shows a loading state.
- **UI-2.2** When a request ends, the UI shall show its result or the reason it failed.
  - *Verified when:* a success, a rejection and an unreachable API each show a different message.

## Decisions

- **Q1** Can a duty start on or before the current duty's start date? **No.** The previous duty ends the day before the new one starts, so it would end before it began. *(DUTY-4.2)*
- **Q2** Can a duty start in the future? **No.** A duty that hasn't started can't be the current one, and someone due to retire would already show as retired. *(DUTY-1.5)*
- **Q3** Can a person's first duty be "RETIRED"? **No.** There is no career to retire from. *(DUTY-5.3)*
- **Q4** Can a person take a new duty after retiring? **Yes.** They are active again, so their career has no end date. They can't retire twice in a row. *(DUTY-5.3, DUTY-5.4)*
- **Q5** Are names that differ only in letter case or surrounding spaces the same name? **Yes.** The name identifies the person, so "john doe" is not someone new. *(PER-1.3, PER-1.4, PER-1.5)*
- **Q6** Does "Retired" count as "RETIRED"? **Yes.** Otherwise different capitals would leave a retired person active. *(DUTY-5.5)*
- **Q7** Is "add/update a person" one operation that does either, or two? **Two.** The name is the only field, so an update is a rename. A combined operation would turn a mistyped name into a new person. *(PER-2.1, PER-3.1, PER-4.2)*
- **Q8** Is there a longest allowed name, rank or title? **Yes.** 200 characters for a name, and 100 for a rank or title. The original requirements give no limits, so these are generous ones. *(SAFE-1.5)*
- **Q9** Which time zone decides today's date? **UTC.** The answer doesn't depend on where the server runs. In time zones ahead of UTC, a duty starting today is rejected until UTC reaches that date. Handling local dates is a later improvement. *(DUTY-1.5)*

## Traceability

Where each requirement comes from in the [original README](../exercise1/README.md), and the tests that show it is met.

- **Source:** "API" and "UI" are the numbered lists under the README's Requirements heading. "Definition", "Rule" and "Task" are its other lists. "Decision" is one of the [decisions](#decisions) above. "Assumed" means the README doesn't say.
- **Tests:** "Partly" means the tests don't yet check everything the requirement says. Each of these tests also names its requirements in a comment, such as `// Tests DUTY-2.1`.

### Data: sources and tests

| ID | Source | Tests |
|---|---|---|
| DATA-1.1 | Introduction | `CreatePersonTests.Handle_WhenNameIsNew_SavesPersonAndReturnsId` |
| DATA-2.1 | Definition 2, Rule 3 | Not yet |
| DATA-2.2 | Definition 2; start date assumed | `CreateAstronautDutyTests.Handle_WhenStartDateHasTime_SavesDateOnly` |
| DATA-2.3 | Definition 2, Rule 3 | Partly: `AstronautDutyControllerTests.CreateAstronautDuty_WhenDutyIsNew_UpdatesPersonDetails` |
| DATA-3.1 | Definitions 1 and 3 | Partly: `CreateAstronautDutyTests.Handle_WhenDutyIsNew_SavesDutyAndReturnsId` |
| DATA-4.1 | Rule 2 | Partly: `GetPeopleTests.Handle_WhenOnlySomeAreAstronauts_ReturnsEveryone`<br>`GetAstronautDutiesByNameTests.Handle_WhenPersonHasNoDuties_ReturnsEmptyList` |

### People: sources and tests

| ID | Source | Tests |
|---|---|---|
| PER-1.1 | Rule 1 | Not yet |
| PER-1.2 | Rule 1 | Not yet |
| PER-1.3 | Rule 1, Decision Q5 | Not yet |
| PER-1.4 | Rule 1, Decision Q5 | Not yet |
| PER-1.5 | Decision Q5 | Partly: `CreatePersonTests.Handle_WhenNameIsNew_SavesPersonAndReturnsId` |
| PER-2.1 | API 3, Decision Q7 | `PersonControllerTests.CreatePerson_WhenNameIsNew_PersonCanBeRetrieved` |
| PER-3.1 | API 3, Decision Q7 | Not yet |
| PER-4.1 | API 1 | `GetPersonByNameTests.Handle_WhenPersonIsAstronaut_ReturnsAstronautDetails` |
| PER-4.2 | API 1, 3, 4 and 5; status assumed | Partly: `AstronautDutyControllerTests.GetAstronautDutiesByName_WhenPersonIsUnknown_ReturnsNotFound` |
| PER-5.1 | API 2 | `GetPeopleTests.Handle_WhenOnlySomeAreAstronauts_ReturnsEveryone` |

### Duties: sources and tests

| ID | Source | Tests |
|---|---|---|
| DUTY-1.1 | API 5 | `CreateAstronautDutyTests.Handle_WhenDutyIsNew_SavesDutyAndReturnsId` |
| DUTY-1.2 | Assumed | Partly: `CreateAstronautDutyTests.Handle_WhenStartDateHasTime_SavesDateOnly` |
| DUTY-1.3 | Assumed | `AstronautDutyControllerTests.CreateAstronautDuty_WhenDutyIsRepeated_ReturnsConflict` |
| DUTY-1.4 | API 5 | `AstronautDutyControllerTests.CreateAstronautDuty_WhenAnotherPersonHasSameDuty_ReturnsOk` |
| DUTY-1.5 | Decisions Q2 and Q9 | Not yet |
| DUTY-2.1 | API 4; order assumed | `AstronautDutyControllerTests.GetAstronautDutiesByName_WhenPersonHasDuties_ReturnsDuties`<br>`GetAstronautDutiesByNameTests.Handle_WhenPersonHasDuties_ReturnsOnlyTheirsNewestFirst` |
| DUTY-3.1 | Rule 4 | Not yet |
| DUTY-3.2 | Rules 3 and 4 | Not yet |
| DUTY-4.1 | Rule 5 | Not yet |
| DUTY-4.2 | Rule 5, Decision Q1 | `AstronautDutyControllerTests.CreateAstronautDuty_WhenStartIsNotAfterCurrentDuty_ReturnsConflict`<br>`AstronautDutyControllerTests.CreateAstronautDuty_WhenStartIsDayAfterCurrentDuty_ReturnsOk` |
| DUTY-5.1 | Rule 6 | Partly: `career-status.spec.ts`: separates retired from active |
| DUTY-5.2 | Rule 7 | Not yet |
| DUTY-5.3 | Decisions Q3 and Q4 | Not yet |
| DUTY-5.4 | Decision Q4 | Not yet |
| DUTY-5.5 | Rule 6, Decision Q6 | Not yet |

### Safety and logging: sources and tests

| ID | Source | Tests |
|---|---|---|
| SAFE-1.1 | Task 3 | Partly: `AstronautDutyControllerTests.CreateAstronautDuty_WhenBodyIsUnreadable_ReturnsBadRequest`<br>`PersonControllerTests.CreatePerson_WhenBodyIsUnreadable_ReturnsBadRequest` |
| SAFE-1.2 | Task 3 | `GetPersonByNameTests.Handle_WhenNameIsSql_ReturnsNoPerson`<br>`GetAstronautDutiesByNameTests.Handle_WhenNameIsSql_ReturnsNoPersonOrDuties`<br>`CreateAstronautDutyTests.Handle_WhenNameIsSql_SavesDutyToThatPerson` |
| SAFE-1.3 | Task 3 | `AstronautDutyControllerTests.CreateAstronautDuty_WhenNameHasApostrophe_SavesDuty` |
| SAFE-1.4 | Task 3 | `add-person-dialog.spec.ts`: refuses a blank name<br>`add-person-dialog.spec.ts`: asks for the missing details of an astronaut before saving anything<br>`add-duty-form.spec.ts`: asks for missing details |
| SAFE-1.5 | Task 3, Decision Q8 | Not yet |
| SAFE-2.1 | Task 3 | Partly: `AstronautDutyControllerTests.GetAstronautDutiesByName_WhenPersonIsUnknown_ReturnsNotFound` |
| SAFE-2.2 | Task 3 | Not yet |
| SAFE-2.3 | Task 3 | Not yet |
| LOG-1.1 | Task 5 | Not yet |
| LOG-1.2 | Task 5 | Not yet |

### User interface: sources and tests

| ID | Source | Tests |
|---|---|---|
| UI-1.1 | UI 2 | Partly: `duty-timeline.spec.ts`: lists duties newest first and marks the current one |
| UI-2.1 | UI 3 | Partly: `person-page.spec.ts`: doesn't show the previous person while the next one loads<br>`people-page.spec.ts`: shows that a retry is running, then its result |
| UI-2.2 | UI 3 | `people-page.spec.ts`: shows that a retry is running, then its result<br>`add-duty-form.spec.ts`: saves a duty and confirms it<br>`add-duty-form.spec.ts`: shows the API's reason and keeps the details when it rejects a duty<br>`add-person-dialog.spec.ts`: shows the API's reason and stays open when it rejects a name<br>`add-person-dialog.spec.ts`: adds the person only once when their duty is rejected and tried again |

### Not mapped to one requirement

- **Task 1**, generate the database: a setup step.
- **Task 2**, enforce the rules: covered by the requirements that come from Rules 1 to 7.
- **Task 4**, unit tests with more than 50% coverage: measured on every pull request.
- **UI 1**, production-level quality: can't be tested as written.
