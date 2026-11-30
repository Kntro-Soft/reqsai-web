import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import {
  AcceptSuggestionRequest,
  AcceptanceCriterionRequest,
  AcceptanceCriterionResponse,
  AnalyzeSessionResponse,
  AssistantExchangeResponse,
  AssistantMessageResponse,
  BatchDeleteStoriesRequest,
  BatchDeleteStoriesResult,
  ChangeStoryStatusRequest,
  CreateDiscoverySessionRequest,
  CreateUserStoryRequest,
  DiscoverySessionResponse,
  PageResponse,
  ProcessTranscriptResponse,
  SessionSpeakerResponse,
  SessionSpeakersResponse,
  StoryListFilters,
  SuggestionMode,
  StoryReviewStatus,
  SuggestionResponse,
  SuggestionStatus,
  TranscriptResponse,
  UpdateSessionSpeakerRequest,
  UpdateUserStoryRequest,
  UserStoryResponse,
} from './discovery.models';
import {
  ApplyStoryImprovementResponse,
  StoryImprovementProposal,
  StoryImprovementResponse,
} from './story-improvement.models';
import { StoryQualityResponse } from './story-quality.models';
import { DownloadedDocument, RequirementsDocumentOptions } from './requirements-document.models';
import { documentFilename, readBlobError } from './requirements-document';
import { SessionCoverageResponse } from './session-coverage.models';
import {
  DownloadedFile,
  filenameFromDisposition,
  readBlobError as readFileBlobError,
} from './file-download';
import { fallbackTestCasesFilename } from './test-cases';
import { ExportTestCasesOptions, StoryTestCasesResponse } from './test-cases.models';
import { StoryEstimateResponse } from './story-estimation.models';
import { StoryConflictsResponse } from './story-conflicts.models';
import { SessionFollowUpResponse } from './session-follow-up.models';
import { StorySourcesResponse } from './story-sources.models';

/**
 * Builds the query params for the project backlog list endpoint from the optional
 * filters. Only set keys are emitted, so an unset filter falls back to the backend
 * default (newest first, unrestricted). Exported as a pure helper for unit tests.
 */
export function buildStoryListParams(filters: StoryListFilters): HttpParams {
  let params = new HttpParams();
  const setNum = (key: string, value: number | undefined): void => {
    if (value !== undefined && value !== null) params = params.set(key, value);
  };
  const setStr = (key: string, value: string | undefined): void => {
    const trimmed = value?.trim();
    if (trimmed) params = params.set(key, trimmed);
  };
  setNum('page', filters.page);
  setNum('size', filters.size);
  setStr('sortBy', filters.sortBy);
  setStr('sortDirection', filters.sortDirection);
  setStr('search', filters.search);
  setStr('status', filters.status);
  setStr('priority', filters.priority);
  setStr('createdAfter', filters.createdAfter);
  setStr('createdBefore', filters.createdBefore);
  return params;
}

/** Default segment page size for the cursor-paginated segments endpoint. */
export const SEGMENT_PAGE_SIZE = 50;

/** HTTP client for discovery sessions. Tenant is resolved by the backend from the JWT. */
@Injectable({ providedIn: 'root' })
export class DiscoveryApiService {
  private readonly http = inject(HttpClient);

  private base(projectId: string): string {
    return `/api/projects/${projectId}/sessions`;
  }

  createSession(
    projectId: string,
    request: CreateDiscoverySessionRequest,
  ): Observable<DiscoverySessionResponse> {
    return this.http.post<DiscoverySessionResponse>(this.base(projectId), request);
  }

  /** Chooses when the assistant analyzes a session: on its own (AUTO) or only on demand (MANUAL). */
  changeSuggestionMode(
    projectId: string,
    sessionId: string,
    mode: SuggestionMode,
  ): Observable<DiscoverySessionResponse> {
    return this.http.patch<DiscoverySessionResponse>(
      `${this.base(projectId)}/${sessionId}/suggestion-mode`,
      { mode },
    );
  }

  /** "Analizar ahora": analyzes the live session's recent conversation right away. */
  analyzeSession(projectId: string, sessionId: string): Observable<AnalyzeSessionResponse> {
    return this.http.post<AnalyzeSessionResponse>(
      `${this.base(projectId)}/${sessionId}/analyze`,
      {},
    );
  }

  getSession(projectId: string, sessionId: string): Observable<DiscoverySessionResponse> {
    return this.http.get<DiscoverySessionResponse>(`${this.base(projectId)}/${sessionId}`);
  }

  /** Paginated session list, newest first (the backend's default sort is createdAt DESC). */
  listSessions(
    projectId: string,
    page = 0,
    size = 20,
  ): Observable<PageResponse<DiscoverySessionResponse>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<DiscoverySessionResponse>>(this.base(projectId), { params });
  }

  /** Records that the participants consented to the recording; required before `start` (US70). */
  confirmRecordingConsent(
    projectId: string,
    sessionId: string,
  ): Observable<DiscoverySessionResponse> {
    return this.http.post<DiscoverySessionResponse>(
      `${this.base(projectId)}/${sessionId}/consent`,
      {},
    );
  }

  transition(
    projectId: string,
    sessionId: string,
    action: 'start' | 'pause' | 'resume' | 'stop',
  ): Observable<DiscoverySessionResponse> {
    return this.http.post<DiscoverySessionResponse>(
      `${this.base(projectId)}/${sessionId}/${action}`,
      {},
    );
  }

  /** Raw transcript text of a session (null while nothing has been transcribed). */
  getTranscript(sessionId: string): Observable<TranscriptResponse> {
    return this.http.get<TranscriptResponse>(`/api/sessions/${sessionId}/transcript`);
  }

  /**
   * A cursor page of a session's final transcript segments, ascending by
   * sequence — replays a historical session as timestamped bubbles. Pass
   * `beforeSequence` to fetch the chunk immediately older than an already-loaded
   * segment (omit for the newest chunk); `limit` caps the page size.
   *
   * Added by a parallel backend branch; callers must fall back to
   * {@link getTranscript} when it 404s. The response shape is still settling
   * (bare array / hasMore flag / PageResponse), so it is typed `unknown` and
   * normalized by `normalizeSegmentPage` in feed.ts.
   */
  listSessionSegments(
    sessionId: string,
    beforeSequence?: number,
    limit = SEGMENT_PAGE_SIZE,
  ): Observable<unknown> {
    let params = new HttpParams().set('limit', limit);
    if (beforeSequence !== undefined) {
      params = params.set('beforeSequence', beforeSequence);
    }
    return this.http.get<unknown>(`/api/sessions/${sessionId}/segments`, { params });
  }

  /** The diarized speakers of a session and where they talked over each other (US40). */
  listSpeakers(projectId: string, sessionId: string): Observable<SessionSpeakersResponse> {
    return this.http.get<SessionSpeakersResponse>(`${this.base(projectId)}/${sessionId}/speakers`);
  }

  /** Names a speaker and sets their side; applies to all their segments, past and future. */
  updateSpeaker(
    projectId: string,
    sessionId: string,
    label: string,
    request: UpdateSessionSpeakerRequest,
  ): Observable<SessionSpeakerResponse> {
    return this.http.put<SessionSpeakerResponse>(
      `${this.base(projectId)}/${sessionId}/speakers/${encodeURIComponent(label)}`,
      request,
    );
  }

  /** Uploads an audio file for transcription (session-scoped endpoint). */
  uploadAudio(sessionId: string, file: File): Observable<DiscoverySessionResponse> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<DiscoverySessionResponse>(`/api/sessions/${sessionId}/upload`, form);
  }

  /** Runs AI extraction on the transcript; returns the session and generated stories. */
  process(sessionId: string): Observable<ProcessTranscriptResponse> {
    return this.http.post<ProcessTranscriptResponse>(`/api/sessions/${sessionId}/process`, {});
  }

  listSessionStories(sessionId: string): Observable<PageResponse<UserStoryResponse>> {
    return this.http.get<PageResponse<UserStoryResponse>>(`/api/sessions/${sessionId}/stories`);
  }

  /**
   * The project's whole backlog (AI-generated across sessions + manual stories),
   * paginated. All filtering/sorting/pagination runs server-side: sort fields
   * createdAt | title | priority | status (direction ASC | DESC), plus optional
   * text search, status/priority filters and a createdAt range. Omitted filters
   * fall back to the backend defaults (newest first, unrestricted).
   */
  listProjectStories(
    projectId: string,
    filters: StoryListFilters = {},
  ): Observable<PageResponse<UserStoryResponse>> {
    return this.http.get<PageResponse<UserStoryResponse>>(`/api/projects/${projectId}/stories`, {
      params: buildStoryListParams(filters),
    });
  }

  /** A single story by id, including its acceptance criteria (GET /stories/{id}). */
  getStory(projectId: string, storyId: string): Observable<UserStoryResponse> {
    return this.http.get<UserStoryResponse>(`/api/projects/${projectId}/stories/${storyId}`);
  }

  /**
   * Where a story comes from in the meetings: the transcript fragments with the moment of the meeting, or
   * why there are none (GET /stories/{id}/sources, US72).
   */
  getStorySources(projectId: string, storyId: string): Observable<StorySourcesResponse> {
    return this.http.get<StorySourcesResponse>(
      `/api/projects/${projectId}/stories/${storyId}/sources`,
    );
  }

  /**
   * The approved stories of the project as a requirements document in Word or PDF
   * (GET /projects/{id}/requirements-document, F1). Answers the file; a project without approved stories answers
   * 422 NO_APPROVED_STORIES, read back from the blob so the usual error messages apply.
   */
  exportRequirementsDocument(
    projectId: string,
    options: RequirementsDocumentOptions,
  ): Observable<DownloadedDocument> {
    return this.http
      .get(`/api/projects/${projectId}/requirements-document`, {
        params: {
          format: options.format,
          template: options.template,
          includeSources: options.includeSources,
          language: options.language,
        },
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => ({
          blob: response.body as Blob,
          filename: documentFilename(response.headers.get('Content-Disposition'), options.format),
        })),
        catchError((err: unknown) => readBlobError(err)),
      );
  }

  /**
   * What of a finished meeting no story covers: the covered share and the relevant segments without a
   * story (GET /sessions/{id}/coverage, F4). A session still being captured answers 422 SESSION_NOT_FINISHED.
   */
  getSessionCoverage(projectId: string, sessionId: string): Observable<SessionCoverageResponse> {
    return this.http.get<SessionCoverageResponse>(
      `/api/projects/${projectId}/sessions/${sessionId}/coverage`,
    );
  }

  /**
   * Asks the AI for a draft story from one uncovered segment (POST /sessions/{id}/coverage/segments/{n}/story).
   * The suggestions come back pending in the session's review tray; an empty list means the backlog already
   * covers it. Consumes the AI allowance (402 AI_QUOTA_EXCEEDED when spent).
   */
  generateStoryFromSegment(
    projectId: string,
    sessionId: string,
    sequence: number,
  ): Observable<SuggestionResponse[]> {
    return this.http.post<SuggestionResponse[]>(
      `/api/projects/${projectId}/sessions/${sessionId}/coverage/segments/${sequence}/story`,
      null,
    );
  }

  /**
   * The test cases derived from the acceptance criteria of a story, one per criterion
   * (GET /stories/{id}/test-cases, F6). A story without criteria answers 422 STORY_WITHOUT_CRITERIA.
   */
  getStoryTestCases(projectId: string, storyId: string): Observable<StoryTestCasesResponse> {
    return this.http.get<StoryTestCasesResponse>(
      `/api/projects/${projectId}/stories/${storyId}/test-cases`,
    );
  }

  /**
   * The test cases of the project's stories as a CSV or Markdown file (GET /projects/{id}/test-cases, F6),
   * of the approved stories or all of them. With no story with criteria it answers 422 STORY_WITHOUT_CRITERIA,
   * read back from the blob so the usual error messages apply.
   */
  exportTestCases(projectId: string, options: ExportTestCasesOptions): Observable<DownloadedFile> {
    const params: Record<string, string> = { format: options.format, language: options.language };
    if (options.scope === 'APPROVED') params['status'] = 'APPROVED';
    return this.http
      .get(`/api/projects/${projectId}/test-cases`, {
        params,
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => ({
          blob: response.body as Blob,
          filename: filenameFromDisposition(
            response.headers.get('Content-Disposition'),
            fallbackTestCasesFilename(options.format),
          ),
        })),
        catchError((err: unknown) => readFileBlobError(err)),
      );
  }

  /**
   * The story points the AI suggests for a story, with the reason and the similar estimated stories it was
   * calibrated against (POST /stories/{id}/estimate, F2). Nothing is stored: the story keeps its points until
   * the analyst applies the value. Consumes the AI allowance (402 AI_QUOTA_EXCEEDED when spent).
   */
  estimateStory(projectId: string, storyId: string): Observable<StoryEstimateResponse> {
    return this.http.post<StoryEstimateResponse>(
      `/api/projects/${projectId}/stories/${storyId}/estimate`,
      null,
    );
  }

  /**
   * Compares a story with the up to 5 stories of the backlog most like it and says whether each duplicates,
   * contradicts or complements it (POST /stories/{id}/conflicts, F3). Nothing is stored and nothing is blocked.
   * Consumes the AI allowance when there is something to compare (402 AI_QUOTA_EXCEEDED when spent).
   */
  detectStoryConflicts(projectId: string, storyId: string): Observable<StoryConflictsResponse> {
    return this.http.post<StoryConflictsResponse>(
      `/api/projects/${projectId}/stories/${storyId}/conflicts`,
      null,
    );
  }

  /**
   * The follow-up of a meeting the AI wrote: a summary, the decisions and the open questions for the client, in
   * the language of the session (POST /sessions/{id}/follow-up, F5). Nothing is stored or sent. A session without
   * a transcript answers 422 SESSION_WITHOUT_CONTENT; consumes the AI allowance (402 AI_QUOTA_EXCEEDED when spent).
   */
  getSessionFollowUp(projectId: string, sessionId: string): Observable<SessionFollowUpResponse> {
    return this.http.post<SessionFollowUpResponse>(
      `/api/projects/${projectId}/sessions/${sessionId}/follow-up`,
      null,
    );
  }

  /**
   * Manually creates a user story in the project backlog (POST
   * /projects/{projectId}/stories), saved as a DRAFT. On a near-duplicate the
   * backend responds 409 with a DUPLICATE_USER_STORY ProblemDetail whose
   * `detail` carries the similarity score.
   */
  createStory(projectId: string, request: CreateUserStoryRequest): Observable<UserStoryResponse> {
    return this.http.post<UserStoryResponse>(`/api/projects/${projectId}/stories`, request);
  }

  /**
   * Edits a story's core fields (PUT /projects/{projectId}/stories/{storyId}).
   * A straight field update — it does not re-run duplicate detection. 404 if the
   * story does not exist in the tenant/project.
   */
  updateStory(
    projectId: string,
    storyId: string,
    request: UpdateUserStoryRequest,
  ): Observable<UserStoryResponse> {
    return this.http.put<UserStoryResponse>(
      `/api/projects/${projectId}/stories/${storyId}`,
      request,
    );
  }

  /**
   * Records the review decision on a story (PATCH /projects/{projectId}/stories/{storyId}/status):
   * approve, reject or send it back to draft. Needs STORY_APPROVE; a merged or exported story
   * answers 422 INVALID_STORY_STATUS.
   */
  changeStoryStatus(
    projectId: string,
    storyId: string,
    status: StoryReviewStatus,
  ): Observable<UserStoryResponse> {
    return this.http.patch<UserStoryResponse>(
      `/api/projects/${projectId}/stories/${storyId}/status`,
      { status } satisfies ChangeStoryStatusRequest,
    );
  }

  /**
   * Permanently deletes a single story (DELETE /projects/{projectId}/stories/{storyId}).
   * Resolves on the 204; 404 if the story does not exist in the tenant/project.
   */
  deleteStory(projectId: string, storyId: string): Observable<void> {
    return this.http.delete<void>(`/api/projects/${projectId}/stories/${storyId}`);
  }

  /**
   * Deletes several stories at once (POST /projects/{projectId}/stories/batch-delete),
   * returning how many were actually removed. Unknown ids are simply not counted.
   */
  batchDeleteStories(projectId: string, storyIds: string[]): Observable<BatchDeleteStoriesResult> {
    return this.http.post<BatchDeleteStoriesResult>(
      `/api/projects/${projectId}/stories/batch-delete`,
      { storyIds } satisfies BatchDeleteStoriesRequest,
    );
  }

  // ---- Story quality (US68) ----

  /**
   * The latest quality assessment of a story (GET .../stories/{storyId}/quality). A story that was never
   * evaluated answers 404 STORY_QUALITY_NOT_EVALUATED.
   */
  getStoryQuality(projectId: string, storyId: string): Observable<StoryQualityResponse> {
    return this.http.get<StoryQualityResponse>(
      `/api/projects/${projectId}/stories/${storyId}/quality`,
    );
  }

  /**
   * Evaluates the story now and stores the result as its latest assessment (POST
   * .../stories/{storyId}/quality). Needs STORY_WRITE; evaluating again replaces the previous result.
   */
  evaluateStoryQuality(projectId: string, storyId: string): Observable<StoryQualityResponse> {
    return this.http.post<StoryQualityResponse>(
      `/api/projects/${projectId}/stories/${storyId}/quality`,
      null,
    );
  }

  /**
   * Asks the AI for an improved version of the story (POST .../stories/{storyId}/quality/improvement). Needs
   * STORY_WRITE. It only proposes: the story does not change until {@link applyStoryImprovement}.
   */
  improveStory(projectId: string, storyId: string): Observable<StoryImprovementResponse> {
    return this.http.post<StoryImprovementResponse>(
      `/api/projects/${projectId}/stories/${storyId}/quality/improvement`,
      null,
    );
  }

  /**
   * Applies the (edited) proposal to the story (POST .../quality/improvement/apply). Answers 422
   * IMPROVEMENT_PENDING_VALUES while a `[[...]]` placeholder is left; returns the saved story and its quality.
   */
  applyStoryImprovement(
    projectId: string,
    storyId: string,
    proposal: StoryImprovementProposal,
  ): Observable<ApplyStoryImprovementResponse> {
    return this.http.post<ApplyStoryImprovementResponse>(
      `/api/projects/${projectId}/stories/${storyId}/quality/improvement/apply`,
      proposal,
    );
  }

  // ---- Acceptance criteria (story detail/edit) ----

  private criteriaBase(projectId: string, storyId: string): string {
    return `/api/projects/${projectId}/stories/${storyId}/criteria`;
  }

  /** Adds a Given/When/Then criterion to a story (POST .../criteria). */
  addCriterion(
    projectId: string,
    storyId: string,
    request: AcceptanceCriterionRequest,
  ): Observable<AcceptanceCriterionResponse> {
    return this.http.post<AcceptanceCriterionResponse>(
      this.criteriaBase(projectId, storyId),
      request,
    );
  }

  /** Replaces all fields of an existing criterion (PUT .../criteria/{criterionId}). */
  updateCriterion(
    projectId: string,
    storyId: string,
    criterionId: string,
    request: AcceptanceCriterionRequest,
  ): Observable<AcceptanceCriterionResponse> {
    return this.http.put<AcceptanceCriterionResponse>(
      `${this.criteriaBase(projectId, storyId)}/${criterionId}`,
      request,
    );
  }

  /** Permanently removes a criterion from a story (DELETE .../criteria/{criterionId}). */
  deleteCriterion(projectId: string, storyId: string, criterionId: string): Observable<void> {
    return this.http.delete<void>(`${this.criteriaBase(projectId, storyId)}/${criterionId}`);
  }

  // ---- AI suggestion review ----

  /** Pending suggestions for a session (accepted/dismissed are not returned). */
  listSuggestions(sessionId: string): Observable<SuggestionResponse[]> {
    return this.http.get<SuggestionResponse[]>(`/api/sessions/${sessionId}/suggestions`);
  }

  /**
   * A session's suggestions filtered by status — e.g. ACCEPTED/DISMISSED to
   * reconstruct past decisions for a loaded (non-live) session. The `status`
   * query param is being added by a parallel backend branch; on an older
   * backend the param is ignored and only PENDING rows come back, so callers
   * must tolerate an unfiltered result.
   */
  listSessionSuggestions(
    sessionId: string,
    status: SuggestionStatus,
  ): Observable<SuggestionResponse[]> {
    const params = new HttpParams().set('status', status);
    return this.http.get<SuggestionResponse[]>(`/api/sessions/${sessionId}/suggestions`, {
      params,
    });
  }

  /**
   * Project-wide pending suggestions. The endpoint is being added by a parallel
   * backend branch — callers must fall back to per-session queries on error.
   */
  listProjectPendingSuggestions(projectId: string): Observable<SuggestionResponse[]> {
    const params = new HttpParams().set('status', 'PENDING');
    return this.http
      .get<PageResponse<SuggestionResponse>>(`/api/projects/${projectId}/suggestions`, { params })
      .pipe(map((page) => page.content));
  }

  acceptSuggestion(
    sessionId: string,
    suggestionId: string,
    request: AcceptSuggestionRequest,
  ): Observable<SuggestionResponse> {
    return this.http.post<SuggestionResponse>(
      `/api/sessions/${sessionId}/suggestions/${suggestionId}/accept`,
      request,
    );
  }

  dismissSuggestion(sessionId: string, suggestionId: string): Observable<SuggestionResponse> {
    return this.http.post<SuggestionResponse>(
      `/api/sessions/${sessionId}/suggestions/${suggestionId}/dismiss`,
      {},
    );
  }

  /**
   * Accepts any suggestion of the project by id — the route for suggestions raised from the
   * assistant chat, which belong to no session.
   */
  acceptProjectSuggestion(
    projectId: string,
    suggestionId: string,
    request: AcceptSuggestionRequest,
  ): Observable<SuggestionResponse> {
    return this.http.post<SuggestionResponse>(
      `/api/projects/${projectId}/suggestions/${suggestionId}/accept`,
      request,
    );
  }

  /** Dismisses any suggestion of the project by id (assistant-chat suggestions have no session). */
  dismissProjectSuggestion(
    projectId: string,
    suggestionId: string,
  ): Observable<SuggestionResponse> {
    return this.http.post<SuggestionResponse>(
      `/api/projects/${projectId}/suggestions/${suggestionId}/dismiss`,
      {},
    );
  }

  /**
   * Asks to verify a pending suggestion in the pure source code of the project's repositories. It
   * answers 202 with the suggestion in `code.verifyState` VERIFYING; the verdict arrives as a
   * `SUGGESTION_CODE_UPDATED` message. 409 when no repository is ready or it was already decided.
   */
  verifySuggestionCode(projectId: string, suggestionId: string): Observable<SuggestionResponse> {
    return this.http.post<SuggestionResponse>(
      `/api/projects/${projectId}/suggestions/${suggestionId}/verify-code`,
      {},
    );
  }

  // ---- Assistant chat ----

  /** The newest messages of the project's assistant chat, oldest first. */
  listAssistantMessages(projectId: string, limit = 50): Observable<AssistantMessageResponse[]> {
    return this.http.get<AssistantMessageResponse[]>(
      `/api/projects/${projectId}/assistant/messages`,
      { params: new HttpParams().set('limit', limit) },
    );
  }

  /**
   * Sends a message to ReqsAI: a question is answered from the project, a requirement comes back as
   * suggestions in the reply.
   */
  sendAssistantMessage(projectId: string, content: string): Observable<AssistantExchangeResponse> {
    return this.http.post<AssistantExchangeResponse>(
      `/api/projects/${projectId}/assistant/messages`,
      { content },
    );
  }
}
