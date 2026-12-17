import { AfterViewInit, Component, ElementRef, OnDestroy, input, output, viewChild } from '@angular/core';

import type { Inscription } from '../../models/test-report.model';
import { formatDate } from '../../utils/format-date';

@Component({
  selector: 'app-course-detail-modal',
  standalone: true,
  templateUrl: './course-detail-modal.component.html',
})
export class CourseDetailModalComponent implements AfterViewInit, OnDestroy {
  readonly inscription = input.required<Inscription>();
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  ngAfterViewInit(): void {
    this.dialog().nativeElement.showModal();
  }

  ngOnDestroy(): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open) dialog.close();
  }

  protected formatDate(value: string): string {
    return formatDate(value) ?? 'Fecha no disponible';
  }

  protected close(): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open) dialog.close();
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }
}
