import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { GateStatus, gateInterceptor } from './gate-status';

describe('GateStatus', () => {
  let gate: GateStatus;
  let http: HttpClient;
  let server: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([gateInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    gate = TestBed.inject(GateStatus);
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => vi.useRealTimers());

  const send = (url: string) => http.get(url).subscribe({ error: () => undefined });

  it('dials during a request and opens when it succeeds', () => {
    expect(gate.state()).toBe('idle');
    send('/a');
    vi.advanceTimersByTime(5000);
    expect(gate.state()).toBe('dialing');

    server.expectOne('/a').flush({});
    vi.advanceTimersByTime(0);
    expect(gate.state()).toBe('open');
  });

  it('goes dark when a request fails', () => {
    send('/a');
    server.expectOne('/a').flush(null, { status: 500, statusText: 'Server Error' });
    vi.advanceTimersByTime(1000);
    expect(gate.state()).toBe('failed');
  });

  it('keeps dialing for a moment after a fast response', () => {
    send('/a');
    server.expectOne('/a').flush({});
    vi.advanceTimersByTime(900);
    expect(gate.state()).toBe('dialing');
    vi.advanceTimersByTime(100);
    expect(gate.state()).toBe('open');
  });

  it('shows that a search found no one, until one does', () => {
    send('/a');
    server.expectOne('/a').flush({});
    vi.advanceTimersByTime(1000);

    gate.searched(false);
    expect(gate.state()).toBe('no-match');
    gate.searched(true);
    expect(gate.state()).toBe('open');
  });

  it("doesn't let a search hide a failed request", () => {
    send('/a');
    server.expectOne('/a').flush(null, { status: 500, statusText: 'Server Error' });
    vi.advanceTimersByTime(1000);

    gate.searched(true);
    expect(gate.state()).toBe('failed');
  });

  it('waits for every request to end', () => {
    send('/a');
    send('/b');
    server.expectOne('/a').flush({});
    vi.advanceTimersByTime(5000);
    expect(gate.state()).toBe('dialing');

    server.expectOne('/b').flush({});
    vi.advanceTimersByTime(0);
    expect(gate.state()).toBe('open');
  });
});
