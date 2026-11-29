import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { UserStoryResponse } from '../../data/discovery.models';
import { StoryEstimateResponse } from '../../data/story-estimation.models';
import { ToastService } from '../../../../shared/toast/toast.service';
import { StoryEstimation } from './story-estimation';

const EN = {
  common: { close: 'Close', cancel: 'Cancel' },
  errors: { generic: 'Something went wrong.', AI_QUOTA_EXCEEDED: 'AI allowance used up.' },
  estimation: {
    action: 'Estimate with AI',
    title: 'Suggested estimate',
    points: '{{n}} pts',
    current: 'Now: {{n}} pts',
    confidence: { LOW: 'Low confidence', MEDIUM: 'Medium confidence', HIGH: 'High confidence' },
    lowNoReferences: 'Low confidence: no similar story with points.',
    lowConfidence: 'Low confidence: take it with caution.',
    split: 'This story is big. Consider splitting it.',
    references: 'Similar stories already estimated',
    noReferences: 'None.',
    teamDecides: 'It is only a suggestion.',
    apply: 'Apply {{n}} pts',
    discard: 'Discard',
    applied: 'The story now has {{n}} points.',
  },
};

const ESTIMATE_URL = '/api/projects/proj-1/stories/story-1/estimate';

const story: UserStoryResponse = {
  id: 'story-1',
  projectId: 'proj-1',
  sessionId: null,
  title: 'Pagar la reserva',
  role: 'comensal',
  action: 'pagar con tarjeta',
  benefit: 'confirmarla',
  priority: 'HIGH',
  storyPoints: 3,
  status: 'DRAFT',
};

const estimate: StoryEstimateResponse = {
  storyId: 'story-1',
  suggestedPoints: 5,
  reason: 'Parecida a «Reservar una mesa», con un poco más.',
  confidence: 'MEDIUM',
  similarStories: [
    { id: 'ref-1', title: 'Reservar una mesa', points: 5, similarity: 0.82 },
    { id: 'ref-2', title: 'Cancelar la reserva', points: 3, similarity: 0.61 },
  ],
  splitRecommended: false,
};

describe('StoryEstimation', () => {
  let fixture: ComponentFixture<StoryEstimation>;
  let http: HttpTestingController;
  let toast: ToastService;
  let el: HTMLElement;
  let applied: UserStoryResponse[];

  const byId = (id: string): HTMLElement | null => el.querySelector(`[data-testid="${id}"]`);
  const all = (id: string): HTMLElement[] =>
    Array.from(el.querySelectorAll(`[data-testid="${id}"]`));

  /** Presses "Estimar con IA" and answers the request with `body` (an error when given a status). */
  function ask(body: StoryEstimateResponse | { code: string }, status = 200): void {
    (byId('estimate-open') as HTMLButtonElement).click();
    fixture.detectChanges();
    const req = http.expectOne(ESTIMATE_URL);
    expect(req.request.method).toBe('POST');
    if (status === 200) req.flush(body);
    else req.flush(body, { status, statusText: 'Error' });
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        StoryEstimation,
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
    fixture = TestBed.createComponent(StoryEstimation);
    fixture.componentRef.setInput('projectId', 'proj-1');
    fixture.componentRef.setInput('storyId', 'story-1');
    fixture.componentRef.setInput('story', story);
    applied = [];
    fixture.componentInstance.applied.subscribe((s) => applied.push(s));
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => http.verify());

  it('asks nothing until "Estimar con IA" is pressed', () => {
    expect(byId('estimate-open')?.textContent).toContain('Estimate with AI');
    expect(byId('estimate-dialog')).toBeNull();
    http.expectNone(ESTIMATE_URL);
  });

  it('shows the spinner while the estimate is made', () => {
    (byId('estimate-open') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(byId('estimate-loading')).not.toBeNull();
    http.expectOne(ESTIMATE_URL).flush(estimate);
  });

  it('Given a story, when "Estimar con IA" is pressed, then it shows the value, the reason, the confidence and the references', () => {
    ask(estimate);

    expect(byId('estimate-points')?.textContent?.trim()).toBe('5');
    expect(byId('estimate-reason')?.textContent).toContain('Parecida a «Reservar una mesa»');
    expect(byId('estimate-confidence')?.textContent).toContain('Medium confidence');
    expect(byId('estimate-current')?.textContent).toContain('Now: 3 pts');
    expect(all('estimate-reference')).toHaveLength(2);
    expect(all('estimate-reference')[0].textContent).toContain('Reservar una mesa');
    expect(all('estimate-reference')[0].textContent).toContain('82 %');
    expect(byId('estimate-low-confidence')).toBeNull();
    expect(byId('estimate-split')).toBeNull();
    expect(byId('estimate-apply')?.textContent).toContain('Apply 5 pts');
    expect(applied).toHaveLength(0);
  });

  it('warns of low confidence when there are no references, and says so in the list', () => {
    ask({ ...estimate, confidence: 'LOW', similarStories: [] });

    expect(byId('estimate-low-confidence')?.textContent).toContain('no similar story with points');
    expect(byId('estimate-no-references')).not.toBeNull();
    expect(all('estimate-reference')).toHaveLength(0);
  });

  it('recommends splitting a big story', () => {
    ask({ ...estimate, suggestedPoints: 13, splitRecommended: true });

    expect(byId('estimate-split')?.textContent).toContain('Consider splitting it');
  });

  it('Given a suggestion, when Aplicar is pressed, then the story is saved with those points and the page is told', () => {
    ask(estimate);

    (byId('estimate-apply') as HTMLButtonElement).click();
    fixture.detectChanges();
    const req = http.expectOne('/api/projects/proj-1/stories/story-1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      title: 'Pagar la reserva',
      role: 'comensal',
      action: 'pagar con tarjeta',
      benefit: 'confirmarla',
      priority: 'HIGH',
      storyPoints: 5,
    });
    req.flush({ ...story, storyPoints: 5 });
    fixture.detectChanges();

    expect(applied).toHaveLength(1);
    expect(applied[0].storyPoints).toBe(5);
    expect(toast.toasts().at(-1)?.message).toBe('The story now has 5 points.');
    expect(byId('estimate-dialog')).toBeNull();
  });

  it('Given a suggestion, when Descartar is pressed, then nothing is saved and the dialog closes', () => {
    ask(estimate);

    (byId('estimate-discard') as HTMLButtonElement).click();
    fixture.detectChanges();

    http.expectNone('/api/projects/proj-1/stories/story-1');
    expect(applied).toHaveLength(0);
    expect(byId('estimate-dialog')).toBeNull();
  });

  it('does not offer to apply the value the story already has', () => {
    fixture.componentRef.setInput('story', { ...story, storyPoints: 5 });
    fixture.detectChanges();
    ask(estimate);

    expect((byId('estimate-apply') as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the quota message when the AI allowance is spent, with nothing to apply', () => {
    ask({ code: 'AI_QUOTA_EXCEEDED' }, 402);

    expect(byId('estimate-error')?.textContent).toContain('AI allowance used up.');
    expect(byId('estimate-apply')).toBeNull();
    expect(byId('estimate-discard')?.textContent).toContain('Close');
  });

  it('keeps the dialog open with the message when saving the value fails', () => {
    ask(estimate);

    (byId('estimate-apply') as HTMLButtonElement).click();
    http
      .expectOne('/api/projects/proj-1/stories/story-1')
      .flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(byId('estimate-error')?.textContent).toContain('Something went wrong.');
    expect(applied).toHaveLength(0);
  });
});
