import { StoryConflictItem, StoryConflictsResponse, StoryRelation } from './story-conflicts.models';

/**
 * Pure rules for showing the conflicts of a story (F3). Kept free of Angular so they are unit-testable.
 */

/** True for the relations the analyst must look at before approving: a duplicate or a contradiction. */
export function isConflict(relation: StoryRelation): boolean {
  return relation === 'DUPLICADA' || relation === 'CONTRADICTORIA';
}

/** The compared stories that are a duplicate or a contradiction, contradictions first, then by similarity. */
export function conflictsOf(response: StoryConflictsResponse): StoryConflictItem[] {
  return response.items
    .filter((item) => isConflict(item.relation))
    .sort((a, b) => rank(a.relation) - rank(b.relation) || b.similarity - a.similarity);
}

/** The compared stories that are related but compatible, nearest first. */
export function complementsOf(response: StoryConflictsResponse): StoryConflictItem[] {
  return response.items
    .filter((item) => item.relation === 'COMPLEMENTARIA')
    .sort((a, b) => b.similarity - a.similarity);
}

/** How many compared stories turned out to have no relation. */
export function unrelatedCount(response: StoryConflictsResponse): number {
  return response.items.filter((item) => item.relation === 'SIN_RELACION').length;
}

/** What the section says once reviewed: conflicts to look at, no conflicts found, or nothing to compare with. */
export type ConflictsVerdict = 'conflicts' | 'none' | 'noSimilar';

export function conflictsVerdict(response: StoryConflictsResponse): ConflictsVerdict {
  if (response.compared === 0) return 'noSimilar';
  return conflictsOf(response).length > 0 ? 'conflicts' : 'none';
}

/** The similarity as a whole percentage, clamped to 0..100 (a bad value reads as 0). */
export function similarityPercent(similarity: number | null | undefined): number {
  if (similarity == null || !Number.isFinite(similarity)) return 0;
  return Math.min(100, Math.max(0, Math.round(similarity * 100)));
}

function rank(relation: StoryRelation): number {
  return relation === 'CONTRADICTORIA' ? 0 : 1;
}
