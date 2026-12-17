import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_CONFIG } from '../../../core/config/api.config';
import { TestReportApiService } from './test-report-api.service';

describe('TestReportApiService', () => {
  let service: TestReportApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), TestReportApiService],
    });
    service = TestBed.inject(TestReportApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests and returns a report with optional fields omitted', () => {
    const report = {
      email: 'person@example.test',
      people: [{ name: 'Ada', lastName: 'Lovelace' }],
      inscriptions: [
        {
          courseId: 10,
          inscripcionDate: '2025-01-10T12:00:00',
          certificationDate: '2025-02-10T12:00:00',
          advance: 20,
          scoreCourse: 0,
          folioCertificate: 'folio',
          anyTest: false,
          course: { name: 'Curso', sector: { id: 1, name: 'Tecnología' } },
        },
      ],
    };
    let received: unknown;

    service.getReport().subscribe((response) => (received = response));
    const request = http.expectOne(`${API_CONFIG.developmentBaseUrl}${API_CONFIG.endpoints.testReport}`);
    expect(request.request.method).toBe('GET');
    request.flush(report);

    expect(received).toEqual(report);
  });

  it('rejects a response with an invalid report shape', () => {
    let error: unknown;
    service.getReport().subscribe({ error: (caught: unknown) => (error = caught) });
    http.expectOne(`${API_CONFIG.developmentBaseUrl}${API_CONFIG.endpoints.testReport}`).flush({ people: [] });

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain('estructura esperada');
  });

  it('accepts a sector without colorTheme or with a non-hex color for the UI fallback', () => {
    const report = {
      email: 'person@example.test',
      people: [],
      inscriptions: [
        {
          courseId: 11,
          inscripcionDate: '2025-01-10T12:00:00',
          certificationDate: '2025-02-10T12:00:00',
          advance: 20,
          scoreCourse: 0,
          folioCertificate: 'folio',
          anyTest: false,
          course: { name: 'Curso', sector: { id: 1, name: 'Tecnología' } },
        },
        {
          courseId: 12,
          inscripcionDate: '2025-01-10T12:00:00',
          certificationDate: '2025-02-10T12:00:00',
          advance: 20,
          scoreCourse: 0,
          folioCertificate: 'folio-2',
          anyTest: false,
          course: { name: 'Curso 2', sector: { id: 2, name: 'Salud', colorTheme: 'verde' } },
        },
      ],
    };
    let received: unknown;

    service.getReport().subscribe((response) => (received = response));
    http.expectOne(`${API_CONFIG.developmentBaseUrl}${API_CONFIG.endpoints.testReport}`).flush(report);

    expect(received).toEqual(report);
  });

  it('propagates HTTP errors without replacing them with mock data', () => {
    let error: unknown;
    service.getReport().subscribe({ error: (caught: unknown) => (error = caught) });
    http.expectOne(`${API_CONFIG.developmentBaseUrl}${API_CONFIG.endpoints.testReport}`).flush(
      { message: 'Unavailable' },
      { status: 503, statusText: 'Service Unavailable' },
    );

    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect((error as { status: number }).status).toBe(503);
  });

  it('propagates network errors with status zero', () => {
    let error: unknown;
    service.getReport().subscribe({ error: (caught: unknown) => (error = caught) });
    http.expectOne(`${API_CONFIG.developmentBaseUrl}${API_CONFIG.endpoints.testReport}`).error(new ProgressEvent('error'));

    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect((error as { status: number }).status).toBe(0);
  });

  it('accepts an empty report with no people or inscriptions', () => {
    const report = { email: 'person@example.test', people: [], inscriptions: [] };
    let received: unknown;

    service.getReport().subscribe((response) => (received = response));
    http.expectOne(`${API_CONFIG.developmentBaseUrl}${API_CONFIG.endpoints.testReport}`).flush(report);

    expect(received).toEqual(report);
  });
});
