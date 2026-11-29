import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StoryTestCasesResponse } from '../../data/test-cases.models';
import { ToastService } from '../../../../shared/toast/toast.service';
import { StoryTestCases } from './story-test-cases';

const EN = {
  discovery: { retry: 'Retry' },
  testCases: {
    title: 'Test cases',
    hint: 'A starting point.',
    show: 'Show test cases',
    hide: 'Hide',
    empty: 'Add criteria first.',
    loadError: 'Could not load.',
    preconditions: 'Preconditions',
    steps: 'Steps',
    expected: 'Expected result',
    copy: 'Copy',
    copied: 'Copied.',
    copyFailed: 'Could not copy.',
  },
};

const URL_CASES = '/api/projects/proj-1/stories/story-1/test-cases';

const cases: StoryTestCasesResponse = {
  storyId: 'story-1',
  storyTitle: 'Reservar una mesa',
  items: [
    {
      criterionId: 'c-1',
      number: 1,
      title: 'Camino feliz',
      preconditions: ['hay mesas libres', 'inició sesión'],
      steps: ['abre la reserva', 'confirma'],
      expectedResult: 'recibe una confirmación',
    },
    {
      criterionId: 'c-2',
      number: 2,
      title: 'Sin mesas',
      preconditions: ['no hay mesas'],
      steps: ['intenta reservar'],
      expectedResult: 've un aviso',
    },
  ],
};

describe('StoryTestCases', () => {
  let fixture: ComponentFixture<StoryTestCases>;
  let http: HttpTestingController;
  let toast: ToastService;
  let el: HTMLElement;

  const byId = (id: string): HTMLElement | null => el.querySelector(`[data-testid="${id}"]`);
  const all = (id: string): HTMLElement[] =>
    Array.from(el.querySelectorAll(`[data-testid="${id}"]`));
  const open = (): void => {
    (byId('test-cases-toggle') as HTMLButtonElement).click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        StoryTestCases,
        TranslocoTestingModule.forRoot({
          langs: { en: EN },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
          preloadLangs: true,
        }),
      ],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    toast = TestBed.inject(ToastService);
    fixture = TestBed.createComponent(StoryTestCases);
    fixture.componentRef.setInput('projectId', 'proj-1');
    fixture.componentRef.setInput('storyId', 'story-1');
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => http.verify());

  it('loads nothing until the section is opened, and shows the starting-point note', () => {
    expect(byId('test-cases-toggle')?.textContent).toContain('Show test cases');
    expect(el.textContent).toContain('A starting point.');
    http.expectNone(URL_CASES);
  });

  it('Given a story with criteria, when the section is opened, then it lists one case per criterion with its parts', () => {
    open();
    expect(byId('test-cases-loading')).not.toBeNull();
    http.expectOne(URL_CASES).flush(cases);
    fixture.detectChanges();

    expect(all('test-case')).toHaveLength(2);
    expect(all('test-case-title')[0].textContent).toContain('1. Camino feliz');
    expect(all('test-case-preconditions')[0].querySelectorAll('li')).toHaveLength(2);
    expect(all('test-case-steps')[0].textContent).toContain('abre la reserva');
    expect(all('test-case-expected')[0].textContent).toContain('recibe una confirmación');
    expect(byId('test-cases-toggle')?.textContent).toContain('Hide');
  });

  it('Given a story without criteria (422 STORY_WITHOUT_CRITERIA), then it says to add criteria first', () => {
    open();
    http
      .expectOne(URL_CASES)
      .flush({ code: 'STORY_WITHOUT_CRITERIA' }, { status: 422, statusText: 'Unprocessable' });
    fixture.detectChanges();

    expect(byId('test-cases-empty')?.textContent).toContain('Add criteria first.');
    expect(byId('test-cases-error')).toBeNull();
    expect(all('test-case')).toHaveLength(0);
  });

  it('shows an error with a retry for any other failure', () => {
    open();
    http.expectOne(URL_CASES).flush('boom', { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(byId('test-cases-error')).not.toBeNull();
    (el.querySelector('[data-testid="test-cases-error"] button') as HTMLButtonElement).click();
    http.expectOne(URL_CASES).flush(cases);
    fixture.detectChanges();

    expect(byId('test-cases-error')).toBeNull();
    expect(all('test-case')).toHaveLength(2);
  });

  it('reads the cases again when the criteria change while the section is open, but not while it is closed', () => {
    fixture.componentRef.setInput('refreshKey', 1);
    fixture.detectChanges();
    http.expectNone(URL_CASES);

    open();
    http.expectOne(URL_CASES).flush(cases);
    fixture.componentRef.setInput('refreshKey', 2);
    fixture.detectChanges();

    http.expectOne(URL_CASES).flush({ ...cases, items: [cases.items[0]] });
    fixture.detectChanges();
    expect(all('test-case')).toHaveLength(1);
  });

  it('copies a test case as text', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    open();
    http.expectOne(URL_CASES).flush(cases);
    fixture.detectChanges();

    (all('test-case-copy')[0] as HTMLButtonElement).click();
    await Promise.resolve();

    expect(writeText).toHaveBeenCalledTimes(1);
    const copied = (writeText.mock.calls[0] as unknown as [string])[0];
    expect(copied).toContain('Camino feliz');
    expect(copied).toContain('1. abre la reserva');
    expect(copied).toContain('Expected result: recibe una confirmación');
    expect(toast.toasts().at(-1)?.message).toBe('Copied.');
  });
});
