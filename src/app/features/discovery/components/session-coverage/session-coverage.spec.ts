import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SuggestionResponse } from '../../data/discovery.models';
import { SessionCoverageResponse } from '../../data/session-coverage.models';
import { ToastService } from '../../../../shared/toast/toast.service';
import { SessionCoverage } from './session-coverage';

const EN = {
  discovery: { retry: 'Retry' },
  errors: {
    generic: 'Something went wrong.',
    AI_QUOTA_EXCEEDED: 'AI allowance used up.',
  },
  coverage: {
    title: 'Meeting coverage',
    hint: 'Uncovered fragments.',
    summary: '{{covered}} of {{total}} relevant fragments are covered.',
    nothingRelevant: 'Nothing relevant to measure.',
    complete: 'Everything is covered.',
    notFinished: 'The session must finish first.',
    loadError: 'Could not load.',
    generate: 'Generate story',
    viewInTranscript: 'View in the transcript',
    generated: 'Drafts added: {{count}}.',
    alreadyCovered: 'Already covered.',
  },
};

const COVERAGE_URL = '/api/projects/proj-1/sessions/sess-1/coverage';

const partial: SessionCoverageResponse = {
  coveragePercent: 50,
  relevantSegments: 2,
  coveredSegments: 1,
  uncovered: [
    {
      sequence: 2,
      startMs: 754_000,
      endMs: 761_500,
      speaker: 'Luis Mesa',
      text: '¿La reserva se paga?',
    },
  ],
};

describe('SessionCoverage', () => {
  let fixture: ComponentFixture<SessionCoverage>;
  let http: HttpTestingController;
  let toast: ToastService;
  let el: HTMLElement;
  let generated: SuggestionResponse[][];

  function create(canGenerate = true): void {
    fixture = TestBed.createComponent(SessionCoverage);
    fixture.componentRef.setInput('projectId', 'proj-1');
    fixture.componentRef.setInput('sessionId', 'sess-1');
    fixture.componentRef.setInput('canGenerate', canGenerate);
    generated = [];
    fixture.componentInstance.generated.subscribe((s) => generated.push(s));
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  }

  const byId = (id: string): HTMLElement | null => el.querySelector(`[data-testid="${id}"]`);
  const all = (id: string): HTMLElement[] =>
    Array.from(el.querySelectorAll(`[data-testid="${id}"]`));

  function answer(body: SessionCoverageResponse): void {
    http.expectOne(COVERAGE_URL).flush(body);
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        SessionCoverage,
        TranslocoTestingModule.forRoot({
          langs: { en: EN },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
          preloadLangs: true,
        }),
      ],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    toast = TestBed.inject(ToastService);
  });

  afterEach(() => http.verify());

  it('shows the spinner while the coverage loads', () => {
    create();

    expect(byId('coverage-loading')).not.toBeNull();
    http.expectOne(COVERAGE_URL).flush(partial);
  });

  it('Given a finished session, then it shows the percentage, the bar and each uncovered fragment with its minute', () => {
    create();
    answer(partial);

    expect(byId('coverage-percent')?.textContent).toContain('50 %');
    expect(byId('coverage-bar')?.getAttribute('aria-valuenow')).toBe('50');
    expect(byId('coverage-summary')?.textContent).toContain('1 of 2 relevant fragments');
    expect(all('coverage-segment')).toHaveLength(1);
    expect(byId('coverage-minute')?.textContent).toContain('12:34');
    expect(byId('coverage-speaker')?.textContent).toContain('Luis Mesa');
    expect(byId('coverage-text')?.textContent).toContain('¿La reserva se paga?');
  });

  it('links each fragment to its place in the transcript', () => {
    create();
    answer(partial);

    const url = new URL((byId('coverage-link') as HTMLAnchorElement).href, 'http://localhost');
    expect(url.pathname).toBe('/projects/proj-1/sessions');
    expect(url.searchParams.get('session')).toBe('sess-1');
    expect(url.searchParams.get('segment')).toBe('2');
  });

  it('says so when every relevant fragment is covered', () => {
    create();
    answer({ coveragePercent: 100, relevantSegments: 2, coveredSegments: 2, uncovered: [] });

    expect(byId('coverage-complete')).not.toBeNull();
    expect(all('coverage-segment')).toHaveLength(0);
  });

  it('says there is nothing relevant when the transcript has no content', () => {
    create();
    answer({ coveragePercent: 0, relevantSegments: 0, coveredSegments: 0, uncovered: [] });

    expect(byId('coverage-summary')?.textContent).toContain('Nothing relevant');
    expect(byId('coverage-complete')).toBeNull();
  });

  it('asks the session to finish when it is still being captured (422 SESSION_NOT_FINISHED)', () => {
    create();
    http
      .expectOne(COVERAGE_URL)
      .flush({ code: 'SESSION_NOT_FINISHED' }, { status: 422, statusText: 'Unprocessable' });
    fixture.detectChanges();

    expect(byId('coverage-not-finished')?.textContent).toContain('must finish first');
    expect(byId('coverage-error')).toBeNull();
  });

  it('shows an error with a retry that loads again', () => {
    create();
    http.expectOne(COVERAGE_URL).flush('boom', { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(byId('coverage-error')).not.toBeNull();
    (el.querySelector('[data-testid="coverage-error"] button') as HTMLButtonElement).click();
    answer(partial);

    expect(byId('coverage-error')).toBeNull();
    expect(all('coverage-segment')).toHaveLength(1);
  });

  it('Given an uncovered fragment, when "Generar historia" is pressed, then it asks for a story from that segment and hands the drafts over', () => {
    create();
    answer(partial);

    (byId('coverage-generate') as HTMLButtonElement).click();
    fixture.detectChanges();
    const req = http.expectOne(`${COVERAGE_URL}/segments/2/story`);
    expect(req.request.method).toBe('POST');
    expect((byId('coverage-generate') as HTMLButtonElement).disabled).toBe(true);
    req.flush([{ id: 'sug-1' }]);
    fixture.detectChanges();

    expect(generated).toHaveLength(1);
    expect(generated[0][0].id).toBe('sug-1');
    expect(toast.toasts().at(-1)?.message).toContain('Drafts added: 1');
    expect((byId('coverage-generate') as HTMLButtonElement).disabled).toBe(false);
  });

  it('tells the analyst when the backlog already covers the fragment', () => {
    create();
    answer(partial);

    (byId('coverage-generate') as HTMLButtonElement).click();
    http.expectOne(`${COVERAGE_URL}/segments/2/story`).flush([]);

    expect(generated).toHaveLength(0);
    expect(toast.toasts().at(-1)?.message).toContain('Already covered');
  });

  it('shows the quota message when the AI allowance is spent', () => {
    create();
    answer(partial);

    (byId('coverage-generate') as HTMLButtonElement).click();
    http
      .expectOne(`${COVERAGE_URL}/segments/2/story`)
      .flush({ code: 'AI_QUOTA_EXCEEDED' }, { status: 402, statusText: 'Payment Required' });

    expect(generated).toHaveLength(0);
    expect(toast.toasts().at(-1)?.message).toContain('AI allowance used up');
  });

  it('hides "Generar historia" from someone who cannot run sessions', () => {
    create(false);
    answer(partial);

    expect(all('coverage-segment')).toHaveLength(1);
    expect(byId('coverage-generate')).toBeNull();
  });
});
