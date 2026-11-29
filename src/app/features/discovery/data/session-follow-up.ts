import { FollowUpPoint, SessionFollowUpResponse } from './session-follow-up.models';

/**
 * Pure rules for the follow-up of a meeting (F5): when a session can have one, how the text is written, and the
 * name of the file. Kept free of Angular so they are unit-testable.
 */

/** A session can have a follow-up once the capture is over: stopped, completed or failed. */
export function canFollowUp(status: string | null | undefined): boolean {
  return status === 'STOPPED' || status === 'COMPLETED' || status === 'FAILED';
}

interface Headings {
  title: string;
  summary: string;
  decisions: string;
  questions: string;
  none: string;
}

const HEADINGS: Record<'es' | 'en', Headings> = {
  es: {
    title: 'Seguimiento de la reunión',
    summary: 'Resumen',
    decisions: 'Lo que acordamos',
    questions: 'Preguntas pendientes',
    none: 'Nada por ahora.',
  },
  en: {
    title: 'Meeting follow-up',
    summary: 'Summary',
    decisions: 'What we agreed',
    questions: 'Open questions',
    none: 'Nothing for now.',
  },
};

/** The headings' language: English for an English session, Spanish otherwise. */
export function followUpLanguage(tag: string | null | undefined): 'es' | 'en' {
  return tag?.toLowerCase().startsWith('en') ? 'en' : 'es';
}

/**
 * The follow-up as Markdown, ready to be edited and sent: a title (the session's, when known), the summary, what
 * was agreed as a list and the open questions as a numbered list. The evidence is not part of the text: it is for
 * the analyst to check, not for the client.
 */
export function followUpMarkdown(
  followUp: SessionFollowUpResponse,
  sessionTitle?: string | null,
): string {
  const h = HEADINGS[followUpLanguage(followUp.language)];
  const title = sessionTitle?.trim() ? `${h.title}: ${sessionTitle.trim()}` : h.title;
  const decisions = followUp.decisions.length
    ? followUp.decisions.map((d) => `- ${d.text}`).join('\n')
    : h.none;
  const questions = followUp.openQuestions.length
    ? followUp.openQuestions.map((q, i) => `${i + 1}. ${q.text}`).join('\n')
    : h.none;
  return [
    `# ${title}`,
    '',
    `## ${h.summary}`,
    '',
    followUp.summary,
    '',
    `## ${h.decisions}`,
    '',
    decisions,
    '',
    `## ${h.questions}`,
    '',
    questions,
    '',
  ].join('\n');
}

/** The points that rest on a quote of the transcript, for the analyst to check the sources. */
export function pointsWithEvidence(followUp: SessionFollowUpResponse): FollowUpPoint[] {
  return [...followUp.decisions, ...followUp.openQuestions].filter(
    (p) => p.evidence != null && p.evidence.trim() !== '',
  );
}

/** A file name for the follow-up: `seguimiento-<title>-<yyyyMMdd>.md`, ASCII letters and digits only. */
export function followUpFilename(
  sessionTitle: string | null | undefined,
  date: Date,
  language: 'es' | 'en' = 'es',
): string {
  const base = language === 'en' ? 'follow-up' : 'seguimiento';
  const slug = (sessionTitle ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return [base, slug, stamp].filter(Boolean).join('-') + '.md';
}

/** Hands a Markdown text to the browser as a download. */
export function saveMarkdown(text: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
