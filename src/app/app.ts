import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { CourseCardComponent } from './features/inscriptions/components/course-card/course-card.component';
import { CourseDetailModalComponent } from './features/inscriptions/components/course-detail-modal/course-detail-modal.component';
import type { CourseDetailRequest } from './features/inscriptions/components/course-card/course-card.component';
import type { EnrollmentStatus } from './features/inscriptions/models/enrollment-status';
import type { Inscription, TestReport } from './features/inscriptions/models/test-report.model';
import { TestReportApiService } from './features/inscriptions/services/test-report-api.service';

type StatusFilter = 'all' | Exclude<EnrollmentStatus, 'invalid'>;

interface EnrollmentCard {
  inscription: Inscription;
  status: EnrollmentStatus;
}

@Component({
  selector: 'app-root',
  imports: [CourseCardComponent, CourseDetailModalComponent],
  templateUrl: './app.html',
})
export class App {
  private readonly reportApi = inject(TestReportApiService);

  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly report = signal<TestReport | null>(null);
  protected readonly searchTerm = signal('');
  protected readonly selectedSector = signal('all');
  protected readonly selectedStatus = signal<StatusFilter>('all');
  protected readonly failedImageInscriptions = signal<ReadonlySet<Inscription>>(new Set());
  protected readonly backToTopVisible = signal(false);

  protected readonly peopleLabel = computed(() => {
    const people = this.report()?.people ?? [];
    if (people.length !== 1) return null;

    const { name, lastName } = people[0];
    const label = `${name} ${lastName}`.trim();
    return label || null;
  });

  protected readonly sectors = computed(() => {
    const sectorMap = new Map<number, string>();
    for (const inscription of this.report()?.inscriptions ?? []) {
      sectorMap.set(inscription.course.sector.id, inscription.course.sector.name);
    }

    return [...sectorMap.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((left, right) => left.name.localeCompare(right.name, 'es'));
  });

  protected readonly cards = computed<EnrollmentCard[]>(() => {
    const report = this.report();
    if (!report) return [];

    const normalizedSearch = normalizeText(this.searchTerm());
    return report.inscriptions
      .filter((inscription) => {
        const matchesSearch = normalizeText(inscription.course.name).includes(normalizedSearch);
        const matchesSector =
          this.selectedSector() === 'all' ||
          inscription.course.sector.id === Number(this.selectedSector());
        const status = getEnrollmentStatus(inscription.advance);
        const matchesStatus = this.selectedStatus() === 'all' || status === this.selectedStatus();
        return matchesSearch && matchesSector && matchesStatus;
      })
      .map((inscription) => ({ inscription, status: getEnrollmentStatus(inscription.advance) }))
      .sort(
        (left, right) =>
          Number(left.inscription.course.sector.id) - Number(right.inscription.course.sector.id) ||
          Number(left.inscription.courseId) - Number(right.inscription.courseId),
      );
  });

  protected readonly completedCount = computed(
    () => (this.report()?.inscriptions ?? []).filter(({ advance }) => advance === 100).length,
  );

  protected readonly inProgressCount = computed(
    () =>
      (this.report()?.inscriptions ?? []).filter(
        ({ advance }) => Number.isFinite(advance) && advance > 0 && advance < 100,
      ).length,
  );

  protected readonly averageProgress = computed(() => {
    const advances = (this.report()?.inscriptions ?? [])
      .map(({ advance }) => advance)
      .filter(isValidAdvance);
    if (advances.length === 0) return null;
    return Math.round(advances.reduce((total, advance) => total + advance, 0) / advances.length);
  });

  protected readonly invalidAdvanceCount = computed(
    () =>
      (this.report()?.inscriptions ?? []).filter(({ advance }) => !isValidAdvance(advance)).length,
  );

  constructor() {
    this.loadReport();
  }

  protected loadReport(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.reportApi.getReport().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (report) => {
        this.report.set(report);
        this.failedImageInscriptions.set(new Set());
      },
      error: (error: unknown) => {
        this.errorMessage.set(getReadableError(error));
      },
    });
  }

  protected updateSearch(value: string): void {
    this.searchTerm.set(value);
  }

  protected onSearchInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) this.updateSearch(target.value);
  }

  protected onSectorChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) this.updateSector(target.value);
  }

  protected onStatusChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) this.updateStatus(target.value);
  }

  protected updateSector(value: string): void {
    this.selectedSector.set(value);
  }

  protected updateStatus(value: string): void {
    if (value === 'all' || value === 'not-started' || value === 'in-progress' || value === 'completed') {
      this.selectedStatus.set(value);
    }
  }

  protected hasImage(inscription: Inscription): boolean {
    return !this.failedImageInscriptions().has(inscription);
  }

  protected onImageError(inscription: Inscription): void {
    this.failedImageInscriptions.update((inscriptions) => new Set(inscriptions).add(inscription));
  }

  @HostListener('window:scroll')
  protected updateBackToTopVisibility(): void {
    this.backToTopVisible.set(window.scrollY > 400);
  }

  protected scrollToTop(): void {
    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  protected openDetails(request: CourseDetailRequest): void {
    this.returnFocusElement = request.trigger;
    this.selectedInscription.set(request.inscription);
  }

  protected closeDetails(): void {
    this.selectedInscription.set(null);
    this.returnFocusElement?.focus();
    this.returnFocusElement = null;
  }

  protected readonly selectedInscription = signal<Inscription | null>(null);
  private returnFocusElement: HTMLButtonElement | null = null;
}

function getEnrollmentStatus(advance: number): EnrollmentStatus {
  if (!isValidAdvance(advance)) return 'invalid';
  if (advance === 0) return 'not-started';
  if (advance === 100) return 'completed';
  return 'in-progress';
}

function isValidAdvance(advance: number): boolean {
  return Number.isFinite(advance) && advance >= 0 && advance <= 100;
}

function normalizeText(value: string): string {
  return value
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es');
}

function getReadableError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'No fue posible conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.';
    }
    return `El servicio respondió con un error (${error.status}). Inténtalo de nuevo más tarde.`;
  }

  if (error instanceof Error) return error.message;
  return 'Ocurrió un error inesperado al cargar tu información.';
}
