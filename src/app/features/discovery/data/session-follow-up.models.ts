/** The follow-up of a meeting the AI wrote (POST /projects/{id}/sessions/{id}/follow-up, F5). */

/** A decision or an open question, with the fragment of the transcript it rests on when there is a real one. */
export interface FollowUpPoint {
  text: string;
  /** Verbatim fragment of the conversation; null when the model gave none or it is not in the transcript. */
  evidence: string | null;
}

export interface SessionFollowUpResponse {
  summary: string;
  decisions: FollowUpPoint[];
  openQuestions: FollowUpPoint[];
  /** BCP-47 tag of the session: the language the follow-up is written in. */
  language: string;
}
