import { describe, expect, it } from 'vitest';
import {
  coverageBarWidth,
  coverageLevel,
  isCoverageAvailable,
  segmentSessionParams,
} from './session-coverage';

describe('session coverage rules', () => {
  it('only a session whose capture is over can be checked', () => {
    expect(isCoverageAvailable('STOPPED')).toBe(true);
    expect(isCoverageAvailable('COMPLETED')).toBe(true);
    expect(isCoverageAvailable('FAILED')).toBe(true);
    expect(isCoverageAvailable('DRAFT')).toBe(false);
    expect(isCoverageAvailable('RECORDING')).toBe(false);
    expect(isCoverageAvailable('PAUSED')).toBe(false);
    expect(isCoverageAvailable('PROCESSING')).toBe(false);
    expect(isCoverageAvailable(null)).toBe(false);
  });

  it('clamps the bar to 0..100 and reads a missing value as 0', () => {
    expect(coverageBarWidth(42)).toBe(42);
    expect(coverageBarWidth(41.6)).toBe(42);
    expect(coverageBarWidth(150)).toBe(100);
    expect(coverageBarWidth(-5)).toBe(0);
    expect(coverageBarWidth(null)).toBe(0);
    expect(coverageBarWidth(Number.NaN)).toBe(0);
  });

  it('reads the coverage level at the borders', () => {
    expect(coverageLevel(0, 0)).toBe('none');
    expect(coverageLevel(0, 5)).toBe('low');
    expect(coverageLevel(59, 5)).toBe('low');
    expect(coverageLevel(60, 5)).toBe('partial');
    expect(coverageLevel(99, 5)).toBe('partial');
    expect(coverageLevel(100, 5)).toBe('full');
  });

  it('links a segment to its place in the session', () => {
    expect(segmentSessionParams('sess-1', 14)).toEqual({ session: 'sess-1', segment: 14 });
  });
});
