import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { StargateApi, describeError } from './stargate-api';

describe('StargateApi', () => {
  let api: StargateApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(StargateApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('encodes names in the URL', () => {
    api.getCareer('A/B Carter').subscribe();
    http.expectOne('/api/AstronautDuty/A%2FB%20Carter').flush({ person: null });
  });

  it('sends a new person as a JSON string', () => {
    api.addPerson('Samantha Carter').subscribe();
    const { request } = http.expectOne('/api/Person');
    expect(request.body).toBe('"Samantha Carter"');
    expect(request.headers.get('Content-Type')).toBe('application/json');
  });
});

describe('describeError', () => {
  const failure = (status: number) =>
    new HttpErrorResponse({ status, error: { message: 'Reason from the API' } });

  it("shows the API's reason for rejecting a request", () => {
    expect(describeError(failure(400))).toBe('Reason from the API');
    expect(describeError(failure(409))).toBe('Reason from the API');
  });

  it('hides the details of a server fault', () => {
    expect(describeError(failure(500))).toBe(
      "The server couldn't complete the request. Try again.",
    );
  });
});
