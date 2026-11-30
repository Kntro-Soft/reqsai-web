import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionFollowUpResponse } from '../../data/session-follow-up.models';
import { ToastService } from '../../../../shared/toast/toast.service';
import { SessionFollowUp } from './session-follow-up';

const EN = {
  common: { cancel: 'Cancel' },
  errors: {
    generic: 'Something went wrong.',
    AI_QUOTA_EXCEEDED: 'AI allowance used up.',
    SESSION_WITHOUT_CONTENT: 'No transcript to summarize.',
  },
  followUp: {
    title: 'Meeting follow-up',
    hint: 'A draft: edit it before you send it.',
    textLabel: 'Follow-up text',
    sources: 'Where each point comes from ({{count}})',
    regenerate: 'Write again',
    copy: 'Copy',
    download: 'Download .md',
    copied: 'Copied.',
    copyFailed: 'Could not copy.',
    downloaded: 'Downloaded.',
  },
};

const URL_FOLLOW_UP = '/api/projects/proj-1/sessions/sess-1/follow-up';

const response: SessionFollowUpResponse = {
  summary: 'Hablamos de cómo reserva el comensal.',
  decisions: [{ text: 'Reservar desde la web.', evidence: 'reserve una mesa en línea' }],
  openQuestions: [{ text: '¿Cuántas horas antes se cancela?', evidence: null }],
  language: 'es-PE',
};

describe('SessionFollowUp', () => {
  let fixture: ComponentFixture<SessionFollowUp>;
  let http: HttpTestingController;
  let toast: ToastService;
  let el: HTMLElement;

  const byId = (id: string): HTMLElement | null => el.querySelector(`[data-testid="${id}"]`);
  const text = (): HTMLTextAreaElement => byId('follow-up-text') as HTMLTextAreaElement;

  function openDialog(): void {
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
  }

  function answer(body: SessionFollowUpResponse | { code: string }, status = 200): void {
    const req = http.expectOne(URL_FOLLOW_UP);
    expect(req.request.method).toBe('POST');
    if (status === 200) req.flush(body);
    else req.flush(body, { status, statusText: 'Error' });
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        SessionFollowUp,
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
    fixture = TestBed.createComponent(SessionFollowUp);
    fixture.componentRef.setInput('projectId', 'proj-1');
    fixture.componentRef.setInput('sessionId', 'sess-1');
    fixture.componentRef.setInput('sessionTitle', 'Kickoff con el restaurante');
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
    URL.createObjectURL = vi.fn(() => 'blob:fake');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => http.verify());

  it('asks for nothing while the dialog is closed', () => {
    http.expectNone(URL_FOLLOW_UP);
    expect(byId('follow-up-dialog')).toBeNull();
  });

  it('shows the spinner while the follow-up is written', () => {
    openDialog();

    expect(byId('follow-up-loading')).not.toBeNull();
    http.expectOne(URL_FOLLOW_UP).flush(response);
  });

  it('Given a session with a transcript, when the dialog opens, then the follow-up is an editable text with the summary, the decisions and the open questions', () => {
    openDialog();
    answer(response);

    const value = text().value;
    expect(value).toContain('# Seguimiento de la reunión: Kickoff con el restaurante');
    expect(value).toContain('Hablamos de cómo reserva el comensal.');
    expect(value).toContain('- Reservar desde la web.');
    expect(value).toContain('1. ¿Cuántas horas antes se cancela?');
    expect(text().disabled).toBe(false);
  });

  it('shows where each point comes from, apart from the text', () => {
    openDialog();
    answer(response);

    expect(byId('follow-up-sources')?.textContent).toContain('Where each point comes from (1)');
    expect(byId('follow-up-source')?.textContent).toContain('reserve una mesa en línea');
    expect(text().value).not.toContain('reserve una mesa en línea');
  });

  it('copies the text as the analyst edited it', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    openDialog();
    answer(response);

    text().value = 'Texto corregido por el analista';
    text().dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (byId('follow-up-copy') as HTMLButtonElement).click();
    await Promise.resolve();

    expect(writeText).toHaveBeenCalledWith('Texto corregido por el analista');
    expect(toast.toasts().at(-1)?.message).toBe('Copied.');
  });

  it('downloads the edited text as a .md named after the session', async () => {
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((blob: Blob | MediaSource) => {
      blobs.push(blob as Blob);
      return 'blob:fake';
    });
    openDialog();
    answer(response);
    text().value = 'Texto final';
    text().dispatchEvent(new Event('input'));
    fixture.detectChanges();

    (byId('follow-up-download') as HTMLButtonElement).click();

    expect(blobs).toHaveLength(1);
    expect(await blobs[0].text()).toBe('Texto final');
    expect(blobs[0].type).toContain('text/markdown');
    expect(toast.toasts().at(-1)?.message).toBe('Downloaded.');
  });

  it('Given a session without a transcript (422 SESSION_WITHOUT_CONTENT), then it says there is nothing to summarize and offers no text', () => {
    openDialog();
    answer({ code: 'SESSION_WITHOUT_CONTENT' }, 422);

    expect(byId('follow-up-error')?.textContent).toContain('No transcript to summarize.');
    expect(byId('follow-up-text')).toBeNull();
    expect((byId('follow-up-copy') as HTMLButtonElement).disabled).toBe(true);
    expect((byId('follow-up-download') as HTMLButtonElement).disabled).toBe(true);
  });

  it('Given the AI allowance is spent (402), then it shows the quota message', () => {
    openDialog();
    answer({ code: 'AI_QUOTA_EXCEEDED' }, 402);

    expect(byId('follow-up-error')?.textContent).toContain('AI allowance used up.');
  });

  it('does not write it again when the dialog is closed and opened for the same session, but does on "Write again"', () => {
    openDialog();
    answer(response);
    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    http.expectNone(URL_FOLLOW_UP);

    (byId('follow-up-regenerate') as HTMLButtonElement).click();
    fixture.detectChanges();
    answer({ ...response, summary: 'Otro resumen.' });

    expect(text().value).toContain('Otro resumen.');
  });

  it('writes a new one for another session, and tries again after an error when reopened', () => {
    openDialog();
    answer({ code: 'AI_QUOTA_EXCEEDED' }, 402);
    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    answer(response);
    expect(text().value).toContain('Hablamos');

    fixture.componentRef.setInput('sessionId', 'sess-2');
    fixture.detectChanges();
    const req = http.expectOne('/api/projects/proj-1/sessions/sess-2/follow-up');
    req.flush({ ...response, summary: 'Resumen de la otra sesión.' });
    fixture.detectChanges();

    expect(text().value).toContain('Resumen de la otra sesión.');
  });
});
