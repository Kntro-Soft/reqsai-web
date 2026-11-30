/** How the stories most like a story relate to it (POST /projects/{id}/stories/{id}/conflicts, F3). */

/** The relation the AI found between two stories. */
export type StoryRelation = 'DUPLICADA' | 'CONTRADICTORIA' | 'COMPLEMENTARIA' | 'SIN_RELACION';

/** A compared story and how it relates to the one under review. */
export interface StoryConflictItem {
  storyId: string;
  title: string;
  relation: StoryRelation;
  /** One sentence that says why; may be empty for SIN_RELACION. */
  explanation: string;
  /** Cosine similarity with the story under review, 0 to 1. */
  similarity: number;
}

export interface StoryConflictsResponse {
  storyId: string;
  /** How many stories were compared (at most 5); 0 when none is like this one. */
  compared: number;
  items: StoryConflictItem[];
}
