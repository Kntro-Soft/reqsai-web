import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { StoryConflictsResponse } from '../../data/story-conflicts.models';
import { StoryConflicts } from './story-conflicts';

const EN = {
  errors: { generic: 'Something went wrong.', AI_QUOTA_EXCEEDED: 'AI allowance used up.' },
  conflicts: {
    title: 'Possible conflicts',
    hint: 'It only informs.',
    review: 'Review',
    reviewAgain: 'Review again',
    noSimilar: 'No conflicts found: no similar stories.',
    none: 'No conflicts found. {{count}} similar stories were compared.',
    related: 'Related and compatible',
    unrelated: '{{count}} similar stories have no relation.',
    similarity: '{{percent}} % similar',
    decision: 'The decision is yours.',
    relation: {
      DUPLICADA: 'Duplicate',
      CONTRADICTORIA: 'Contradictory',
      COMPLEMENTARIA: 'Complementary',
      SIN_RELACION: 'No relation',
    },
  },
};

const URL_CONFLICTS = '/api/projects/proj-1/stories/story-1/conflicts';

const contradiction: StoryConflictsResponse = {
  storyId: 'story-1',
  compared: 3,
  items: [
    {
      storyId: 'other-1',
      title: 'Cancelar hasta 24 horas antes',
      relation: 'CONTRADICTORIA',
      explanation: 'Esta dice 24 horas y la otra 2.',
      similarity: 0.88,
    },
    {
      storyId: 'other-2',
      title: 'Ver mis reservas',
      relation: 'COMPLEMENTARIA',
      explanation: 'Mismo flujo.',
      similarity: 0.7,
    },
    {
      storyId: 'other-3',
      title: 'Exportar el menú',
      relation: 'SIN_RELACION',
      explanation: '',
      similarity: 0.55,
    },
  ],
};

describe('StoryConflicts', () => {
  let fixture: ComponentFixture<StoryConflicts>;
  let http: HttpTestingController;
  let el: HTMLElement;

  const byId = (id: string): HTMLElement | null => el.querySelector(`[data-testid="${id}"]`);
  const all = (id: string): HTMLElement[] =>
    Array.from(el.querySelectorAll(`[data-testid="${id}"]`));

  function review(body: StoryConflictsResponse | { code: string }, status = 200): void {
    (byId('conflicts-review') as HTMLButtonElement).click();
    fixture.detectChanges();
    const req = http.expectOne(URL_CONFLICTS);
    expect(req.request.method).toBe('POST');
    if (status === 200) req.flush(body);
    else req.flush(body, { status, statusText: 'Error' });
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        StoryConflicts,
        TranslocoTestingModule.forRoot({
          langs: { en: EN },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
          preloadLangs: true,
        }),
      ],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(StoryConflicts);
    fixture.componentRef.setInput('projectId', 'proj-1');
    fixture.componentRef.setInput('storyId', 'story-1');
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => http.verify());

  it('compares nothing until "Revisar" is pressed', () => {
    expect(byId('conflicts-review')?.textContent).toContain('Review');
    http.expectNone(URL_CONFLICTS);
  });

  it('shows the spinner while the story is reviewed and blocks a second request', () => {
    (byId('conflicts-review') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('hlm-spinner')).not.toBeNull();
    expect((byId('conflicts-review') as HTMLButtonElement).disabled).toBe(true);
    http.expectOne(URL_CONFLICTS).flush(contradiction);
  });

  it('Given a contradictory story, when "Revisar" is pressed, then it shows it marked CONTRADICTORIA with the sentence and a link to it', () => {
    review(contradiction);

    expect(all('conflict')).toHaveLength(1);
    expect(byId('conflict-relation')?.textContent).toContain('Contradictory');
    expect(byId('conflict-explanation')?.textContent).toContain('Esta dice 24 horas y la otra 2.');
    expect(byId('conflict-link')?.textContent).toContain('Cancelar hasta 24 horas antes');
    const link = byId('conflict-link') as HTMLAnchorElement;
    expect(new URL(link.href, 'http://localhost').pathname).toBe(
      '/projects/proj-1/stories/other-1',
    );
    expect(el.textContent).toContain('88 % similar');
    expect(byId('conflicts-review')?.textContent).toContain('Review again');
  });

  it("lists the compatible stories apart and counts the unrelated ones, and reminds that the decision is the analyst's", () => {
    review(contradiction);

    expect(all('conflict-related')).toHaveLength(1);
    expect(byId('conflict-related')?.textContent).toContain('Ver mis reservas');
    expect(byId('conflicts-unrelated')?.textContent).toContain(
      '1 similar stories have no relation.',
    );
    expect(el.textContent).toContain('The decision is yours.');
  });

  it('puts duplicates after contradictions', () => {
    review({
      ...contradiction,
      items: [
        {
          storyId: 'd',
          title: 'Duplicada',
          relation: 'DUPLICADA',
          explanation: 'Igual.',
          similarity: 0.95,
        },
        contradiction.items[0],
      ],
    });

    expect(all('conflict').map((e) => e.getAttribute('data-relation'))).toEqual([
      'CONTRADICTORIA',
      'DUPLICADA',
    ]);
  });

  it('Given a story with nothing like it, then it says no conflicts were found', () => {
    review({ storyId: 'story-1', compared: 0, items: [] });

    expect(byId('conflicts-none-similar')?.textContent).toContain(
      'No conflicts found: no similar stories.',
    );
    expect(all('conflict')).toHaveLength(0);
  });

  it('Given similar stories without conflict, then it says none was found and how many were compared', () => {
    review({
      storyId: 'story-1',
      compared: 2,
      items: [contradiction.items[1], contradiction.items[2]],
    });

    expect(byId('conflicts-none')?.textContent).toContain('2 similar stories were compared');
    expect(all('conflict')).toHaveLength(0);
    expect(all('conflict-related')).toHaveLength(1);
  });

  it('shows the quota message when the AI allowance is spent', () => {
    review({ code: 'AI_QUOTA_EXCEEDED' }, 402);

    expect(byId('conflicts-error')?.textContent).toContain('AI allowance used up.');
    expect(all('conflict')).toHaveLength(0);
    expect((byId('conflicts-review') as HTMLButtonElement).disabled).toBe(false);
  });

  it('drops the result when the story changes, since it no longer describes it', () => {
    review(contradiction);
    expect(all('conflict')).toHaveLength(1);

    fixture.componentRef.setInput('refreshKey', 1);
    fixture.detectChanges();

    expect(all('conflict')).toHaveLength(0);
    expect(byId('conflicts-review')?.textContent).toContain('Review');
    expect(byId('conflicts-review')?.textContent).not.toContain('again');
  });

  it('ignores an answer that arrives after the story changed', () => {
    (byId('conflicts-review') as HTMLButtonElement).click();
    fixture.detectChanges();
    const pending = http.expectOne(URL_CONFLICTS);

    fixture.componentRef.setInput('refreshKey', 1);
    fixture.detectChanges();
    pending.flush(contradiction);
    fixture.detectChanges();

    expect(all('conflict')).toHaveLength(0);
  });
});
