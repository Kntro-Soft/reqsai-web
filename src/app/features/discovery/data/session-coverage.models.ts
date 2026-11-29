/** What of a finished meeting no story covers (GET /projects/{projectId}/sessions/{sessionId}/coverage). */

/** A relevant transcript segment no story covers. */
export interface UncoveredSegment {
  /** Sequence of the segment in the transcript. */
  sequence: number;
  /** Offset (ms) from the start of the recording where it begins. */
  startMs: number;
  endMs: number;
  /** Who said it; null when the transcript has no speaker labels. */
  speaker: string | null;
  text: string;
}

export interface SessionCoverageResponse {
  /** Share of the relevant transcript the stories cover, rounded down; 0 when nothing is relevant. */
  coveragePercent: number;
  /** Segments that carry content (greetings and filler are left out). */
  relevantSegments: number;
  coveredSegments: number;
  uncovered: UncoveredSegment[];
}
