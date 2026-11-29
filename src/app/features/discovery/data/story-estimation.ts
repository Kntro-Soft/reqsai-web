import { EstimateConfidence } from './story-estimation.models';

/**
 * Pure rules for showing the AI's story point suggestion (F2). Kept free of Angular so they are unit-testable.
 */

/** The team's scale; the API only ever suggests one of these. */
export const ESTIMATION_SCALE: readonly number[] = [1, 2, 3, 5, 8, 13, 21];

/** The similarity of a reference as a whole percentage, clamped to 0..100 (a bad value reads as 0). */
export function similarityPercent(similarity: number | null | undefined): number {
  if (similarity == null || !Number.isFinite(similarity)) return 0;
  return Math.min(100, Math.max(0, Math.round(similarity * 100)));
}

/** Whether the suggestion is weak: low confidence, which the dialog warns about. */
export function isLowConfidence(confidence: EstimateConfidence | null | undefined): boolean {
  return confidence === 'LOW';
}

/** Whether applying the value would change the story (it has other points, or none). */
export function changesPoints(current: number | null | undefined, suggested: number): boolean {
  return current == null || current !== suggested;
}
