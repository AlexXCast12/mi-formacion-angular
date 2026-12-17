import { HttpClient } from '@angular/common/http';
import { Injectable, inject, isDevMode } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.config';
import { Inscription, TestReport } from '../models/test-report.model';

const API_BASE_URL = isDevMode() ? API_CONFIG.developmentBaseUrl : API_CONFIG.baseUrl;
const TEST_REPORT_URL = `${API_BASE_URL}${API_CONFIG.endpoints.testReport}`;

@Injectable({ providedIn: 'root' })
export class TestReportApiService {
  private readonly http = inject(HttpClient);

  getReport(): Observable<TestReport> {
    return this.http.get<unknown>(TEST_REPORT_URL).pipe(
      map((response) => {
        if (!isTestReport(response)) {
          throw new Error('La respuesta del servicio no tiene la estructura esperada.');
        }

        return response;
      }),
    );
  }
}

function isTestReport(value: unknown): value is TestReport {
  if (!isRecord(value)) return false;

  return (
    typeof value['email'] === 'string' &&
    Array.isArray(value['people']) &&
    value['people'].every(isPerson) &&
    Array.isArray(value['inscriptions']) &&
    value['inscriptions'].every(isInscription)
  );
}

function isPerson(value: unknown): boolean {
  return isRecord(value) && typeof value['name'] === 'string' && typeof value['lastName'] === 'string';
}

function isInscription(value: unknown): value is Inscription {
  if (!isRecord(value) || !isRecord(value['course'])) return false;

  return (
    typeof value['courseId'] === 'number' &&
    isOptionalNumber(value, 'reactionId') &&
    typeof value['inscripcionDate'] === 'string' &&
    typeof value['certificationDate'] === 'string' &&
    typeof value['advance'] === 'number' &&
    typeof value['scoreCourse'] === 'number' &&
    typeof value['folioCertificate'] === 'string' &&
    typeof value['anyTest'] === 'boolean' &&
    typeof value['course']['name'] === 'string' &&
    isOptionalString(value['course'], 'imageUrl') &&
    isRecord(value['course']['sector']) &&
    typeof value['course']['sector']['id'] === 'number' &&
    typeof value['course']['sector']['name'] === 'string' &&
    isOptionalString(value['course']['sector'], 'colorTheme')
  );
}

function isOptionalNumber(record: Record<string, unknown>, key: string): boolean {
  return !(key in record) || typeof record[key] === 'number';
}

function isOptionalString(record: Record<string, unknown>, key: string): boolean {
  return !(key in record) || typeof record[key] === 'string';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
