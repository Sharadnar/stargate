import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { CareerResponse, NewDuty, PeopleResponse, Person } from './models';

/** The dev server forwards /api to the Stargate API (see proxy.conf.json). */
const API = '/api';

@Injectable({ providedIn: 'root' })
export class StargateApi {
  private readonly http = inject(HttpClient);

  getPeople(): Observable<Person[]> {
    return this.http.get<PeopleResponse>(`${API}/Person`).pipe(map((response) => response.people));
  }

  /** An unknown name isn't a failure: a 404 becomes a response with no person. */
  getCareer(name: string): Observable<CareerResponse> {
    return this.http
      .get<CareerResponse>(`${API}/AstronautDuty/${encodeURIComponent(name)}`)
      .pipe(
        catchError((error: HttpErrorResponse) =>
          error.status === 404 ? of({ person: null }) : throwError(() => error),
        ),
      );
  }

  addPerson(name: string): Observable<unknown> {
    // The API expects a bare JSON string. HttpClient would send a plain string as text.
    return this.http.post(`${API}/Person`, JSON.stringify(name), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  addDuty(duty: NewDuty): Observable<unknown> {
    return this.http.post(`${API}/AstronautDuty`, duty);
  }
}

/**
 * Turns a failed request into something a user can act on. The API decides what is allowed, so when
 * it rejects a request (4xx) its reason is shown. Server faults (5xx) can expose internals, so those
 * get a general message.
 */
export function describeError(error: unknown): string {
  const status = error instanceof HttpErrorResponse ? error.status : undefined;
  if (status && status >= 400 && status < 500) {
    const reason: unknown = (error as HttpErrorResponse).error?.message;
    if (typeof reason === 'string' && reason) return reason;
  }
  if (status === 400) return 'The server rejected these details. Check them and try again.';
  if (status === 0 || status === 502 || status === 504) {
    return "Can't reach the Stargate API. Check that it's running, then try again.";
  }
  return "The server couldn't complete the request. Try again.";
}
