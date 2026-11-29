import { SessionStatus } from './discovery.models';

/**
 * Pure rules for the coverage of a meeting by its stories (F4). Kept free of Angular so they are
 * unit-testable.
 */

/** A session can be checked for coverage once the capture is over: stopped, completed or failed. */
export function isCoverageAvailable(status: SessionStatus | null | undefined): boolean {
  return status === 'STOPPED' || status === 'COMPLETED' || status === 'FAILED';
}

/** The bar's width: the percentage clamped to 0..100; a missing or non-finite value reads as 0. */
export function coverageBarWidth(percent: number | null | undefined): number {
  if (percent == null || !Number.isFinite(percent)) return 0;
  return Math.min(100, Math.max(0, Math.round(percent)));
}

/** How the coverage reads at a glance: nothing relevant to measure, thin, partial or complete. */
export type CoverageLevel = 'none' | 'low' | 'partial' | 'full';

export function coverageLevel(percent: number, relevantSegments: number): CoverageLevel {
  if (relevantSegments <= 0) return 'none';
  if (percent >= 100) return 'full';
  return percent >= 60 ? 'partial' : 'low';
}

/** The query params that open the session at the segment the fragment starts in. */
export function segmentSessionParams(
  sessionId: string,
  sequence: number,
): { session: string; segment: number } {
  return { session: sessionId, segment: sequence };
}
