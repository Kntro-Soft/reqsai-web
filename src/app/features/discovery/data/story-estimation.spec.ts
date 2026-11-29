import { describe, expect, it } from 'vitest';
import {
  ESTIMATION_SCALE,
  changesPoints,
  isLowConfidence,
  similarityPercent,
} from './story-estimation';

describe('story estimation rules', () => {
  it('knows the team scale', () => {
    expect(ESTIMATION_SCALE).toEqual([1, 2, 3, 5, 8, 13, 21]);
  });

  it('shows the similarity as a whole percentage, clamped, and a bad value as 0', () => {
    expect(similarityPercent(0.82)).toBe(82);
    expect(similarityPercent(0.826)).toBe(83);
    expect(similarityPercent(1.4)).toBe(100);
    expect(similarityPercent(-0.2)).toBe(0);
    expect(similarityPercent(null)).toBe(0);
    expect(similarityPercent(Number.NaN)).toBe(0);
  });

  it('warns only about a low confidence', () => {
    expect(isLowConfidence('LOW')).toBe(true);
    expect(isLowConfidence('MEDIUM')).toBe(false);
    expect(isLowConfidence('HIGH')).toBe(false);
    expect(isLowConfidence(null)).toBe(false);
  });

  it('applying changes the story only when the points differ', () => {
    expect(changesPoints(null, 5)).toBe(true);
    expect(changesPoints(undefined, 5)).toBe(true);
    expect(changesPoints(3, 5)).toBe(true);
    expect(changesPoints(5, 5)).toBe(false);
  });
});
