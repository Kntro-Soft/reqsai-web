import { describe, expect, it } from 'vitest';
import {
  complementsOf,
  conflictsOf,
  conflictsVerdict,
  isConflict,
  similarityPercent,
  unrelatedCount,
} from './story-conflicts';
import { StoryConflictItem, StoryConflictsResponse, StoryRelation } from './story-conflicts.models';

function item(
  relation: StoryRelation,
  similarity: number,
  id = relation + similarity,
): StoryConflictItem {
  return { storyId: id, title: id, relation, explanation: '', similarity };
}

function response(...items: StoryConflictItem[]): StoryConflictsResponse {
  return { storyId: 's', compared: items.length, items };
}

describe('story conflicts rules', () => {
  it('only a duplicate or a contradiction is a conflict', () => {
    expect(isConflict('DUPLICADA')).toBe(true);
    expect(isConflict('CONTRADICTORIA')).toBe(true);
    expect(isConflict('COMPLEMENTARIA')).toBe(false);
    expect(isConflict('SIN_RELACION')).toBe(false);
  });

  it('lists the conflicts with contradictions first, then by similarity', () => {
    const result = response(
      item('DUPLICADA', 0.95),
      item('COMPLEMENTARIA', 0.9),
      item('CONTRADICTORIA', 0.6),
      item('DUPLICADA', 0.7),
      item('SIN_RELACION', 0.5),
    );

    expect(conflictsOf(result).map((i) => [i.relation, i.similarity])).toEqual([
      ['CONTRADICTORIA', 0.6],
      ['DUPLICADA', 0.95],
      ['DUPLICADA', 0.7],
    ]);
  });

  it('lists the compatible stories nearest first and counts the unrelated ones', () => {
    const result = response(
      item('COMPLEMENTARIA', 0.7),
      item('SIN_RELACION', 0.9),
      item('COMPLEMENTARIA', 0.8),
      item('SIN_RELACION', 0.5),
    );

    expect(complementsOf(result).map((i) => i.similarity)).toEqual([0.8, 0.7]);
    expect(unrelatedCount(result)).toBe(2);
  });

  it('says conflicts, none or no similar story', () => {
    expect(conflictsVerdict(response(item('CONTRADICTORIA', 0.9)))).toBe('conflicts');
    expect(conflictsVerdict(response(item('COMPLEMENTARIA', 0.9), item('SIN_RELACION', 0.6)))).toBe(
      'none',
    );
    expect(conflictsVerdict({ storyId: 's', compared: 0, items: [] })).toBe('noSimilar');
  });

  it('shows the similarity as a whole percentage, clamped, and a bad value as 0', () => {
    expect(similarityPercent(0.884)).toBe(88);
    expect(similarityPercent(2)).toBe(100);
    expect(similarityPercent(-1)).toBe(0);
    expect(similarityPercent(undefined)).toBe(0);
    expect(similarityPercent(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('does not reorder the response it is given', () => {
    const result = response(item('DUPLICADA', 0.7), item('CONTRADICTORIA', 0.6));
    conflictsOf(result);
    expect(result.items.map((i) => i.relation)).toEqual(['DUPLICADA', 'CONTRADICTORIA']);
  });
});
