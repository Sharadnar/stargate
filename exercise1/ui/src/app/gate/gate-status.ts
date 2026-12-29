import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { finalize, tap } from 'rxjs';

export type GateState = 'idle' | 'dialing' | 'open' | 'failed' | 'no-match';

/** Long enough to see the gate dial. Only the gate waits: data is shown as soon as it arrives. */
const SHORTEST_DIAL_MS = 1000;

/** What the gate shows: whether the app is waiting for the API, and how it went. */
@Injectable({ providedIn: 'root' })
export class GateStatus {
  private readonly current = signal<GateState>('idle');
  readonly state = this.current.asReadonly();

  private requests = 0;
  private dialingSince = 0;
  private settling?: ReturnType<typeof setTimeout>;

  requestStarted(): void {
    this.requests++;
    clearTimeout(this.settling);
    if (this.current() === 'dialing') return;
    this.dialingSince = Date.now();
    this.current.set('dialing');
  }

  requestEnded(succeeded: boolean): void {
    this.requests--;
    if (this.requests > 0) return;
    const remaining = SHORTEST_DIAL_MS - (Date.now() - this.dialingSince);
    this.settling = setTimeout(
      () => this.current.set(succeeded ? 'open' : 'failed'),
      Math.max(0, remaining),
    );
  }

  /** For searches within a loaded list, which send no request. A request's own result comes first. */
  searched(found: boolean): void {
    if (!found && this.current() === 'open') this.current.set('no-match');
    if (found && this.current() === 'no-match') this.current.set('open');
  }
}

/** Reports every API request to the gate, so pages don't have to. */
export const gateInterceptor: HttpInterceptorFn = (request, next) => {
  const gate = inject(GateStatus);
  let succeeded = true;

  gate.requestStarted();
  return next(request).pipe(
    tap({ error: () => (succeeded = false) }),
    finalize(() => gate.requestEnded(succeeded)),
  );
};
