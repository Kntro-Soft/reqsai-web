/** The story points the AI suggests for a story (POST /projects/{id}/stories/{id}/estimate, F2). */

/** How much the suggestion can be trusted. */
export type EstimateConfidence = 'LOW' | 'MEDIUM' | 'HIGH';

/** A similar story that already has points, used as reference. */
export interface SimilarStoryResponse {
  id: string;
  title: string;
  points: number;
  /** Cosine similarity with the estimated story, 0 to 1. */
  similarity: number;
}

export interface StoryEstimateResponse {
  storyId: string;
  /** A value of the scale 1, 2, 3, 5, 8, 13, 21. */
  suggestedPoints: number;
  reason: string;
  confidence: EstimateConfidence;
  /** Up to 3, nearest first; empty when the project has no similar estimated story. */
  similarStories: SimilarStoryResponse[];
  /** True from 13 points: the story is too big to build as one. */
  splitRecommended: boolean;
}
