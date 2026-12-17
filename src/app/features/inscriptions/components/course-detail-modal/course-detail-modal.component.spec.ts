import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Inscription } from '../../models/test-report.model';
import { CourseDetailModalComponent } from './course-detail-modal.component';

const inscription: Inscription = {
  courseId: 10,
  reactionId: 4,
  inscripcionDate: '2025-01-10T12:00:00',
  certificationDate: '2025-02-10T12:00:00',
  advance: 45,
  scoreCourse: 8,
  folioCertificate: 'folio-reportado',
  anyTest: true,
  course: {
    name: 'Curso de prueba',
    imageUrl: 'https://example.test/curso.png',
    sector: { id: 1, name: 'Tecnología', colorTheme: '#19AAA3' },
  },
};

describe('CourseDetailModalComponent', () => {
  let fixture: ComponentFixture<CourseDetailModalComponent>;
  let showModalCalls: number;
  let closeCalls: number;
  let originalShowModal: PropertyDescriptor | undefined;
  let originalClose: PropertyDescriptor | undefined;

  beforeEach(async () => {
    showModalCalls = 0;
    closeCalls = 0;
    originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
    originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: function (this: HTMLDialogElement): void {
        showModalCalls++;
        this.setAttribute('open', '');
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value: function (this: HTMLDialogElement): void {
        closeCalls++;
        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
      },
    });

    await TestBed.configureTestingModule({ imports: [CourseDetailModalComponent] }).compileComponents();
    fixture = TestBed.createComponent(CourseDetailModalComponent);
    fixture.componentRef.setInput('inscription', inscription);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    if (originalShowModal) {
      Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal);
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    }
    if (originalClose) {
      Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose);
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    }
  });

  it('opens as a modal and presents the requested fields without exposing internal IDs', () => {
    const root = fixture.nativeElement as HTMLElement;
    const dialog = root.querySelector('dialog') as HTMLDialogElement;

    expect(showModalCalls).toBe(1);
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-labelledby')).toBe('course-detail-title');
    expect(root.textContent).toContain('Sector');
    expect(root.textContent).toContain('Tecnología');
    expect(root.textContent).toContain('Puntuación registrada');
    expect(root.textContent).toContain('Folio de referencia');
    expect(root.textContent).toContain('Indicador de evaluación');
    expect(root.textContent).toContain('Sí');
    expect(root.textContent).toContain('Identificador de reacción');
    expect(root.textContent).toContain('Fecha registrada');
    expect(root.textContent).not.toContain('Identificador del curso');
    expect(root.textContent).not.toContain('Identificador del sector');
    expect(root.textContent).toContain('folio-reportado');
    expect(root.textContent).not.toContain('persona@example.test');
    expect(root.textContent).not.toContain('https://example.test');
    expect(root.querySelector('pre')).toBeNull();
  });

  it('shows the evaluation indicator as No when anyTest is false', () => {
    fixture.componentRef.setInput('inscription', { ...inscription, anyTest: false });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Indicador de evaluaciónNo');
  });

  it('omits an absent optional reactionId', () => {
    fixture.componentRef.setInput('inscription', { ...inscription, reactionId: undefined });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('reactionId');
  });

  it('shows a neutral unavailable label for invalid dates', () => {
    fixture.componentRef.setInput('inscription', {
      ...inscription,
      inscripcionDate: 'not-a-date',
      certificationDate: 'also-not-a-date',
    });
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.textContent?.match(/Fecha no disponible/g)).toHaveLength(2);
    expect(root.textContent).not.toContain('Certificación emitida');
  });

  it('closes through the close button and emits the close event', () => {
    const root = fixture.nativeElement as HTMLElement;
    let closeEvents = 0;
    fixture.componentInstance.closed.subscribe(() => closeEvents++);

    (root.querySelector('.dialog-close') as HTMLButtonElement).click();

    expect(closeCalls).toBe(1);
    expect(closeEvents).toBe(1);
  });

  it('closes on Escape by handling the native cancel event', () => {
    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog') as HTMLDialogElement;
    const cancelEvent = new Event('cancel', { cancelable: true });
    let closeEvents = 0;
    fixture.componentInstance.closed.subscribe(() => closeEvents++);

    dialog.dispatchEvent(cancelEvent);

    expect(cancelEvent.defaultPrevented).toBe(true);
    expect(closeCalls).toBe(1);
    expect(closeEvents).toBe(1);
  });
});
