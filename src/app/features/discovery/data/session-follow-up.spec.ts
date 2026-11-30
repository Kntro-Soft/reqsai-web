import { describe, expect, it } from 'vitest';
import {
  canFollowUp,
  followUpFilename,
  followUpLanguage,
  followUpMarkdown,
  pointsWithEvidence,
} from './session-follow-up';
import { SessionFollowUpResponse } from './session-follow-up.models';

const followUp: SessionFollowUpResponse = {
  summary: 'Hablamos de cómo reserva el comensal.',
  decisions: [
    { text: 'Reservar desde la web.', evidence: 'reserve una mesa en línea' },
    { text: 'Pagar con tarjeta.', evidence: null },
  ],
  openQuestions: [
    { text: '¿Cuántas horas antes se cancela?', evidence: '  ' },
    { text: '¿Hay cobro de penalidad?', evidence: 'lo de la penalidad' },
  ],
  language: 'es-PE',
};

describe('session follow-up rules', () => {
  it('only a session whose capture is over can have a follow-up', () => {
    expect(canFollowUp('STOPPED')).toBe(true);
    expect(canFollowUp('COMPLETED')).toBe(true);
    expect(canFollowUp('FAILED')).toBe(true);
    expect(canFollowUp('DRAFT')).toBe(false);
    expect(canFollowUp('RECORDING')).toBe(false);
    expect(canFollowUp('PAUSED')).toBe(false);
    expect(canFollowUp('PROCESSING')).toBe(false);
    expect(canFollowUp(null)).toBe(false);
  });

  it('writes the Markdown in Spanish with the summary, a list of decisions and numbered questions', () => {
    const text = followUpMarkdown(followUp, 'Kickoff con el restaurante');

    expect(text).toBe(
      [
        '# Seguimiento de la reunión: Kickoff con el restaurante',
        '',
        '## Resumen',
        '',
        'Hablamos de cómo reserva el comensal.',
        '',
        '## Lo que acordamos',
        '',
        '- Reservar desde la web.',
        '- Pagar con tarjeta.',
        '',
        '## Preguntas pendientes',
        '',
        '1. ¿Cuántas horas antes se cancela?',
        '2. ¿Hay cobro de penalidad?',
        '',
      ].join('\n'),
    );
  });

  it('writes the headings in English for an English session, and says nothing for an empty list', () => {
    const text = followUpMarkdown({
      summary: 'We talked.',
      decisions: [],
      openQuestions: [],
      language: 'en-US',
    });

    expect(text).toContain('# Meeting follow-up\n');
    expect(text).toContain('## Summary');
    expect(text).toContain('## What we agreed\n\nNothing for now.');
    expect(text).toContain('## Open questions\n\nNothing for now.');
  });

  it('keeps the evidence out of the text for the client', () => {
    expect(followUpMarkdown(followUp)).not.toContain('reserve una mesa en línea');
  });

  it('lists the points that really have evidence', () => {
    expect(pointsWithEvidence(followUp).map((p) => p.text)).toEqual([
      'Reservar desde la web.',
      '¿Hay cobro de penalidad?',
    ]);
  });

  it('picks the language of the headings', () => {
    expect(followUpLanguage('en')).toBe('en');
    expect(followUpLanguage('EN-gb')).toBe('en');
    expect(followUpLanguage('es-PE')).toBe('es');
    expect(followUpLanguage('pt-BR')).toBe('es');
    expect(followUpLanguage(undefined)).toBe('es');
  });

  it('names the file after the session and the date, with ASCII only', () => {
    const date = new Date(2026, 10, 29);

    expect(followUpFilename('Kickoff: ñandú / 2026!', date)).toBe(
      'seguimiento-kickoff-nandu-2026-20261129.md',
    );
    expect(followUpFilename('Kickoff', date, 'en')).toBe('follow-up-kickoff-20261129.md');
    expect(followUpFilename(null, date)).toBe('seguimiento-20261129.md');
    expect(followUpFilename('中文', date)).toBe('seguimiento-20261129.md');
  });
});
