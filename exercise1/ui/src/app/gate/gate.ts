import { Component, inject } from '@angular/core';
import { GateStatus } from './gate-status';
import { Water } from './water';

/** Simple line marks for the inner ring, drawn in a box from -4 to 4. */
const MARKS = [
  'M-3,3 L0,-3 L3,3',
  'M-3,-2 L1,-3 L3,1 L-1,3',
  'M-3,0 L3,0 M0,-3 L2,3',
  'M-2,-3 L-2,2 L3,3',
  'M-3,-3 L3,-1 L-3,1 L3,3',
  'M-3,2 L-1,-3 L1,2 L3,-2',
  'M0,-3 L3,0 L0,3 L-3,0 Z',
];
const MARK_COUNT = 36;
const CHEVRON_COUNT = 9;

/**
 * The ring behind each page's title. It dials while the app waits for the API and opens when the
 * request succeeds. When a request fails or a search finds no one, it closes and its chevrons
 * flash red. It's decoration: pages also say all of this in words.
 */
@Component({
  selector: 'app-gate',
  imports: [Water],
  templateUrl: './gate.html',
  styleUrl: './gate.css',
  host: { 'aria-hidden': 'true', '[class]': 'state()' },
})
export class Gate {
  protected readonly state = inject(GateStatus).state;

  protected readonly marks = Array.from({ length: MARK_COUNT }, (_, i) => ({
    angle: (i * 360) / MARK_COUNT,
    path: MARKS[(i * 3) % MARKS.length],
  }));

  /** In the order they lock. The last one is at the top. */
  protected readonly chevrons = Array.from({ length: CHEVRON_COUNT }, (_, i) => ({
    angle: ((i + 1) * 360) / CHEVRON_COUNT,
    delay: `${i * 0.11}s`,
    isLast: i === CHEVRON_COUNT - 1,
  }));
}
