import { TestBed } from '@angular/core/testing';
import { AstronautDuty } from '../core/models';
import { DutyTimeline } from './duty-timeline';

describe('DutyTimeline', () => {
  async function show(duties: AstronautDuty[] | undefined): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(DutyTimeline);
    fixture.componentRef.setInput('duties', duties);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  // Tests UI-1.1
  it('lists duties newest first and marks the current one', async () => {
    const page = await show([
      {
        id: 1,
        rank: 'Captain',
        dutyTitle: 'Science Officer',
        dutyStartDate: '1997-07-27T00:00:00',
        dutyEndDate: '1999-08-05T00:00:00',
      },
      {
        id: 2,
        rank: 'Major',
        dutyTitle: 'Mission Specialist',
        dutyStartDate: '1999-08-06T00:00:00',
        dutyEndDate: null,
      },
    ]);
    const items = [...page.querySelectorAll('li')];
    expect(items[0].textContent).toContain('Mission Specialist');
    expect(items[0].textContent).toContain('present');
    expect(items[0].classList).toContain('current');
    expect(items[1].textContent).toContain('5 Aug 1999');
    expect(items[1].classList).not.toContain('current');
  });

  it("says so when the server didn't send a history", async () => {
    const page = await show(undefined);
    expect(page.textContent).toContain("didn't include this person's duty history");
  });
});
