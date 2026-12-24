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

  it('treats an unknown name as a response with no person', () => {
    const next = vi.fn();
    api.getCareer('Nobody').subscribe(next);
    http
      .expectOne('/api/AstronautDuty/Nobody')
      .flush({ message: 'Not found' }, { status: 404, statusText: 'Not Found' });
    expect(next).toHaveBeenCalledWith({ person: null });
  });

  it('passes on any other failure', () => {
    const error = vi.fn();
    api.getCareer('Samantha Carter').subscribe({ error });
    http
      .expectOne('/api/AstronautDuty/Samantha%20Carter')
      .flush(null, { status: 500, statusText: 'Server Error' });
    expect(error).toHaveBeenCalled();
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
