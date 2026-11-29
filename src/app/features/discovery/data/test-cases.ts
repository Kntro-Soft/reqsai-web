import { TestCasesFormat } from './test-cases.models';

/**
 * Pure rules for the test cases of a story (F6). Kept free of Angular so they are unit-testable.
 */

/** The export's language for the interface language in use: English for `en*`, Spanish otherwise. */
export function exportLanguage(lang: string | null | undefined): 'es' | 'en' {
  return lang?.toLowerCase().startsWith('en') ? 'en' : 'es';
}

/** The name of the file when the server suggests none: `casos-de-prueba.<format>`. */
export function fallbackTestCasesFilename(format: TestCasesFormat): string {
  return `casos-de-prueba.${format}`;
}

/** The test case as plain text, to copy it: title, preconditions, numbered steps and expected result. */
export function testCaseAsText(
  testCase: { title: string; preconditions: string[]; steps: string[]; expectedResult: string },
  labels: { preconditions: string; steps: string; expected: string },
): string {
  const lines = [testCase.title, '', `${labels.preconditions}:`];
  testCase.preconditions.forEach((p) => lines.push(`- ${p}`));
  lines.push('', `${labels.steps}:`);
  testCase.steps.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  lines.push('', `${labels.expected}: ${testCase.expectedResult}`);
  return lines.join('\n');
}
