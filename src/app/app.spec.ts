import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Inscription, TestReport } from './features/inscriptions/models/test-report.model';
import { TestReportApiService } from './features/inscriptions/services/test-report-api.service';
import { App } from './app';

const reportFixture: TestReport = {
  email: 'persona@example.test',
  people: [{ name: 'Ada', lastName: 'Lovelace' }],
  inscriptions: [
    {
      courseId: 1,
      inscripcionDate: '2025-01-10T12:00:00',
      certificationDate: '2025-02-10T12:00:00',
      advance: 100,
      scoreCourse: 9,
      folioCertificate: 'test-folio',
      anyTest: true,
      course: { name: 'Curso terminado', imageUrl: 'https://example.test/curso.png', sector: { id: 1, name: 'Tecnología', colorTheme: '#19AAA3' } },
    },
    {
      courseId: 2,
      inscripcionDate: '2025-01-12T12:00:00',
      certificationDate: '2025-02-12T12:00:00',
      advance: 25,
      scoreCourse: 0,
      folioCertificate: 'test-folio-2',
      anyTest: true,
      course: { name: 'Curso en marcha', sector: { id: 2, name: 'Salud', colorTheme: 'no-es-hexadecimal' } },
    },
  ],
};

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let currentReport: TestReport;
  let responses: Observable<TestReport>[];
  let originalShowModal: PropertyDescriptor | undefined;
  let originalClose: PropertyDescriptor | undefined;
  let originalScrollY: PropertyDescriptor | undefined;
  let originalScrollTo: PropertyDescriptor | undefined;
  let originalMatchMedia: PropertyDescriptor | undefined;

  function renderApp(): void {
    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    currentReport = reportFixture;
    responses = [];
    originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
    originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
    originalScrollY = Object.getOwnPropertyDescriptor(window, 'scrollY');
    originalScrollTo = Object.getOwnPropertyDescriptor(window, 'scrollTo');
    originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: function (this: HTMLDialogElement): void {
        this.setAttribute('open', '');
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value: function (this: HTMLDialogElement): void {
        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
      },
    });
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        {
          provide: TestReportApiService,
          useValue: { getReport: () => responses.shift() ?? of(currentReport) },
        },
      ],
    }).compileComponents();

    renderApp();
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
    restoreWindowProperty('scrollY', originalScrollY);
    restoreWindowProperty('scrollTo', originalScrollTo);
    restoreWindowProperty('matchMedia', originalMatchMedia);
  });

  it('renders the learner and summary from the report', () => {
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h1')?.textContent).toContain('Mis cursos');
    expect(root.textContent).toContain('Ada Lovelace');
    expect(root.textContent).toContain('Cursos completados');
    expect(root.querySelectorAll('.course-card')).toHaveLength(2);
  });

  it('orders inscriptions numerically by sector ID and then course ID without mutating the report', () => {
    const first = reportFixture.inscriptions[0];
    const makeInscription = (
      courseId: number | string,
      sectorId: number | string,
      name: string,
    ): Inscription =>
      ({
        ...first,
        courseId,
        course: {
          ...first.course,
          name,
          sector: { ...first.course.sector, id: sectorId },
        },
      }) as unknown as Inscription;
    const inscriptions = [
      makeInscription(20, 10, 'Sector 10, curso 20'),
      makeInscription(10, 2, 'Sector 2, curso 10'),
      makeInscription('2', '2', 'Sector 2, curso 2'),
      makeInscription(3, 2, 'Sector 2, curso 3'),
    ];
    currentReport = { ...reportFixture, inscriptions };
    fixture.destroy();
    renderApp();

    const titles = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.course-card h3')]
      .map((title) => title.textContent?.trim());

    expect(titles).toEqual([
      'Sector 2, curso 2',
      'Sector 2, curso 3',
      'Sector 2, curso 10',
      'Sector 10, curso 20',
    ]);
    expect(currentReport.inscriptions).toBe(inscriptions);
    expect(currentReport.inscriptions[0]).toBe(inscriptions[0]);
  });

  it('shows the floating return button only after 400px, scrolls to the top and stays out of the modal', () => {
    let prefersReducedMotion = false;
    const scrollTo = vi.fn();
    Object.defineProperty(window, 'scrollTo', { configurable: true, value: scrollTo });
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (media: string) => ({ matches: prefersReducedMotion, media }),
    });

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.back-to-top')).toBeNull();

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 400 });
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(root.querySelector('.back-to-top')).toBeNull();

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 401 });
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    const button = root.querySelector('.back-to-top') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Volver al inicio');

    button.click();
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });

    prefersReducedMotion = true;
    button.click();
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });

    (root.querySelector('.course-detail-button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(root.querySelector('dialog')?.open).toBe(true);
    expect(root.querySelector('.back-to-top')).toBeNull();
  });

  it('filters course cards by name', () => {
    const root = fixture.nativeElement as HTMLElement;
    const search = root.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'marcha';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(root.querySelectorAll('.course-card')).toHaveLength(1);
    expect(root.querySelector('.course-card h3')?.textContent).toContain('Curso en marcha');
  });

  it('does not present certificationDate as a confirmed certification', () => {
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).not.toContain('Certificación');
    expect(root.textContent).toContain('Inscrito');
  });

  it('keeps API images and shows the institutional fallback when an image is absent or fails', () => {
    const root = fixture.nativeElement as HTMLElement;
    const originalImage = root.querySelector('.course-card img') as HTMLImageElement;
    expect(originalImage.getAttribute('src')).toBe('https://example.test/curso.png');
    expect(root.querySelectorAll('.image-fallback')).toHaveLength(1);

    originalImage.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(root.querySelectorAll('.image-fallback')).toHaveLength(2);
  });

  it('uses the institutional color when a sector color is not a valid hex value', () => {
    const root = fixture.nativeElement as HTMLElement;
    const secondCard = root.querySelectorAll('.course-card')[1] as HTMLElement;
    expect(secondCard.style.getPropertyValue('--sector-color')).toBe('#188f78');
    expect((secondCard.querySelector('.course-visual') as HTMLElement).style.backgroundColor).toBe('rgb(24, 143, 120)');
  });

  it('uses each sector color in the image area while keeping the card body white and images contained', () => {
    currentReport = {
      ...reportFixture,
      inscriptions: [
        ...reportFixture.inscriptions,
        { ...reportFixture.inscriptions[0], courseId: 3, course: { ...reportFixture.inscriptions[0].course } },
      ],
    };
    fixture.destroy();
    renderApp();

    const root = fixture.nativeElement as HTMLElement;
    const cards = [...root.querySelectorAll('.course-card')] as HTMLElement[];
    const sameSectorCards = cards.filter(
      (card) => card.querySelector('h3')?.textContent?.trim() === 'Curso terminado',
    );
    const otherSectorCard = cards.find(
      (card) => card.querySelector('h3')?.textContent?.trim() === 'Curso en marcha',
    ) as HTMLElement;

    expect(sameSectorCards).toHaveLength(2);
    expect((sameSectorCards[0].querySelector('.course-visual') as HTMLElement).style.backgroundColor)
      .toBe((sameSectorCards[1].querySelector('.course-visual') as HTMLElement).style.backgroundColor);
    expect((sameSectorCards[0].querySelector('.course-visual') as HTMLElement).style.backgroundColor)
      .not.toBe((otherSectorCard.querySelector('.course-visual') as HTMLElement).style.backgroundColor);
    expect((sameSectorCards[0].querySelector('.course-body') as HTMLElement).classList).toContain('course-body');
  });

  it('combines search, sector and status filters while keeping metrics unfiltered', () => {
    const root = fixture.nativeElement as HTMLElement;
    const search = root.querySelector('input[type="search"]') as HTMLInputElement;
    const selects = root.querySelectorAll('select');
    const sector = selects[0] as HTMLSelectElement;
    const status = selects[1] as HTMLSelectElement;

    search.value = 'marcha';
    search.dispatchEvent(new Event('input'));
    sector.value = '2';
    sector.dispatchEvent(new Event('change'));
    status.value = 'in-progress';
    status.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(root.querySelectorAll('.course-card')).toHaveLength(1);
    expect(root.querySelector('.course-card h3')?.textContent).toContain('Curso en marcha');
    expect(root.querySelector('.metric-completed .metric-number')?.textContent?.trim()).toBe('1');
    expect(root.querySelector('.metric-progress .metric-number')?.textContent?.trim()).toBe('63%');
    expect(root.querySelector('.metric-total .metric-number')?.textContent?.trim()).toBe('2');
  });

  it('uses a neutral profile label when several people have no explicit inscription link', () => {
    currentReport = {
      ...reportFixture,
      people: [
        { name: 'Ada', lastName: 'Lovelace' },
        { name: 'Grace', lastName: 'Hopper' },
      ],
    };
    fixture.destroy();
    renderApp();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Historial de cursos');
    expect(root.textContent).not.toContain('Ada Lovelace');
    expect(root.textContent).not.toContain('Grace Hopper');
  });

  it('distinguishes an empty report from filters with no matches', () => {
    currentReport = { ...reportFixture, inscriptions: [] };
    fixture.destroy();
    renderApp();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No hay inscripciones para mostrar');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Limpiar filtros');
  });

  it('ends loading after an asynchronous successful response', () => {
    const response = new Subject<TestReport>();
    responses = [response];
    fixture.destroy();
    renderApp();
    expect((fixture.nativeElement as HTMLElement).querySelector('.skeleton-panel')).not.toBeNull();

    response.next({ ...reportFixture, inscriptions: [] });
    response.complete();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.skeleton-panel')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No hay inscripciones para mostrar');
  });

  it('shows a network error, ends loading and retries successfully', () => {
    responses = [
      throwError(() => new HttpErrorResponse({ status: 0, statusText: 'Network Error' })),
      of(reportFixture),
    ];
    fixture.destroy();
    renderApp();
    let root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.error-card')).not.toBeNull();
    expect(root.textContent).toContain('No fue posible conectar con el servicio');
    expect(root.querySelector('.skeleton-panel')).toBeNull();

    (root.querySelector('.error-card button') as HTMLButtonElement).click();
    fixture.detectChanges();
    root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.error-card')).toBeNull();
    expect(root.querySelectorAll('app-course-card')).toHaveLength(2);
  });

  it('shows the HTTP status for server errors', () => {
    responses = [throwError(() => new HttpErrorResponse({ status: 503, statusText: 'Unavailable' }))];
    fixture.destroy();
    renderApp();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('El servicio respondió con un error (503)');
  });

  it('classifies advance boundaries and excludes invalid values from metrics', () => {
    currentReport = {
      ...reportFixture,
      inscriptions: [0, 1, 99, 100, -1, 101, Number.NaN].map((advance, index) => ({
        ...reportFixture.inscriptions[0],
        courseId: index + 1,
        advance,
        course: { ...reportFixture.inscriptions[0].course, name: `Curso ${index + 1}` },
      })),
    };
    fixture.destroy();
    renderApp();
    const root = fixture.nativeElement as HTMLElement;
    const statuses = [...root.querySelectorAll('.course-status')].map((status) => status.textContent?.trim());

    expect(statuses).toEqual([
      'Sin iniciar',
      'En progreso',
      'En progreso',
      'Completado',
      'Avance no disponible',
      'Avance no disponible',
      'Avance no disponible',
    ]);
    expect(root.querySelector('.metric-completed .metric-number')?.textContent?.trim()).toBe('1');
    expect(root.querySelector('.metric-active .metric-number')?.textContent?.trim()).toBe('2');
    expect(root.querySelector('.metric-progress .metric-number')?.textContent?.trim()).toBe('50%');
  });

  it('keeps duplicate courseId cards and image failures isolated by inscription reference', () => {
    const first = {
      ...reportFixture.inscriptions[0],
      courseId: 44,
      course: { ...reportFixture.inscriptions[0].course, name: 'Inscripción A' },
    };
    const second = {
      ...reportFixture.inscriptions[1],
      courseId: 44,
      course: {
        ...reportFixture.inscriptions[1].course,
        name: 'Inscripción B',
        imageUrl: 'https://example.test/inscripcion-b.png',
      },
    };
    currentReport = { ...reportFixture, inscriptions: [first, second] };
    fixture.destroy();
    renderApp();
    let root = fixture.nativeElement as HTMLElement;
    const firstImage = root.querySelector('app-course-card img') as HTMLImageElement;

    firstImage.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    root = fixture.nativeElement as HTMLElement;

    expect(root.querySelectorAll('app-course-card')).toHaveLength(2);
    expect(root.querySelectorAll('.image-fallback')).toHaveLength(1);
    expect(root.querySelectorAll('app-course-card img')).toHaveLength(1);
    expect(first.course.imageUrl).toBe(reportFixture.inscriptions[0].course.imageUrl);
  });

  it('opens and closes the modal and restores focus to the invoking card button', () => {
    const root = fixture.nativeElement as HTMLElement;
    const trigger = root.querySelector('.course-detail-button') as HTMLButtonElement;
    trigger.focus();
    trigger.click();
    fixture.detectChanges();
    const dialog = root.querySelector('dialog') as HTMLDialogElement;

    expect(dialog.open).toBe(true);
    (dialog.querySelector('.dialog-close') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(root.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('synchronizes Escape with the selected inscription and restores focus', () => {
    const root = fixture.nativeElement as HTMLElement;
    const trigger = root.querySelector('.course-detail-button') as HTMLButtonElement;
    trigger.focus();
    trigger.click();
    fixture.detectChanges();
    const dialog = root.querySelector('dialog') as HTMLDialogElement;

    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    fixture.detectChanges();

    expect(root.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});

function restoreWindowProperty(property: keyof Window, descriptor: PropertyDescriptor | undefined): void {
  if (descriptor) {
    Object.defineProperty(window, property, descriptor);
  } else {
    Reflect.deleteProperty(window, property);
  }
}
