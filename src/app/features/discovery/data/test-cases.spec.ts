import { describe, expect, it } from 'vitest';
import { exportLanguage, fallbackTestCasesFilename, testCaseAsText } from './test-cases';

describe('test case rules', () => {
  it('exports in English for an English interface and in Spanish otherwise', () => {
    expect(exportLanguage('en')).toBe('en');
    expect(exportLanguage('en-US')).toBe('en');
    expect(exportLanguage('es')).toBe('es');
    expect(exportLanguage(undefined)).toBe('es');
  });

  it('names a file with no server name after the format', () => {
    expect(fallbackTestCasesFilename('csv')).toBe('casos-de-prueba.csv');
    expect(fallbackTestCasesFilename('md')).toBe('casos-de-prueba.md');
  });

  it('writes a test case as plain text with numbered steps', () => {
    const text = testCaseAsText(
      {
        title: 'Camino feliz',
        preconditions: ['hay mesas libres', 'inició sesión'],
        steps: ['abre la reserva', 'confirma'],
        expectedResult: 'recibe una confirmación',
      },
      { preconditions: 'Precondiciones', steps: 'Pasos', expected: 'Resultado esperado' },
    );

    expect(text).toBe(
      [
        'Camino feliz',
        '',
        'Precondiciones:',
        '- hay mesas libres',
        '- inició sesión',
        '',
        'Pasos:',
        '1. abre la reserva',
        '2. confirma',
        '',
        'Resultado esperado: recibe una confirmación',
      ].join('\n'),
    );
  });
});
