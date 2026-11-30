/** Test cases derived from the acceptance criteria of the stories (F6). */

/** A test case derived from one acceptance criterion (GET /projects/{id}/stories/{id}/test-cases). */
export interface TestCaseResponse {
  /** The acceptance criterion it comes from. */
  criterionId: string;
  /** Position of the case in its story, from 1. */
  number: number;
  title: string;
  /** What must hold first (the criterion's Given). */
  preconditions: string[];
  /** What is done (the criterion's When). */
  steps: string[];
  /** What must happen (the criterion's Then). */
  expectedResult: string;
}

export interface StoryTestCasesResponse {
  storyId: string;
  storyTitle: string;
  items: TestCaseResponse[];
}

/** The file formats the test cases of a project can be exported in. */
export type TestCasesFormat = 'csv' | 'md';

/** Which stories the export covers: the approved ones, or all of them. */
export type TestCasesScope = 'APPROVED' | 'ALL';

/** What the analyst chose in the export dialog. */
export interface ExportTestCasesOptions {
  format: TestCasesFormat;
  scope: TestCasesScope;
  /** Language of the Markdown: `es` or `en`. */
  language: 'es' | 'en';
}
