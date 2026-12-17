import { Component, computed, input, output } from '@angular/core';

import type { EnrollmentStatus } from '../../models/enrollment-status';
import type { Inscription } from '../../models/test-report.model';
import { formatDate } from '../../utils/format-date';

export interface CourseDetailRequest {
  inscription: Inscription;
  trigger: HTMLButtonElement;
}

@Component({
  selector: 'app-course-card',
  standalone: true,
  templateUrl: './course-card.component.html',
})
export class CourseCardComponent {
  readonly inscription = input.required<Inscription>();
  readonly status = input.required<EnrollmentStatus>();
  readonly imageFailed = input(false);

  readonly imageError = output<Inscription>();
  readonly detailRequested = output<CourseDetailRequest>();

  protected readonly course = computed(() => this.inscription().course);
  protected readonly statusText = computed(() => {
    switch (this.status()) {
      case 'not-started':
        return 'Sin iniciar';
      case 'in-progress':
        return 'En progreso';
      case 'completed':
        return 'Completado';
      case 'invalid':
        return 'Avance no disponible';
    }
  });
  protected readonly progressText = computed(() =>
    this.status() === 'invalid' ? '—' : `${this.inscription().advance}%`,
  );
  protected readonly progressWidth = computed(() =>
    this.status() === 'invalid' ? 0 : this.inscription().advance,
  );
  protected readonly sectorColor = computed(() => {
    const colorTheme = this.course().sector.colorTheme;
    return typeof colorTheme === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(colorTheme)
      ? colorTheme
      : '#188f78';
  });
  protected readonly sectorTint = computed(() => {
    const hex = this.sectorColor().slice(1);
    const normalizedHex = hex.length === 3 ? [...hex].map((digit) => `${digit}${digit}`).join('') : hex;
    const red = Number.parseInt(normalizedHex.slice(0, 2), 16);
    const green = Number.parseInt(normalizedHex.slice(2, 4), 16);
    const blue = Number.parseInt(normalizedHex.slice(4, 6), 16);
    return `rgba(${red}, ${green}, ${blue}, 0.1)`;
  });

  protected formatEnrollmentDate(value: string): string {
    return formatDate(value) ?? 'Fecha no disponible';
  }

  protected onImageError(): void {
    this.imageError.emit(this.inscription());
  }

  protected requestDetails(event: MouseEvent): void {
    const trigger = event.currentTarget;
    if (trigger instanceof HTMLButtonElement) {
      this.detailRequested.emit({ inscription: this.inscription(), trigger });
    }
  }
}
