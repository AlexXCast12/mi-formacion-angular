import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EnrollmentStatus } from '../../models/enrollment-status';
import { Inscription } from '../../models/test-report.model';
import { CourseCardComponent } from './course-card.component';

const inscription: Inscription = {
  courseId: 10,
  inscripcionDate: '2025-01-10T12:00:00',
  certificationDate: '2025-02-10T12:00:00',
  advance: 45,
  scoreCourse: 0,
  folioCertificate: 'folio',
  anyTest: true,
  course: {
    name: 'Curso de prueba',
    imageUrl: 'https://example.test/curso.png',
    sector: { id: 1, name: 'Tecnología', colorTheme: '#19AAA3' },
  },
};

describe('CourseCardComponent', () => {
  let fixture: ComponentFixture<CourseCardComponent>;

  function createCard(status: EnrollmentStatus = 'in-progress', imageFailed = false): void {
    fixture = TestBed.createComponent(CourseCardComponent);
    fixture.componentRef.setInput('inscription', inscription);
    fixture.componentRef.setInput('status', status);
    fixture.componentRef.setInput('imageFailed', imageFailed);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [CourseCardComponent] }).compileComponents();
  });

  it('renders the course summary and emits the selected inscription with its trigger', () => {
    createCard();
    const root = fixture.nativeElement as HTMLElement;
    const detailButton = root.querySelector('.course-detail-button') as HTMLButtonElement;
    let request: unknown;

    fixture.componentInstance.detailRequested.subscribe((value) => (request = value));
    detailButton.click();

    expect(root.querySelector('h3')?.textContent).toContain('Curso de prueba');
    expect(root.textContent).toContain('Tecnología');
    expect(root.textContent).toContain('45%');
    expect(root.querySelector('.course-visual img')?.getAttribute('src')).toBe(inscription.course.imageUrl);
    expect(request).toEqual({ inscription, trigger: detailButton });
  });

  it('shows the fallback when no image is available or its request failed', () => {
    createCard('in-progress', true);
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.image-fallback')).not.toBeNull();
    expect(root.querySelector('.course-visual img')).toBeNull();
  });

  it('reports image errors without mutating the inscription', () => {
    createCard();
    const root = fixture.nativeElement as HTMLElement;
    const image = root.querySelector('.course-visual img') as HTMLImageElement;
    let failedInscription: Inscription | undefined;

    fixture.componentInstance.imageError.subscribe((value) => (failedInscription = value));
    image.dispatchEvent(new Event('error'));

    expect(failedInscription).toBe(inscription);
    expect(inscription.course.imageUrl).toBe('https://example.test/curso.png');
  });

  it('uses progress-safe values and the institutional color fallback', () => {
    const invalidInscription: Inscription = {
      ...inscription,
      advance: 140,
      course: { ...inscription.course, sector: { ...inscription.course.sector, colorTheme: 'invalid' } },
    };
    fixture = TestBed.createComponent(CourseCardComponent);
    fixture.componentRef.setInput('inscription', invalidInscription);
    fixture.componentRef.setInput('status', 'invalid');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const progress = root.querySelector('[role="progressbar"]') as HTMLElement;

    expect(root.textContent).toContain('Avance no disponible');
    expect(root.textContent).toContain('—');
    expect(progress.getAttribute('aria-valuenow')).toBeNull();
    expect((root.querySelector('.course-visual') as HTMLElement).style.backgroundColor).toBe('rgb(24, 143, 120)');
  });
});
