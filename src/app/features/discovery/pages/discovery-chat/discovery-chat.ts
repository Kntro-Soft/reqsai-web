import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { provideIcons } from '@ng-icons/core';
import {
  lucideArrowDown,
  lucideArrowUpRight,
  lucideCircleAlert,
  lucideCircleCheck,
  lucideCircleDashed,
  lucideCircleX,
  lucideClock,
  lucideFileSearch,
  lucideHeadphones,
  lucideInfo,
  lucideLanguages,
  lucideMic,
  lucidePanelRight,
  lucidePause,
  lucideRotateCw,
  lucideScreenShare,
  lucideSendHorizontal,
  lucideSparkles,
  lucideTriangleAlert,
  lucideFileText,
  lucideChartPie,
  lucideUsers,
  lucideX,
} from '@ng-icons/lucide';
import { AuthStore } from '../../../../core/auth/auth.store';
import { PermissionsStore } from '../../../../core/authz/permissions.store';
import { WorkspaceStore } from '../../../workspace/data/workspace.store';
import { ToastService } from '../../../../shared/toast/toast.service';
import { QuotaBanner } from '../../../billing/components/quota-banner/quota-banner';
import { AiQuotaStore } from '../../../billing/data/ai-quota.store';
import { BillingStore } from '../../../billing/data/billing.store';
import { messageForError } from '../../../../core/errors/error-message';
import { AudioRecorderService } from '../../../../core/audio/audio-recorder.service';
import { AudioSource, supportsMeetingAudio } from '../../../../core/audio/audio-source';
import { DiscoveryChatStore, RenderBlock } from '../../data/discovery-chat.store';
import { AssistantChatStore } from '../../data/assistant-chat.store';
import { ProjectCodeStore } from '../../data/project-code.store';
import { ASSISTANT_MESSAGE_MAX, messageToSend } from '../../data/assistant-chat';
import { SessionRecordingService } from '../../data/session-recording.service';
import { DecisionEntry } from '../../data/feed';
import { buildTimeline, sessionStart } from '../../data/timeline';
import { EvidenceSegment, locateEvidence, segmentKey } from '../../data/evidence';
import { SessionSpeakersStore } from '../../data/session-speakers.store';
import {
  SpeakerColor,
  SpeakerView,
  overlapNotice,
  speakerColor,
  speakerName,
} from '../../data/speakers';
import { SpeakersPanel } from '../../components/speakers-panel/speakers-panel';
import { RelativeTime, relativeTime } from '../../data/relative-time';
import {
  AcceptSuggestionRequest,
  StoryStatus,
  ProcessTranscriptResponse,
  SessionTranscriptSegmentMessage,
  SuggestionResponse,
} from '../../data/discovery.models';
import { AiActivity, aiActivityFor } from '../../data/ai-activity';
import { SessionBar } from '../../components/session-bar/session-bar';
import { AudioPurgedNotice } from '../../components/audio-purged-notice/audio-purged-notice';
import { AudioSourcePicker } from '../../components/audio-source-picker/audio-source-picker';
import { ActiveParticipants } from '../../components/active-participants/active-participants';
import { DecisionQueue } from '../../components/decision-queue/decision-queue';
import { CodeReferences } from '../../components/code-references/code-references';
import { SuggestionCard } from '../../components/suggestion-card/suggestion-card';
import { RecordingConsent } from '../../components/recording-consent/recording-consent';
import { UploadRecording } from '../../components/upload-recording/upload-recording';
import { CaptureMenu } from '../../components/capture-menu/capture-menu';
import { ShareLinks } from '../../components/share-links/share-links';
import { SessionFollowUp } from '../../components/session-follow-up/session-follow-up';
import { CoverageRequest, SidePanel } from '../../components/side-panel/side-panel';
import { canFollowUp } from '../../data/session-follow-up';
import { isCoverageAvailable } from '../../data/session-coverage';
import { Select, SelectOption } from '../../../../shared/components/select/select';
import { Modal } from '../../../../shared/components/modal/modal';
import { DISCOVERY_LANGUAGES } from '../../data/discovery-languages';
import { languageStorageKey, resolveInitialLanguage } from '../../data/language-preference';
import {
  audioSourceStorageKey,
  meetingTipsStorageKey,
  resolveAudioSource,
} from '../../data/audio-source-preference';
import { HlmButton, HlmIcon, HlmSpinner } from '../../../../shared/ui';

/**
 * The default discovery view. The center feed is a chronological, read-only
 * stream chunked by session: neutral transcript bubbles, compact human decision
 * rows (accepted = validated by the analyst), AI-generated stories and, at the
 * live edge, a status line saying what the AI is doing (listening, paused,
 * processing, failed). Scrolling to the top lazily loads older sessions. Pending
 * AI suggestions wait in a review tray docked over the top of the feed column —
 * never over the session bar or the side panel. The composer pairs the
 * audio-source picker (in person vs. virtual meeting) with the record button;
 * the side panel exposes the project's stories/info/glossary/constraints.
 */
@Component({
  selector: 'app-discovery-chat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    QuotaBanner,
    ShareLinks,
    NgTemplateOutlet,
    DatePipe,
    TranslocoPipe,
    SessionBar,
    AudioPurgedNotice,
    AudioSourcePicker,
    ActiveParticipants,
    DecisionQueue,
    SuggestionCard,
    CodeReferences,
    UploadRecording,
    RecordingConsent,
    CaptureMenu,
    SessionFollowUp,
    SidePanel,
    SpeakersPanel,
    Select,
    Modal,
    HlmButton,
    HlmIcon,
    HlmSpinner,
  ],
  viewProviders: [
    provideIcons({
      lucideArrowDown,
      lucideArrowUpRight,
      lucideCircleAlert,
      lucideCircleCheck,
      lucideCircleDashed,
      lucideCircleX,
      lucideClock,
      lucideFileSearch,
      lucideHeadphones,
      lucideInfo,
      lucideLanguages,
      lucideMic,
      lucidePanelRight,
      lucidePause,
      lucideRotateCw,
      lucideScreenShare,
      lucideSendHorizontal,
      lucideSparkles,
      lucideTriangleAlert,
      lucideFileText,
      lucideChartPie,
      lucideUsers,
      lucideX,
    }),
  ],
  providers: [AssistantChatStore, ProjectCodeStore],
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  template: `
    <div class="flex min-h-0 flex-1 flex-col gap-3 md:flex-row md:gap-4">
      <!-- Main column -->
      <div class="flex min-h-0 min-w-0 flex-1 flex-col">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="truncate text-lg font-bold tracking-tight">
              {{ 'discovery.title' | transloco }}
            </h1>
            <p class="truncate text-xs text-muted-foreground max-sm:hidden">
              {{ 'discovery.subtitle' | transloco }}
            </p>
          </div>
          <div class="flex shrink-0 items-center gap-1.5">
            <!-- Live presence: who is currently viewing the live session. Renders
                 unconditionally for every role (unlike app-session-bar, which is
                 recorder-only) — this is the one place all members can see it. -->
            @if (store.activeParticipants(); as participants) {
              @if (participants.length > 0) {
                <app-active-participants [participants]="participants" class="mr-1" />
              }
            }
            <!-- Meeting language: editable until a session is live, then locked to
                 the SESSION's language so every viewer sees the actual meeting
                 language rather than their own preference. -->
            @if (liveLanguageLabel(); as lockedLabel) {
              <span
                class="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-secondary/50 px-2.5 text-xs font-medium text-muted-foreground"
                [title]="'discovery.language.locked' | transloco"
                data-testid="discovery-language-locked"
              >
                <hlm-icon name="lucideLanguages" size="14px" />
                <span class="hidden sm:inline">{{ lockedLabel }}</span>
                <span class="sm:hidden">{{ liveLanguageAbbrev() }}</span>
              </span>
            } @else {
              <app-select
                size="sm"
                [searchable]="true"
                [options]="languageOptions()"
                [value]="language()"
                (valueChange)="setLanguage($event)"
                [compactLabel]="languageAbbrevValue()"
                [ariaLabel]="'discovery.language.label' | transloco"
                [searchPlaceholder]="'discovery.language.search' | transloco"
                [emptyText]="'discovery.language.empty' | transloco"
                data-testid="discovery-language"
              />
            }
            <button
              type="button"
              hlmBtn
              variant="outline"
              size="sm"
              class="gap-0 px-2 sm:gap-2 sm:px-3"
              (click)="panelOpen.set(!panelOpen())"
              [attr.aria-label]="'discovery.panel.toggle' | transloco"
              [title]="'discovery.panel.toggle' | transloco"
              data-testid="discovery-panel-toggle"
            >
              <hlm-icon name="lucidePanelRight" size="15px" />
              <span class="hidden sm:inline">{{ 'discovery.panel.toggle' | transloco }}</span>
            </button>
            <!-- Secondary actions behind one button: a past recording's upload, the session
                 history and the speakers of the current session. -->
            <app-capture-menu
              [canUpload]="canRecord() && !store.liveSession()"
              [uploadBlocked]="aiQuota.exhausted()"
              [speakers]="speakersTarget() !== null"
              [canEditSpeakers]="canRecord()"
              [canShare]="canShareSession()"
              (shareRequested)="shareOpen.set(true)"
              (uploadRequested)="uploadOpen.set(true)"
              (speakersRequested)="openCurrentSpeakers()"
            />
          </div>
        </div>

        <!-- Persistent session bar (sticky) — exclusive to users who can record. -->
        @if (canRecord() && recording.isActive()) {
          <div class="sticky top-0 z-20 mb-2">
            <app-session-bar
              (pauseSession)="pause()"
              (resumeSession)="resume()"
              (stopSession)="stop()"
              (toggleMode)="toggleSuggestionMode()"
              (analyzeNow)="analyzeNow()"
            />
          </div>
        } @else if (liveLanguageLabel(); as liveLabel) {
          <!-- Viewers get a subtle indicator instead of the recorder's controls. -->
          <div
            class="mb-2 flex items-center gap-2.5 rounded-xl border border-border bg-card/70 px-3 py-2 text-sm"
            data-testid="live-session-banner"
          >
            <span class="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span
                class="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none"
              ></span>
              <span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary"></span>
            </span>
            {{ 'discovery.live.banner' | transloco: { language: liveLabel } }}
          </div>
        }

        <!-- Pending-from-previous chip -->
        @if (store.pendingPrevious().length > 0) {
          <button
            type="button"
            (click)="openPendingPrevious()"
            class="mb-2 inline-flex w-fit items-center gap-2 self-center rounded-full border border-pending-border bg-pending-soft px-3 py-1.5 text-sm font-medium text-pending transition-colors hover:brightness-95"
            data-testid="pending-previous-chip"
          >
            <hlm-icon name="lucideClock" size="14px" />
            {{ 'discovery.pendingPrevious' | transloco: { count: store.pendingPrevious().length } }}
          </button>
        }

        <!-- Feed column: the transcript stream, with the AI review tray docked over its
             top edge (inside this relative box, so it never covers the session bar,
             the header actions or the side panel). -->
        <div class="relative flex min-h-0 flex-1 flex-col">
          <div
            #feed
            (scroll)="onScroll()"
            (focusin)="onFeedFocus($event)"
            class="scrollbar-thin relative flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl border border-border bg-card/30 p-4"
            data-testid="discovery-feed"
          >
            @switch (store.state()) {
              @case ('loading') {
                <div class="flex flex-1 items-center justify-center">
                  <hlm-spinner class="h-6 w-6" />
                </div>
              }
              @case ('error') {
                <div
                  class="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center"
                >
                  <p class="text-sm text-destructive" role="alert">
                    {{ 'discovery.loadError' | transloco }}
                  </p>
                  <button
                    hlmBtn
                    size="sm"
                    variant="outline"
                    type="button"
                    (click)="retryLoad()"
                    data-testid="feed-retry"
                  >
                    <hlm-icon name="lucideRotateCw" size="14px" />
                    {{ 'discovery.retry' | transloco }}
                  </button>
                </div>
              }
              @default {
                @if (store.loadingOlder()) {
                  <div
                    class="flex items-center justify-center gap-2 py-1 text-xs text-muted-foreground"
                    data-testid="loading-older"
                  >
                    <hlm-spinner class="h-3 w-3" />
                    {{ 'discovery.loadingOlder' | transloco }}
                  </div>
                } @else if (!store.hasOlder() && store.blocks().length > 0 && projectCreatedAt()) {
                  <div class="flex items-center gap-3 py-1" data-testid="feed-start-marker">
                    <span class="h-px flex-1 bg-border"></span>
                    <span class="text-xs font-medium text-muted-foreground">
                      {{
                        'discovery.startMarker'
                          | transloco: { date: projectCreatedAt() | date: 'mediumDate' }
                      }}
                    </span>
                    <span class="h-px flex-1 bg-border"></span>
                  </div>
                }

                @if (store.blocks().length === 0 && !chat.hasMessages()) {
                  <div class="flex flex-1 flex-col items-center justify-center gap-3 text-center">
                    <span
                      class="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary"
                    >
                      <hlm-icon name="lucideMic" size="22px" />
                    </span>
                    <div>
                      <p class="font-medium">{{ 'discovery.emptyTitle' | transloco }}</p>
                      <p class="text-sm text-muted-foreground">
                        {{ 'discovery.emptyBody' | transloco }}
                      </p>
                    </div>
                  </div>
                }

                @for (entry of timeline(); track entry.key) {
                  @if (entry.kind === 'session') {
                    @let block = entry.block;
                    <div [attr.data-session-id]="block.session.id" class="flex flex-col gap-3">
                      <!-- Session header: sticks to the top of the feed while this session is on
                       screen, so its speakers (and the way to edit them) stay one tap away however
                       long the conversation grows. Chips shrink to their color dots on a phone. -->
                      <div
                        class="sticky top-0 z-10 -mx-4 -mt-1 flex items-center gap-2 border-b border-border/60 bg-card/95 px-4 py-1.5 backdrop-blur"
                        data-testid="session-header"
                      >
                        @let sessionAt = block.session.startedAt ?? block.session.createdAt;
                        <span
                          class="min-w-0 truncate text-xs font-medium text-muted-foreground"
                          [title]="sessionAt | date: 'd MMM y, HH:mm'"
                        >
                          {{ 'discovery.sessionSeparator' | transloco }}
                          @let sessionTime = timeLabel(sessionAt);
                          @if (sessionTime.kind === 'relative') {
                            {{ sessionTime.key | transloco: sessionTime.params }}
                          } @else {
                            {{ sessionAt | date: 'MMM d · HH:mm' }}
                          }
                          @if (
                            block.session.storiesGenerated !== null &&
                            block.session.storiesGenerated !== undefined
                          ) {
                            <span class="max-sm:hidden">
                              ·
                              {{
                                'discovery.sessionStories'
                                  | transloco: { count: block.session.storiesGenerated }
                              }}
                            </span>
                          }
                        </span>
                        <!-- The recording went past the retention period and was deleted (US69). -->
                        <app-audio-purged-notice [session]="block.session" />
                        @if (followUpAvailable(block.session.status)) {
                          <!-- A summary and the open questions to send the client (F5). -->
                          <button
                            type="button"
                            class="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-sm:w-8 max-sm:px-0"
                            (click)="openFollowUp(block.session.id, block.session.title)"
                            [attr.aria-label]="'followUp.openAria' | transloco"
                            [title]="'followUp.openAria' | transloco"
                            data-testid="follow-up-open"
                          >
                            <hlm-icon name="lucideFileText" size="14px" />
                            <span class="max-sm:hidden">{{ 'followUp.open' | transloco }}</span>
                          </button>
                        }
                        @if (block.speakerList.length > 0) {
                          <!-- Who spoke (US40): one chip per diarized voice with its color, name and
                           side; the analyst names them and marks client or team from here. -->
                          <div
                            class="ml-auto flex shrink-0 items-center gap-1.5"
                            data-testid="session-speakers"
                          >
                            @for (speaker of block.speakerList.slice(0, 3); track speaker.label) {
                              <span
                                class="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-2 py-0.5 text-xs max-sm:border-0 max-sm:bg-transparent max-sm:p-0"
                                data-testid="speaker-chip"
                                [attr.data-speaker-label]="speaker.label"
                              >
                                <span
                                  class="h-2 w-2 rounded-full"
                                  [class]="colorOf(speaker).dot"
                                  aria-hidden="true"
                                ></span>
                                <span class="font-medium max-sm:sr-only">{{
                                  nameOf(speaker)
                                }}</span>
                                @if (speaker.role) {
                                  <span class="text-muted-foreground max-sm:sr-only"
                                    >·
                                    {{
                                      'discovery.speakers.side.' + speaker.role | transloco
                                    }}</span
                                  >
                                }
                              </span>
                            }
                            @if (block.speakerList.length > 3) {
                              <span class="text-xs text-muted-foreground">
                                +{{ block.speakerList.length - 3 }}
                              </span>
                            }
                            <button
                              type="button"
                              class="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-sm:w-8 max-sm:px-0"
                              (click)="speakersSessionId.set(block.session.id)"
                              [attr.aria-label]="
                                (canRecord()
                                  ? 'discovery.speakers.edit'
                                  : 'discovery.speakers.view'
                                ) | transloco
                              "
                              [title]="
                                (canRecord()
                                  ? 'discovery.speakers.edit'
                                  : 'discovery.speakers.view'
                                ) | transloco
                              "
                              data-testid="speakers-edit"
                            >
                              <hlm-icon name="lucideUsers" size="14px" />
                              <span class="max-sm:hidden">{{
                                'discovery.speakers.open' | transloco
                              }}</span>
                            </button>
                          </div>
                        }
                        @if (coverageAvailable(block.session.status)) {
                          <!-- What of the meeting no story covers (F4). -->
                          <button
                            type="button"
                            class="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-sm:w-8 max-sm:px-0"
                            [class.ml-auto]="block.speakerList.length === 0"
                            (click)="openCoverage(block.session.id)"
                            [attr.aria-label]="'coverage.openAria' | transloco"
                            [title]="'coverage.openAria' | transloco"
                            data-testid="coverage-open"
                          >
                            <hlm-icon name="lucideChartPie" size="14px" />
                            <span class="max-sm:hidden">{{ 'coverage.open' | transloco }}</span>
                          </button>
                        }
                      </div>

                      @if (!block.loaded) {
                        <div class="flex justify-center py-2"><hlm-spinner class="h-4 w-4" /></div>
                      }

                      @if (overlapNoticeOf(block); as notice) {
                        <p
                          class="mx-auto flex w-fit max-w-[85%] items-start gap-2 rounded-lg border border-pending-border bg-pending-soft px-3 py-1.5 text-xs text-pending"
                          role="status"
                          data-testid="speakers-overlap-warning"
                        >
                          <hlm-icon
                            name="lucideTriangleAlert"
                            size="14px"
                            class="mt-px shrink-0"
                            aria-hidden="true"
                          />
                          {{ notice.key | transloco: notice.params }}
                        </p>
                      }

                      @for (item of block.items; track item.id) {
                        @switch (item.kind) {
                          @case ('paragraph') {
                            <div
                              class="max-w-[85%] rounded-2xl rounded-tl-md bg-secondary px-3.5 py-2"
                            >
                              <p class="text-sm leading-relaxed">{{ item.text }}</p>
                            </div>
                          }
                          @case ('segment') {
                            <!-- Transcript: neutral bubbles (speaker 1 filled, speaker 2 outlined),
                             so the conversation recedes behind AI and human decisions. -->
                            @let speaker = speakerFor(block, item.segment);
                            @let segKey = segmentKeyOf(block.session.id, item.segment.sequence);
                            <div
                              class="flex max-w-[85%] flex-col"
                              [class.self-end]="speaker?.side === 'right'"
                              [class.items-end]="speaker?.side === 'right'"
                              data-testid="segment-bubble"
                              [attr.data-side]="speaker?.side ?? 'left'"
                              [attr.data-segment]="segKey"
                            >
                              <span
                                class="mb-1 flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground"
                              >
                                @if (speaker) {
                                  <span
                                    class="h-2 w-2 shrink-0 rounded-full"
                                    [class]="colorOf(speaker).dot"
                                    aria-hidden="true"
                                  ></span>
                                  <span
                                    class="font-medium"
                                    [class]="colorOf(speaker).text"
                                    data-testid="segment-speaker"
                                    [attr.data-speaker-label]="speaker.label"
                                    >{{ nameOf(speaker) }}</span
                                  >
                                  @if (speaker.role) {
                                    <span
                                      class="rounded px-1 text-[10px] font-medium"
                                      [class]="roleClass(speaker)"
                                      data-testid="segment-speaker-side"
                                      >{{
                                        'discovery.speakers.side.' + speaker.role | transloco
                                      }}</span
                                    >
                                  }
                                  <span aria-hidden="true">·</span>
                                }
                                <time
                                  class="tabular-nums"
                                  [attr.datetime]="item.segment.occurredAt"
                                  [title]="item.segment.occurredAt | date: 'd MMM y, HH:mm'"
                                  >{{ item.segment.occurredAt | date: 'HH:mm' }}</time
                                >
                              </span>
                              <div
                                class="rounded-2xl px-3.5 py-2 text-foreground"
                                [class]="segmentBubbleClass(speaker)"
                                [class.opacity-60]="!item.segment.isFinal"
                                [class.segment-flash]="flashSegment() === segKey"
                              >
                                <p class="text-sm leading-relaxed">{{ item.segment.text }}</p>
                              </div>
                            </div>
                          }
                          @case ('decision') {
                            <!-- A human decision on an AI suggestion: a compact event row. Accepted
                             reads "validated by the analyst" (emerald), dismissed stays neutral. -->
                            @let accepted = item.decision.outcome === 'ACCEPTED';
                            <div
                              class="flex w-full max-w-[85%] items-start gap-2.5 self-center rounded-xl px-3 py-2 text-sm"
                              [class]="decisionClass(item.decision.outcome)"
                              data-testid="decision-entry"
                              [attr.data-outcome]="item.decision.outcome"
                            >
                              <hlm-icon
                                [name]="accepted ? 'lucideCircleCheck' : 'lucideCircleX'"
                                size="16px"
                                class="mt-0.5 shrink-0"
                                [class.text-verified]="accepted"
                                aria-hidden="true"
                              />
                              <div class="min-w-0 flex-1">
                                <p class="flex flex-wrap items-center gap-x-1.5 text-xs">
                                  <span class="font-semibold" [class.text-verified]="accepted">{{
                                    decisionLabel(item.decision) | transloco
                                  }}</span>
                                  <span class="text-muted-foreground" data-testid="decision-type"
                                    >·
                                    {{
                                      'discovery.suggestion.type.' + item.decision.type | transloco
                                    }}</span
                                  >
                                  @let decisionTime = timeLabel(item.decision.occurredAt);
                                  <time
                                    class="text-muted-foreground"
                                    [attr.datetime]="item.decision.occurredAt"
                                    [title]="item.decision.occurredAt | date: 'd MMM y, HH:mm'"
                                  >
                                    ·
                                    @if (decisionTime.kind === 'relative') {
                                      {{ decisionTime.key | transloco: decisionTime.params }}
                                    } @else {
                                      {{ item.decision.occurredAt | date: 'd MMM' }}
                                    }
                                  </time>
                                </p>
                                @if (item.decision.label) {
                                  <p
                                    class="mt-0.5 leading-snug"
                                    [class.text-foreground]="accepted"
                                    [class.line-through]="!accepted"
                                    data-testid="decision-label"
                                  >
                                    {{ item.decision.label }}
                                  </p>
                                }
                              </div>
                              @if (item.decision.storyId) {
                                <button
                                  type="button"
                                  (click)="focusStory(item.decision.storyId)"
                                  class="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10 hover:underline"
                                  [attr.aria-label]="'discovery.goToStory' | transloco"
                                  [title]="'discovery.goToStory' | transloco"
                                  data-testid="decision-go-to-story"
                                >
                                  <hlm-icon name="lucideArrowUpRight" size="12px" />
                                  <span class="hidden sm:inline">{{
                                    'discovery.goToStory' | transloco
                                  }}</span>
                                </button>
                              }
                            </div>
                          }
                          @case ('chat') {
                            <ng-container
                              [ngTemplateOutlet]="chatMessage"
                              [ngTemplateOutletContext]="{ $implicit: item.message }"
                            />
                          }
                          @case ('chat-pending') {
                            <ng-container
                              [ngTemplateOutlet]="chatPending"
                              [ngTemplateOutletContext]="{ $implicit: item.text }"
                            />
                          }
                          @case ('story') {
                            <!-- A story the AI generated when the session was processed: violet
                             provenance plus an explicit "awaiting review" state. -->
                            <div
                              class="rounded-2xl border border-ai-border bg-card p-3.5"
                              data-testid="feed-story"
                            >
                              <div class="mb-1.5 flex flex-wrap items-center gap-1.5">
                                <span
                                  class="inline-flex items-center gap-1 rounded-full bg-ai-soft px-2 py-0.5 text-xs font-medium text-ai"
                                >
                                  <hlm-icon name="lucideSparkles" size="12px" aria-hidden="true" />
                                  {{ 'discovery.generatedStory' | transloco }}
                                </span>
                                <span
                                  class="inline-flex items-center gap-1 rounded-full bg-pending-soft px-2 py-0.5 text-xs font-medium text-pending"
                                >
                                  <hlm-icon
                                    name="lucideCircleDashed"
                                    size="12px"
                                    aria-hidden="true"
                                  />
                                  {{ 'discovery.pendingReview' | transloco }}
                                </span>
                              </div>
                              <p class="text-sm font-semibold">{{ item.story.title }}</p>
                              <p class="mt-1 text-sm leading-relaxed text-muted-foreground">
                                {{ 'discovery.story.as' | transloco }}
                                <span class="text-foreground">{{ item.story.role }}</span
                                >{{ 'discovery.story.want' | transloco }}
                                <span class="text-foreground">{{ item.story.action }}</span
                                >{{ 'discovery.story.soThat' | transloco }}
                                <span class="text-foreground">{{ item.story.benefit }}</span
                                >.
                              </p>
                              <div class="mt-2 flex items-center gap-2">
                                @if (item.story.createdAt; as storyAt) {
                                  @let storyTime = timeLabel(storyAt);
                                  <time
                                    class="text-xs text-muted-foreground"
                                    [attr.datetime]="storyAt"
                                    [title]="storyAt | date: 'd MMM y, HH:mm'"
                                  >
                                    @if (storyTime.kind === 'relative') {
                                      {{ storyTime.key | transloco: storyTime.params }}
                                    } @else {
                                      {{ storyAt | date: 'd MMM' }}
                                    }
                                  </time>
                                }
                                <button
                                  type="button"
                                  (click)="focusStory(item.story.id)"
                                  class="ml-auto inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                  [attr.aria-label]="'discovery.goToStory' | transloco"
                                  [title]="'discovery.goToStory' | transloco"
                                  data-testid="story-go-to-story"
                                >
                                  <hlm-icon name="lucideArrowUpRight" size="12px" />
                                  {{ 'discovery.goToStory' | transloco }}
                                </button>
                              </div>
                            </div>
                          }
                        }
                      }

                      <!-- What the AI is doing for this session right now: listening while
                       recording, waiting while paused, generating stories after Stop, or
                       why processing failed. A chat-style status line at the live edge. -->
                      @if (activityFor(block); as activity) {
                        <div
                          class="flex max-w-[85%] items-start gap-2.5 self-start rounded-2xl px-3.5 py-2.5 text-sm"
                          [class]="activityClass(activity.state)"
                          role="status"
                          data-testid="ai-activity"
                          [attr.data-state]="activity.state"
                        >
                          @switch (activity.state) {
                            @case ('listening') {
                              <span
                                class="ai-dots mt-1.5 flex shrink-0 items-center gap-1"
                                aria-hidden="true"
                              >
                                <span></span><span></span><span></span>
                              </span>
                            }
                            @case ('paused') {
                              <hlm-icon name="lucidePause" size="15px" class="mt-0.5 shrink-0" />
                            }
                            @case ('manual') {
                              <hlm-icon name="lucideSparkles" size="15px" class="mt-0.5 shrink-0" />
                            }
                            @case ('processing') {
                              <hlm-spinner class="mt-0.5 h-4 w-4 shrink-0" />
                            }
                            @case ('failed') {
                              <hlm-icon
                                name="lucideCircleAlert"
                                size="15px"
                                class="mt-0.5 shrink-0"
                              />
                            }
                          }
                          <div class="min-w-0">
                            <p class="font-medium text-foreground">
                              {{ 'discovery.ai.' + activity.state | transloco }}
                            </p>
                            @if (activity.detail; as detail) {
                              <p class="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                {{ detail }}
                              </p>
                            } @else if (activity.state === 'listening' && activity.last) {
                              <p class="mt-0.5 text-xs text-muted-foreground">
                                {{
                                  'discovery.ai.lastSuggestion'
                                    | transloco
                                      : {
                                          time:
                                            (activity.last.key | transloco: activity.last.params),
                                        }
                                }}
                              </p>
                            } @else {
                              <p class="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                {{ 'discovery.ai.' + activity.state + 'Hint' | transloco }}
                              </p>
                            }
                          </div>
                        </div>
                      }
                    </div>
                  } @else {
                    <!-- Chat with ReqsAI between sessions (before, after or in the gaps): what the
                       analyst typed and ReqsAI's replies, in the order they happened. A reply that
                       raised suggestions shows them as review cards; a decided one collapses to a
                       decision row. Chat sent during a session sits inside that session instead. -->
                    <div class="flex flex-col gap-3" data-testid="assistant-chat">
                      <div class="pointer-events-none sticky top-0 z-10 flex justify-center py-1.5">
                        <span
                          class="pointer-events-auto rounded-full border border-ai-border bg-card/90 px-2.5 py-0.5 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur"
                          >{{ 'discovery.chat.separator' | transloco }}</span
                        >
                      </div>
                      @for (message of entry.messages; track message.id) {
                        <ng-container
                          [ngTemplateOutlet]="chatMessage"
                          [ngTemplateOutletContext]="{ $implicit: message }"
                        />
                      }
                      @if (entry.pending; as pending) {
                        <ng-container
                          [ngTemplateOutlet]="chatPending"
                          [ngTemplateOutletContext]="{ $implicit: pending }"
                        />
                      }
                    </div>
                  }
                }
              }
            }
            @if (!atBottom()) {
              <button
                type="button"
                (click)="jumpToBottom()"
                class="sticky bottom-2 z-10 inline-flex items-center gap-1.5 self-center rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium shadow-lg transition-colors hover:bg-accent"
                data-testid="scroll-bottom"
              >
                <hlm-icon name="lucideArrowDown" size="14px" />
                {{ 'discovery.scrollToBottom' | transloco }}
              </button>
            }
          </div>

          <app-decision-queue
            [(collapsed)]="queueCollapsed"
            [canDecide]="canDecide()"
            [canApprove]="canApprove()"
            [canVerify]="code.canVerify()"
            (decideAccept)="accept($event.suggestion, $event.body)"
            (decideDismiss)="dismiss($event)"
            (verifyCode)="verifyQueued($event)"
            (openTarget)="focusStory($event)"
            (showEvidence)="revealSegment($event)"
          />
        </div>

        @if (aiQuota.nearOrOver()) {
          <app-quota-banner
            class="mt-3 block"
            [compact]="true"
            [level]="aiQuota.level()"
            [used]="aiQuota.used()"
            [limit]="aiQuota.limit()"
            [paused]="aiQuota.isPaused(store.liveSession()?.id)"
            [canUpgrade]="permissions.isOrgOwner()"
          />
        }

        <!-- Composer: the source of the next recording and the record action. -->
        <div class="mt-3 flex items-center gap-2">
          <!-- Text to ReqsAI, live session or not: a question about the project is answered,
               a requirement comes back as suggestions to review. -->
          <form class="relative min-w-0 flex-1" (submit)="sendChat($event)">
            <input
              type="text"
              [value]="chatDraft()"
              (input)="chatDraft.set($any($event.target).value)"
              [disabled]="!canChat() || chat.sending()"
              [attr.maxlength]="chatMax"
              [placeholder]="
                (canChat() ? 'discovery.chat.placeholder' : 'discovery.chat.noPermission')
                  | transloco
              "
              [attr.aria-label]="'discovery.chat.inputAria' | transloco"
              class="h-11 w-full rounded-full border border-input bg-background pr-12 pl-4 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
              data-testid="composer-input"
            />
            <button
              type="submit"
              [disabled]="!canSendChat()"
              [attr.aria-label]="'discovery.chat.send' | transloco"
              [title]="'discovery.chat.send' | transloco"
              class="absolute top-1.5 right-1.5 grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-30"
              data-testid="composer-send"
            >
              @if (chat.sending()) {
                <hlm-spinner class="h-4 w-4" />
              } @else {
                <hlm-icon name="lucideSendHorizontal" size="15px" />
              }
            </button>
          </form>
          @if (canRecord()) {
            <!-- Locked once a session is live: the recorder owns the source then. -->
            <app-audio-source-picker
              [value]="audioSource()"
              (valueChange)="setAudioSource($event)"
              [(open)]="sourceMenuOpen"
              [asking]="askingSource()"
              (picked)="onSourcePicked($event)"
              [meetingSupported]="meetingSupported"
              [disabled]="startLocked()"
              (unavailablePicked)="meetingUnavailableHint.set(true)"
            />
            <button
              type="button"
              hlmBtn
              [disabled]="startLocked()"
              (click)="record()"
              [attr.aria-label]="'discovery.composer.record' | transloco"
              [title]="'discovery.composer.record' | transloco"
              class="h-11 w-11 shrink-0 gap-2 rounded-full p-0 sm:w-auto sm:px-5"
              data-testid="composer-record"
            >
              @if (recording.busy() || preparingCapture()) {
                <hlm-spinner class="h-4 w-4" />
              } @else {
                <span class="h-3 w-3 rounded-full bg-primary-foreground" aria-hidden="true"></span>
              }
              <span class="hidden sm:inline">{{
                'discovery.composer.recordShort' | transloco
              }}</span>
            </button>
          }
        </div>
        @if (recorder.error(); as errKey) {
          <div
            class="mt-2 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs leading-relaxed text-foreground"
            role="alert"
            data-testid="recorder-error"
          >
            <hlm-icon
              name="lucideCircleAlert"
              size="14px"
              class="mt-px shrink-0 text-destructive"
            />
            <span>{{ errKey | transloco }}</span>
          </div>
        } @else if (recorder.notice(); as noticeKey) {
          <div
            class="mt-2 flex items-start gap-2 rounded-xl border border-pending-border bg-pending-soft px-3 py-2.5 text-xs leading-relaxed text-foreground"
            role="status"
            data-testid="recorder-notice"
          >
            <hlm-icon name="lucideTriangleAlert" size="14px" class="mt-px shrink-0 text-pending" />
            <span class="flex-1">{{ noticeKey | transloco }}</span>
            @if (canRecord() && noticeKey === 'discovery.rec.noMeetingAudio') {
              <button
                type="button"
                (click)="retryMeetingShare()"
                class="shrink-0 rounded-md px-1.5 py-0.5 font-medium text-foreground underline underline-offset-2 hover:bg-pending-soft"
                data-testid="recorder-notice-retry"
              >
                {{ 'discovery.bar.reshare' | transloco }}
              </button>
            }
          </div>
        } @else if (sourceHint(); as hint) {
          @if (hint === 'unsupported') {
            <p
              class="mt-2 flex items-start gap-2 px-1 text-xs leading-relaxed text-muted-foreground"
              data-testid="audio-source-hint"
            >
              <hlm-icon name="lucideInfo" size="14px" class="mt-px shrink-0" />
              <span>{{ 'discovery.source.unsupported' | transloco }}</span>
            </p>
          } @else {
            <!-- Virtual meeting: the two things to get right, before the browser's share
                 dialog covers the page. Calm and neutral — guidance, not a warning. Once read
                 it can be hidden for good (remembered per user). -->
            <div
              class="relative mt-2 rounded-xl border border-border bg-card/70 py-2.5 pl-3 pr-9 text-xs leading-relaxed text-muted-foreground"
              data-testid="audio-source-hint"
            >
              <ul class="flex flex-col gap-1.5">
                <li class="flex items-start gap-2">
                  <hlm-icon
                    name="lucideScreenShare"
                    size="14px"
                    class="mt-px shrink-0 text-foreground"
                  />
                  <span>{{ 'discovery.source.hintShare' | transloco }}</span>
                </li>
                <li class="flex items-start gap-2">
                  <hlm-icon
                    name="lucideHeadphones"
                    size="14px"
                    class="mt-px shrink-0 text-foreground"
                  />
                  <span>{{ 'discovery.source.hintHeadphones' | transloco }}</span>
                </li>
              </ul>
              <button
                type="button"
                (click)="hideMeetingTips()"
                class="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                [attr.aria-label]="'discovery.source.hintDismiss' | transloco"
                [title]="'discovery.source.hintDismiss' | transloco"
                data-testid="audio-source-hint-dismiss"
              >
                <hlm-icon name="lucideX" size="14px" />
              </button>
            </div>
          }
        }
      </div>

      <!-- Side panel: full-screen modal on mobile, fixed-width column on desktop.
           The header "Panel" button toggles it on every breakpoint. -->
      @if (panelOpen()) {
        <aside class="fixed inset-0 z-40 md:static md:z-auto md:min-h-0 md:w-[340px] md:shrink-0">
          <app-side-panel
            [projectId]="projectId()"
            [(open)]="panelOpen"
            [(focusStoryId)]="focusStoryId"
            [(coverageRequest)]="coverageRequest"
            [canGenerate]="canRecord()"
          />
        </aside>
      }
    </div>

    <!-- One assistant-chat message, shared by chat runs between sessions and by the
         messages woven into a session. -->
    <ng-template #chatMessage let-message>
      @if (message.role === 'ANALYST') {
        <div class="flex max-w-[85%] flex-col items-end self-end" data-testid="chat-question">
          <span class="mb-1 px-1 text-[11px] text-muted-foreground">
            {{ 'discovery.chat.you' | transloco }} ·
            <time [attr.datetime]="message.createdAt">{{ message.createdAt | date: 'HH:mm' }}</time>
          </span>
          <div class="rounded-2xl rounded-tr-md bg-primary px-3.5 py-2 text-primary-foreground">
            <p class="text-sm leading-relaxed whitespace-pre-line">
              {{ message.content }}
            </p>
          </div>
        </div>
      } @else {
        <div class="flex w-full max-w-[85%] flex-col gap-2" data-testid="chat-answer">
          <span class="flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
            <hlm-icon name="lucideSparkles" size="12px" class="text-ai" />
            <span class="font-medium">ReqsAI</span> ·
            <time [attr.datetime]="message.createdAt">{{ message.createdAt | date: 'HH:mm' }}</time>
          </span>
          <div class="rounded-2xl rounded-tl-md border border-ai-border bg-ai-soft px-3.5 py-2">
            <p class="text-sm leading-relaxed whitespace-pre-line" data-testid="chat-answer-text">
              {{ message.content }}
            </p>
            <!-- The reply came from the pure source code: where, with a link to GitHub. -->
            @if (message.codeSearched) {
              <div
                class="mt-2 flex flex-col gap-1.5 border-t border-ai-border/60 pt-2"
                data-testid="chat-code-search"
              >
                <p class="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <hlm-icon name="lucideFileSearch" size="12px" aria-hidden="true" />
                  {{ 'discovery.chat.codeSearched' | transloco }}
                </p>
                @if (message.codeReferences?.length) {
                  <app-code-references
                    [references]="message.codeReferences"
                    labelKey="discovery.chat.codeReferences"
                    chipTestId="chat-code-ref"
                  />
                }
              </div>
            }
          </div>
          @for (suggestion of message.suggestions; track suggestion.id) {
            @if (suggestion.status === 'PENDING') {
              <app-suggestion-card
                data-testid="chat-suggestion"
                [suggestion]="suggestion"
                [targetStory]="chatTarget(suggestion)"
                [canDecide]="canDecide()"
                [canApprove]="canApprove()"
                [canVerify]="code.canVerify()"
                [busy]="store.deciding().includes(suggestion.id)"
                [evidenceSegment]="store.evidenceSegment(suggestion)"
                (accept)="acceptFromChat(suggestion, $event)"
                (dismiss)="dismissFromChat(suggestion)"
                (verify)="verifyFromChat(suggestion)"
                (openTarget)="focusStory($event)"
                (showEvidence)="revealSegment($event)"
              />
            } @else {
              @let chatAccepted = suggestion.status === 'ACCEPTED';
              <div
                class="flex items-start gap-2.5 rounded-xl px-3 py-2 text-sm"
                [class]="decisionClass(chatAccepted ? 'ACCEPTED' : 'DISMISSED')"
                data-testid="chat-decision"
                [attr.data-outcome]="suggestion.status"
              >
                <hlm-icon
                  [name]="chatAccepted ? 'lucideCircleCheck' : 'lucideCircleX'"
                  size="16px"
                  class="mt-0.5 shrink-0"
                  [class.text-verified]="chatAccepted"
                  aria-hidden="true"
                />
                <p class="min-w-0 flex-1 leading-snug">
                  <span class="text-xs font-semibold" [class.text-verified]="chatAccepted">{{
                    (chatAccepted ? chatAcceptedKey(suggestion) : 'discovery.chat.dismissed')
                      | transloco
                  }}</span>
                  <span class="block" [class.line-through]="!chatAccepted">{{
                    suggestion.draftTitle ?? suggestion.question
                  }}</span>
                </p>
                @if (suggestion.resolvedStoryId; as storyId) {
                  <button
                    type="button"
                    (click)="focusStory(storyId)"
                    class="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10 hover:underline"
                    data-testid="chat-go-to-story"
                  >
                    <hlm-icon name="lucideArrowUpRight" size="12px" />
                    <span class="hidden sm:inline">{{ 'discovery.goToStory' | transloco }}</span>
                  </button>
                }
              </div>
            }
          }
        </div>
      }
    </ng-template>

    <!-- The question being answered and the "thinking" line: always the newest thing. -->
    <ng-template #chatPending let-pending>
      <div class="flex max-w-[85%] flex-col items-end self-end opacity-80">
        <div class="rounded-2xl rounded-tr-md bg-primary px-3.5 py-2 text-primary-foreground">
          <p class="text-sm leading-relaxed whitespace-pre-line">{{ pending }}</p>
        </div>
      </div>
      <div
        class="flex max-w-[85%] items-center gap-2.5 self-start rounded-2xl border border-ai-border bg-ai-soft px-3.5 py-2.5 text-sm"
        role="status"
        data-testid="chat-thinking"
      >
        <span class="ai-dots flex shrink-0 items-center gap-1" aria-hidden="true">
          <span></span><span></span><span></span>
        </span>
        {{ 'discovery.chat.thinking' | transloco }}
      </div>
    </ng-template>

    <!-- Screen readers hear the review queue grow (the tray itself is visual). -->
    <p class="sr-only" aria-live="polite" data-testid="queue-announcer">
      @if (store.queue().length > 0) {
        {{ 'discovery.queue.announce' | transloco: { count: store.queue().length } }}
      }
    </p>

    <style>
      .ai-dots span {
        width: 0.375rem;
        height: 0.375rem;
        border-radius: 9999px;
        background: currentColor;
        opacity: 0.85;
      }
      @media (prefers-reduced-motion: no-preference) {
        .ai-dots span {
          animation: ai-dot 1.4s ease-in-out infinite;
        }
        .ai-dots span:nth-child(2) {
          animation-delay: 0.18s;
        }
        .ai-dots span:nth-child(3) {
          animation-delay: 0.36s;
        }
      }
      /* The transcript bubble a suggestion's evidence quotes, revealed from its card. */
      .segment-flash {
        outline: 2px solid var(--ai-border);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .segment-flash {
          animation: segment-flash 1.8s cubic-bezier(0.16, 1, 0.3, 1);
        }
      }
      @keyframes segment-flash {
        0%,
        35% {
          background-color: var(--ai-soft);
          outline-color: var(--ai);
        }
        100% {
          outline-color: var(--ai-border);
        }
      }
      @keyframes ai-dot {
        0%,
        70%,
        100% {
          opacity: 0.35;
          transform: translateY(0);
        }
        35% {
          opacity: 1;
          transform: translateY(-2px);
        }
      }
    </style>

    <!-- Leave-while-recording confirmation (in-app navigation guard) -->
    <app-modal [(open)]="leaveOpen">
      <span modalTitle>{{ 'discovery.leaveGuard.title' | transloco }}</span>
      <p>{{ 'discovery.leaveGuard.body' | transloco }}</p>
      <button
        modalFooter
        hlmBtn
        size="sm"
        variant="ghost"
        type="button"
        (click)="resolveLeave(false)"
        data-testid="leave-cancel"
      >
        {{ 'discovery.leaveGuard.stay' | transloco }}
      </button>
      <button
        modalFooter
        hlmBtn
        size="sm"
        variant="destructive"
        type="button"
        (click)="resolveLeave(true)"
        data-testid="leave-confirm"
      >
        {{ 'discovery.leaveGuard.leave' | transloco }}
      </button>
    </app-modal>

    @if (shareTarget(); as target) {
      <app-share-links
        [projectId]="projectId()"
        [sessionId]="target"
        [canDecide]="canDecide()"
        [(open)]="shareOpen"
      />
    }

    <app-recording-consent
      [(open)]="consentOpen"
      (confirmed)="onConsentConfirmed()"
      (declined)="onConsentDeclined()"
    />

    <app-upload-recording
      [(open)]="uploadOpen"
      [projectId]="projectId()"
      [language]="language()"
      (processed)="onRecordingProcessed($event)"
      (failed)="onRecordingFailed($event)"
    />

    <app-modal
      [open]="speakersBlock() !== null"
      (openChange)="$event || speakersSessionId.set(null)"
    >
      <span modalTitle>{{ 'discovery.speakers.title' | transloco }}</span>
      @if (speakersBlock(); as speakersOf) {
        <app-speakers-panel
          [projectId]="projectId()"
          [sessionId]="speakersOf.session.id"
          [speakers]="speakersOf.speakerList"
          [overlaps]="speakersOf.overlaps"
          [canEdit]="canRecord()"
        />
      }
      <button
        modalFooter
        hlmBtn
        size="sm"
        variant="ghost"
        type="button"
        (click)="speakersSessionId.set(null)"
        data-testid="speakers-close"
      >
        {{ 'discovery.speakers.close' | transloco }}
      </button>
    </app-modal>

    @if (followUpSession(); as followUpOf) {
      <app-session-follow-up
        [projectId]="projectId()"
        [sessionId]="followUpOf.id"
        [sessionTitle]="followUpOf.title"
        [(open)]="followUpOpen"
      />
    }
  `,
})
export class DiscoveryChat implements OnInit {
  protected readonly store = inject(DiscoveryChatStore);
  protected readonly chat = inject(AssistantChatStore);
  /** Whether the project's code can be searched from here (a ready repository and the permissions). */
  protected readonly code = inject(ProjectCodeStore);
  protected readonly permissions = inject(PermissionsStore);
  protected readonly recording = inject(SessionRecordingService);
  protected readonly recorder = inject(AudioRecorderService);
  private readonly auth = inject(AuthStore);
  private readonly workspace = inject(WorkspaceStore);
  private readonly toast = inject(ToastService);
  protected readonly aiQuota = inject(AiQuotaStore);
  private readonly billing = inject(BillingStore);
  private readonly transloco = inject(TranslocoService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly projectId = input.required<string>();

  private readonly feed = viewChild<ElementRef<HTMLElement>>('feed');
  // Open by default only on desktop (md+, where the panel is a static side
  // column); on mobile it's a full-screen overlay, so it starts closed and is
  // opened explicitly (toggle button or jump-to-story) — reloading no longer
  // pops it over the chat.
  protected readonly panelOpen = signal(
    typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(min-width: 768px)').matches,
  );
  protected readonly focusStoryId = signal<string | null>(null);
  /** The session whose coverage the side panel shows (F4). */
  protected readonly coverageRequest = signal<CoverageRequest | null>(null);
  protected readonly coverageAvailable = isCoverageAvailable;
  /** The review tray's minimized state (two-way bound with the decision queue). */
  protected readonly queueCollapsed = signal(false);
  /** True while the feed is scrolled to (or near) the bottom — drives auto-stick and the jump button. */
  protected readonly atBottom = signal(true);
  /**
   * A coarse clock ticked every 60s, so the feed's relative timestamps ("5m ago")
   * age forward while the page stays open. Read by {@link timeLabel}.
   */
  protected readonly now = signal(Date.now());

  /** The "upload a recording" dialog (US41). */
  protected readonly uploadOpen = signal(false);
  /** The participants' consent dialog that gates every live capture start (US70). */
  protected readonly consentOpen = signal(false);
  protected readonly shareOpen = signal(false);

  /** The transcript bubble (`sessionId:sequence`) briefly highlighted after revealing evidence. */
  protected readonly flashSegment = signal<string | null>(null);
  private flashTimer: ReturnType<typeof setTimeout> | null = null;
  /** A `?segment=` deep link (story origin) waiting for its session's transcript to load. */
  private readonly pendingSegment = signal<{ sessionId: string; sequence: number } | null>(null);

  private readonly speakers = inject(SessionSpeakersStore);
  /** Session whose speakers dialog is open (US40), or null. */
  protected readonly speakersSessionId = signal<string | null>(null);
  /** The session whose follow-up is written, and whether its dialog is open (F5). */
  protected readonly followUpSession = signal<{ id: string; title: string | null } | null>(null);
  protected readonly followUpOpen = signal(false);
  protected readonly followUpAvailable = canFollowUp;
  /** The block of the session whose speakers dialog is open. */
  protected readonly speakersBlock = computed<RenderBlock | null>(() => {
    const id = this.speakersSessionId();
    return id ? (this.store.blocks().find((b) => b.session.id === id) ?? null) : null;
  });

  /**
   * The session the "Speakers" menu entry opens: the live session while one runs, else the latest
   * one that has diarized voices. Null when no session distinguishes speakers.
   */
  protected readonly speakersTarget = computed<RenderBlock | null>(() => {
    const blocks = this.store.blocks();
    const liveId = this.store.liveSession()?.id;
    const live = liveId ? blocks.find((b) => b.session.id === liveId) : undefined;
    if (live && live.speakerList.length > 0) return live;
    return [...blocks].reverse().find((b) => b.speakerList.length > 0) ?? null;
  });

  /** Controls the "leave while recording" confirmation modal (in-app nav guard). */
  protected readonly leaveOpen = signal(false);
  /** Resolver for the CanDeactivate promise, pending while the modal is open. */
  private leaveResolver: ((leave: boolean) => void) | null = null;

  /**
   * A key for the top (oldest loaded) content that changes whenever something is
   * prepended — a new older session OR older segments paged into the topmost
   * session. Watched to restore scroll position after the prepend.
   */
  private readonly topAnchor = computed(() => {
    const top = this.timeline()[0];
    if (!top) return null;
    return top.kind === 'session'
      ? `${top.key}:${top.block.items.length}`
      : `${top.key}:${top.messages.length}`;
  });
  /** feed.scrollHeight captured right before an older-history load, to offset the prepend. */
  private pendingPrependHeight: number | null = null;

  /** The current project's creation date, for the "project created" start marker. */
  protected readonly projectCreatedAt = computed(
    () => this.workspace.projects().find((p) => p.id === this.projectId())?.createdAt ?? null,
  );
  /**
   * The single chronological timeline: sessions by start time with the assistant chat woven in by
   * time. Chat sent during a session sits among its segments; chat before, between or after
   * sessions forms runs of its own. While older history is still to be paged in, chat older than
   * the oldest loaded session waits for it, so it never shows above sessions that have not loaded.
   */
  protected readonly timeline = computed(() => {
    const blocks = this.store.blocks();
    const oldest = blocks.length > 0 ? sessionStart(blocks[0].session) : Number.NaN;
    return buildTimeline(blocks, this.chat.messages(), {
      pending: this.chat.pendingQuestion(),
      now: Date.now(),
      cutoff: this.store.hasOlder() && !Number.isNaN(oldest) ? oldest : null,
    });
  });
  /** Total timeline entries; changes when content arrives, to trigger auto-stick. */
  protected readonly feedItemCount = computed(() =>
    this.timeline().reduce(
      (total, entry) =>
        total +
        (entry.kind === 'session'
          ? entry.block.items.length
          : entry.messages.length + (entry.pending !== null ? 1 : 0)),
      0,
    ),
  );

  /** Recording follows the project permission (org owners and admins always pass). */
  protected readonly canRecord = computed(() => this.permissions.has('SESSION_RUN'));
  /** Accepting or dismissing AI suggestions. */
  protected readonly canDecide = computed(() => this.permissions.has('SESSION_DECIDE'));

  /** The session a link would follow: the live one, else the latest on the page. */
  protected readonly shareTarget = computed<string | null>(() => {
    const live = this.store.liveSession()?.id;
    if (live) return live;
    const blocks = this.store.blocks();
    return blocks.length > 0 ? blocks[blocks.length - 1].session.id : null;
  });
  protected readonly canShareSession = computed(
    () =>
      this.shareTarget() !== null &&
      this.permissions.has('STORY_WRITE') &&
      this.permissions.has('SESSION_READ'),
  );
  /** Approving the story an accepted suggestion produces (the story review permission). */
  protected readonly canApprove = computed(() => this.permissions.has('STORY_APPROVE'));
  /** Writing to ReqsAI can raise suggestions, so it needs the same permission as running a session. */
  protected readonly canChat = this.canRecord;

  protected readonly chatMax = ASSISTANT_MESSAGE_MAX;
  /** What the analyst is typing in the composer. */
  protected readonly chatDraft = signal('');
  protected readonly canSendChat = computed(
    () => this.canChat() && !this.chat.sending() && messageToSend(this.chatDraft()) !== null,
  );

  /**
   * Meeting language for the next session, editable until recording starts.
   * Precedence: the user's per-project localStorage override > org default.
   */
  protected readonly language = linkedSignal(() =>
    resolveInitialLanguage(this.storedLanguage(), this.projectLanguage()),
  );
  protected readonly languageOptions = computed<SelectOption[]>(() => {
    const base = DISCOVERY_LANGUAGES.map((l) => ({ value: l.code, label: l.label }));
    const current = this.language();
    return base.some((o) => o.value === current)
      ? base
      : [{ value: current, label: current }, ...base];
  });
  /**
   * The language of the session currently live on this project, or null when
   * nothing is live: the tracked recording session's first (recorder and
   * attached tabs), else the project-topic broadcast one (viewers).
   */
  protected readonly liveLanguage = computed<string | null>(() => {
    const own = this.recording.session();
    if (own) return own.language || null;
    return this.store.liveSession()?.language || null;
  });
  /** Endonym label for the live session's language (falls back to the raw code). */
  protected readonly liveLanguageLabel = computed<string | null>(() => {
    const code = this.liveLanguage();
    if (!code) return null;
    return DISCOVERY_LANGUAGES.find((l) => l.code === code)?.label ?? code;
  });
  /**
   * Uppercased primary subtag of the live session's language, for the mobile
   * abbreviation in the locked badge (e.g. `es-419` → "ES", `pt-BR` → "PT").
   */
  protected readonly liveLanguageAbbrev = computed<string | null>(() => {
    const code = this.liveLanguage();
    return code ? this.languageAbbrev(code) : null;
  });
  /** Whether this browser can capture a virtual meeting's audio (desktop Chromium). */
  protected readonly meetingSupported = supportsMeetingAudio();
  /**
   * Audio source for the next session: the user's last choice (localStorage),
   * falling back to the microphone where meeting capture is unavailable.
   */
  protected readonly audioSource = linkedSignal<AudioSource>(() =>
    resolveAudioSource(this.storedAudioSource(), this.meetingSupported),
  );
  /**
   * Whether this user has ever picked a source. Until they do, pressing Record asks first instead
   * of silently recording the microphone (it only matters where meeting capture is possible).
   */
  private readonly audioSourceChosen = linkedSignal(() => this.storedAudioSource() !== null);
  /** The source menu next to the record button is open. */
  protected readonly sourceMenuOpen = signal(false);
  /** The menu was opened by Record to ask where the audio comes from; picking one then records. */
  protected readonly askingSource = signal(false);
  /** Set when the unavailable "virtual meeting" option is tapped, to explain why. */
  protected readonly meetingUnavailableHint = signal(false);
  /** True while the share picker / mic prompt is open, so a second click can't stack another. */
  protected readonly preparingCapture = signal(false);
  /** The record button and source picker stay locked while starting or once a session is live. */
  protected readonly startLocked = computed(
    () => this.recording.busy() || this.recording.isActive() || this.preparingCapture(),
  );
  /**
   * The composer's guidance line before recording: why the virtual option is
   * unavailable, or how to share the meeting audio (and to wear headphones).
   */
  protected readonly sourceHint = computed<'unsupported' | 'meeting' | null>(() => {
    if (!this.canRecord() || this.recording.isActive()) return null;
    if (this.meetingUnavailableHint()) return 'unsupported';
    return this.audioSource() === 'meeting' && !this.meetingTipsHidden() ? 'meeting' : null;
  });
  /** The analyst hid the virtual-meeting tips (remembered per user in localStorage). */
  protected readonly meetingTipsHidden = signal(this.storedMeetingTipsHidden());

  /** Uppercased primary subtag of the editable language, for the select's mobile trigger. */
  protected readonly languageAbbrevValue = computed(() => this.languageAbbrev(this.language()));

  /** The language code before any region subtag, uppercased (`es-419` → "ES"). */
  private languageAbbrev(code: string): string {
    return code.split('-')[0].toUpperCase();
  }

  constructor() {
    // Age the relative timestamps forward while the page is open (60s cadence is
    // plenty for "Nm ago" granularity). Cleared on destroy so no timer leaks.
    const ticker = setInterval(() => this.now.set(Date.now()), 60_000);
    this.destroyRef.onDestroy(() => clearInterval(ticker));
    // Closing the source menu (by any means) ends the "ask before recording" question.
    effect(() => {
      if (!this.sourceMenuOpen()) this.askingSource.set(false);
    });
    // Scroll a freshly focused session into view (history row click / new session).
    effect(() => {
      const sessionId = this.store.focusSessionId();
      if (!sessionId) return;
      setTimeout(() => {
        const el = this.feed()?.nativeElement.querySelector(
          `[data-session-id="${CSS.escape(sessionId)}"]`,
        );
        el?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        this.store.clearFocus();
      }, 60);
    });
    // Story origin deep link (?session=…&segment=…): once that session's transcript is in the feed,
    // reveal the quoted bubble; when the segment is not among the loaded ones, the session focus
    // alone stands.
    effect(() => {
      const pending = this.pendingSegment();
      if (!pending) return;
      const blocks = this.store.blocks();
      const block = blocks.find((b) => b.session.id === pending.sessionId);
      if (!block?.loaded) return;
      const segment = locateEvidence(blocks, {
        sessionId: pending.sessionId,
        evidence: { sequence: pending.sequence, quote: '' },
      });
      untracked(() => this.pendingSegment.set(null));
      if (segment) setTimeout(() => this.revealSegment(segment, false), 150);
    });
    this.destroyRef.onDestroy(() => {
      if (this.flashTimer) clearTimeout(this.flashTimer);
    });
    // Speakers (US40): load each diarized session's names, sides and overlaps, again when a new
    // voice appears or the session changes status (the overlap report is final once it ends).
    effect(() => {
      const projectId = this.projectId();
      for (const block of this.store.blocks()) {
        const key = block.speakersKey;
        if (!block.loaded || key === null) continue;
        untracked(() => this.speakers.ensure(projectId, block.session.id, key));
      }
    });
    // Auto-stick: when new transcript/decisions arrive and the user is already at the bottom, follow along.
    effect(() => {
      this.feedItemCount();
      if (untracked(() => this.atBottom())) setTimeout(() => this.scrollToBottom(), 0);
    });
    // A feed too short to scroll never fires a scroll event, so older history (and the chat that
    // belongs before it) would be unreachable: keep paging it in until the feed overflows.
    effect(() => {
      this.feedItemCount();
      const hasOlder = this.store.hasOlder();
      const loading = this.store.loadingOlder();
      if (!hasOlder || loading || this.store.state() !== 'ready') return;
      setTimeout(() => {
        const el = this.feed()?.nativeElement;
        if (!el || el.scrollHeight > el.clientHeight + 8 || this.store.loadingOlder()) return;
        this.pendingPrependHeight = el.scrollHeight;
        this.store.loadOlder();
      }, 0);
    });
    // If the leave modal is dismissed via backdrop/Escape (not the buttons),
    // treat it as "stay" so the router's CanDeactivate promise never hangs.
    effect(() => {
      if (!this.leaveOpen() && this.leaveResolver) {
        this.leaveResolver(false);
        this.leaveResolver = null;
      }
    });
    // Preserve scroll position when older sessions are prepended at the top: the
    // captured pre-load height lets us re-anchor scrollTop so the view never jumps.
    effect(() => {
      this.topAnchor();
      const before = untracked(() => this.pendingPrependHeight);
      if (before === null) return;
      this.pendingPrependHeight = null;
      setTimeout(() => {
        const el = this.feed()?.nativeElement;
        if (el) el.scrollTop += el.scrollHeight - before;
      }, 0);
    });
  }

  private scrollToBottom(): void {
    const el = this.feed()?.nativeElement;
    if (el) el.scrollTop = el.scrollHeight;
  }

  protected jumpToBottom(): void {
    this.atBottom.set(true);
    this.scrollToBottom();
  }

  ngOnInit(): void {
    this.store.init(this.projectId());
    this.chat.load(this.projectId());
    const orgId = this.auth.organizationId();
    if (orgId) {
      this.aiQuota.watch(orgId);
      // Only the owner can read the usage; everyone else learns of the allowance from the pushes and refusals.
      if (this.permissions.isOrgOwner()) this.billing.loadUsage(orgId);
    }
    this.code.load(this.projectId());
    // History click-through: ?session=<id> reveals that session in the feed.
    const focus = this.route.snapshot.queryParamMap.get('session');
    if (focus) {
      this.store.showSession(focus);
      const sequence = Number(this.route.snapshot.queryParamMap.get('segment'));
      if (this.route.snapshot.queryParamMap.has('segment') && Number.isInteger(sequence)) {
        this.pendingSegment.set({ sessionId: focus, sequence });
      }
    }
  }

  /** The DOM key of a transcript bubble, so a suggestion's evidence can point at it. */
  protected segmentKeyOf(sessionId: string, sequence: number): string {
    return segmentKey(sessionId, sequence);
  }

  /**
   * Scrolls the feed to the transcript bubble a suggestion's evidence quotes and highlights it
   * briefly. The review tray folds to its badge first (from a card), so it never covers the bubble.
   */
  protected revealSegment(segment: EvidenceSegment, foldTray = true): void {
    const key = segmentKey(segment.sessionId, segment.sequence);
    const bubble = this.feed()?.nativeElement.querySelector<HTMLElement>(
      `[data-testid="segment-bubble"][data-segment="${CSS.escape(key)}"]`,
    );
    if (!bubble) return;
    if (foldTray && this.store.queue().length > 0) this.queueCollapsed.set(true);
    const reduce =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    bubble.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    // Re-set so a second click on the same quote replays the highlight.
    this.flashSegment.set(null);
    if (this.flashTimer) clearTimeout(this.flashTimer);
    setTimeout(() => this.flashSegment.set(key));
    this.flashTimer = setTimeout(() => this.flashSegment.set(null), 2200);
  }

  /**
   * Keyboard focus moving onto a feed control that the expanded review tray covers
   * (e.g. "Go to story") minimizes the tray, so the focused control is never hidden
   * behind it (WCAG 2.4.11).
   */
  protected onFeedFocus(event: FocusEvent): void {
    if (this.queueCollapsed() || this.store.queue().length === 0) return;
    const tray = this.feed()?.nativeElement.parentElement?.querySelector('.queue-card');
    const target = event.target as HTMLElement | null;
    if (!tray || !target) return;
    const a = tray.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const covered = b.top < a.bottom && b.bottom > a.top && b.left < a.right && b.right > a.left;
    if (covered) this.queueCollapsed.set(true);
  }

  /** Lazy-loads older sessions when the feed is scrolled near the top, preserving scroll position. */
  protected onScroll(): void {
    const el = this.feed()?.nativeElement;
    if (!el) return;
    if (el.scrollTop < 120 && this.store.hasOlder() && !this.store.loadingOlder()) {
      // Capture the height before the prepend so the effect can re-anchor scrollTop.
      this.pendingPrependHeight = el.scrollHeight;
      this.store.loadOlder();
    }
    this.atBottom.set(el.scrollHeight - el.scrollTop - el.clientHeight < 120);
  }

  protected record(): void {
    if (this.startLocked()) return;
    if (this.meetingSupported && !this.audioSourceChosen()) {
      // First recording: ask where the audio comes from; the pick starts it (see onSourcePicked).
      this.askingSource.set(true);
      this.sourceMenuOpen.set(true);
      return;
    }
    // No capture without the participants' consent: the dialog's confirmation continues below.
    this.consentOpen.set(true);
  }

  protected onConsentConfirmed(): void {
    void this.startCapture();
  }

  protected onConsentDeclined(): void {
    this.toast.info(this.transloco.translate('discovery.consent.declined'));
  }

  private async startCapture(): Promise<void> {
    if (this.startLocked()) return;
    this.preparingCapture.set(true);
    // Must stay the first await: the meeting source opens the screen-share
    // picker, which needs the consent dialog's confirm click as its transient activation.
    const granted = await this.recorder.requestPermission(this.audioSource());
    this.preparingCapture.set(false);
    if (!granted) return;
    const language = this.language();
    this.recording.start(this.projectId(), { title: this.defaultTitle(), language }).subscribe({
      next: (session) => this.store.addNewSession(session),
      error: (err: HttpErrorResponse) => this.handleStartError(err),
    });
  }

  private handleStartError(err: HttpErrorResponse): void {
    const code = (err.error as { code?: string } | null)?.code;
    if (err.status === 409 && code === 'SESSION_ALREADY_ACTIVE') {
      const activeId = (err.error as { sessionId?: string } | null)?.sessionId;
      this.toast.info(this.transloco.translate('discovery.errors.alreadyActive'));
      if (activeId) this.store.showSession(activeId);
      return;
    }
    this.toast.error(messageForError(err, this.transloco));
  }

  /** Switches the live session between automatic and on-demand analysis (US46). */
  protected toggleSuggestionMode(): void {
    const next = this.recording.session()?.suggestionMode === 'MANUAL' ? 'AUTO' : 'MANUAL';
    this.recording.setSuggestionMode(next)?.subscribe({
      next: () =>
        this.toast.info(
          this.transloco.translate(
            next === 'MANUAL' ? 'discovery.bar.modeManualToast' : 'discovery.bar.modeAutoToast',
          ),
        ),
      error: (err: HttpErrorResponse) => this.toast.error(messageForError(err, this.transloco)),
    });
  }

  /** "Analizar ahora": the suggestions reach the review tray through the realtime topic. */
  protected analyzeNow(): void {
    this.recording.analyzeNow()?.subscribe({
      next: (result) =>
        this.toast.info(
          this.transloco.translate(
            result.suggestionsCreated > 0
              ? 'discovery.bar.analyzed'
              : 'discovery.bar.analyzedNothing',
            { count: result.suggestionsCreated },
          ),
        ),
      error: (err: HttpErrorResponse) => this.toast.error(messageForError(err, this.transloco)),
    });
  }

  protected pause(): void {
    this.recording.pause()?.subscribe({
      error: (err) => this.toast.error(messageForError(err, this.transloco)),
    });
  }

  protected resume(): void {
    this.recording.resume()?.subscribe({
      error: (err) => this.toast.error(messageForError(err, this.transloco)),
    });
  }

  protected stop(): void {
    this.recording.stop()?.subscribe({
      error: (err) => this.toast.error(messageForError(err, this.transloco)),
    });
  }

  protected openPendingPrevious(): void {
    this.store.openPendingPrevious();
  }

  protected accept(suggestion: SuggestionResponse, body: AcceptSuggestionRequest): void {
    this.store.decide(suggestion, 'ACCEPTED', body).subscribe({
      // Confirm where the accepted content went: a question is only marked as
      // addressed, everything else lands in the backlog approved or as a draft.
      next: () =>
        this.toast.success(this.transloco.translate(this.acceptedToastKey(suggestion, body))),
      error: (err: HttpErrorResponse) => this.handleDecideError(err, suggestion.id),
    });
  }

  /** The toast that confirms where an accepted suggestion went: resolved, approved or saved as draft. */
  private acceptedToastKey(suggestion: SuggestionResponse, body: AcceptSuggestionRequest): string {
    if (suggestion.type === 'CLARIFYING_QUESTION') return 'discovery.decision.resolvedToast';
    return body.approve ? 'discovery.decision.approvedToast' : 'discovery.decision.draftToast';
  }

  protected dismiss(suggestion: SuggestionResponse): void {
    this.store.decide(suggestion, 'DISMISSED').subscribe({
      error: (err: HttpErrorResponse) => this.handleDecideError(err, suggestion.id),
    });
  }

  /** 409 = someone else already resolved it: drop the card silently, toast info. */
  private handleDecideError(err: HttpErrorResponse, suggestionId: string): void {
    if (err.status === 409) {
      this.store.removeQueued(suggestionId);
      this.toast.info(this.transloco.translate('discovery.errors.alreadyResolved'));
      return;
    }
    this.toast.error(messageForError(err, this.transloco));
  }

  protected onRecordingFailed(message: string): void {
    this.toast.error(message);
  }

  /** A processed recording becomes the newest session of the feed, its stories in the backlog. */
  protected onRecordingProcessed(result: ProcessTranscriptResponse): void {
    this.store.addNewSession(result.session);
    this.store.refreshProjectStories();
    this.atBottom.set(true);
    if (result.session.status === 'FAILED') {
      this.toast.error(this.transloco.translate('discovery.upload.failed'));
      return;
    }
    this.toast.success(
      this.transloco.translate('discovery.upload.done', { count: result.stories.length }),
    );
  }

  /** Sends the composer's text to ReqsAI; on failure the text is put back so nothing is lost. */
  protected sendChat(event?: Event): void {
    event?.preventDefault();
    const text = messageToSend(this.chatDraft());
    if (!text || !this.canSendChat()) return;
    this.chatDraft.set('');
    this.atBottom.set(true);
    this.chat.send(text).subscribe({
      error: (err: HttpErrorResponse) => {
        this.chatDraft.set(text);
        this.toast.error(messageForError(err, this.transloco));
      },
    });
  }

  /** Verifies a queued suggestion in the source code; the card shows the progress and the verdict. */
  protected verifyQueued(suggestion: SuggestionResponse): void {
    this.store
      .verifyCode(suggestion)
      .subscribe({ error: (err: HttpErrorResponse) => this.noteVerifyError(err) });
  }

  protected verifyFromChat(suggestion: SuggestionResponse): void {
    this.chat
      .verifyCode(suggestion)
      .subscribe({ error: (err: HttpErrorResponse) => this.noteVerifyError(err) });
  }

  /** The card already shows the failure with a retry; a 409 means the repository state changed. */
  private noteVerifyError(err: HttpErrorResponse): void {
    if (err.status === 409) this.code.load(this.projectId());
  }

  /** The backlog story an UPDATE_STORY / EDGE_CASE suggestion of the chat points at. */
  protected chatTarget(suggestion: SuggestionResponse) {
    return suggestion.targetStoryId ? this.store.findStory(suggestion.targetStoryId) : undefined;
  }

  protected acceptFromChat(suggestion: SuggestionResponse, body: AcceptSuggestionRequest): void {
    this.store.decide(suggestion, 'ACCEPTED', body).subscribe({
      next: (resolved) => {
        this.chat.applyDecision(resolved);
        this.toast.success(this.transloco.translate(this.acceptedToastKey(suggestion, body)));
      },
      error: (err: HttpErrorResponse) => this.handleChatDecideError(err, suggestion, 'ACCEPTED'),
    });
  }

  protected dismissFromChat(suggestion: SuggestionResponse): void {
    this.store.decide(suggestion, 'DISMISSED').subscribe({
      next: (resolved) => this.chat.applyDecision(resolved),
      error: (err: HttpErrorResponse) => this.handleChatDecideError(err, suggestion, 'DISMISSED'),
    });
  }

  /** 409 = already resolved elsewhere: show it as decided; anything else is a toast. */
  private handleChatDecideError(
    err: HttpErrorResponse,
    suggestion: SuggestionResponse,
    outcome: 'ACCEPTED' | 'DISMISSED',
  ): void {
    if (err.status === 409) {
      this.chat.applyDecision({ ...suggestion, status: outcome });
      this.toast.info(this.transloco.translate('discovery.errors.alreadyResolved'));
      return;
    }
    this.toast.error(messageForError(err, this.transloco));
  }

  /** Opens the follow-up of a finished session. */
  protected openFollowUp(sessionId: string, title: string | null): void {
    this.followUpSession.set({ id: sessionId, title });
    this.followUpOpen.set(true);
  }

  /** Opens the side panel on the Coverage tab for a finished session. */
  protected openCoverage(sessionId: string): void {
    this.panelOpen.set(true);
    this.coverageRequest.set({ sessionId, at: Date.now() });
  }

  protected focusStory(storyId: string): void {
    this.panelOpen.set(true);
    this.focusStoryId.set(storyId);
  }

  /**
   * CanDeactivate hook: while a session is live (RECORDING/PAUSED), in-app
   * navigation prompts a confirmation modal — the recording keeps running in the
   * background either way. Returns true immediately when nothing is recording.
   */
  canLeave(): boolean | Promise<boolean> {
    if (!this.recording.isActive()) return true;
    this.leaveOpen.set(true);
    return new Promise<boolean>((resolve) => {
      this.leaveResolver = resolve;
    });
  }

  /** Resolves the pending CanDeactivate promise and closes the modal. */
  protected resolveLeave(leave: boolean): void {
    this.leaveOpen.set(false);
    this.leaveResolver?.(leave);
    this.leaveResolver = null;
  }

  /**
   * The relative-time label for a feed timestamp, evaluated against the ticking
   * {@link now} clock so it refreshes as the page ages. Returns a tagged union:
   * `relative` carries a Transloco key/params the template renders; `absolute`
   * signals the template to fall back to the `date` pipe (items ≥ 7 days old).
   */
  protected timeLabel(iso: string): RelativeTime {
    return relativeTime(iso, this.now());
  }

  /** "Aprobada" / "Borrador" for an accepted chat suggestion, from the status its story ended in. */
  protected chatAcceptedKey(suggestion: SuggestionResponse): string {
    const status = suggestion.resolvedStoryStatus;
    if (status === 'APPROVED' || status === 'EXPORTED') return 'discovery.chat.approved';
    return status === 'DRAFT' ? 'discovery.chat.draft' : 'discovery.chat.accepted';
  }

  protected decisionClass(outcome: 'ACCEPTED' | 'DISMISSED'): string {
    return outcome === 'ACCEPTED'
      ? 'bg-verified-soft ring-1 ring-inset ring-verified-border'
      : 'bg-muted/70 text-muted-foreground';
  }

  /** "Accepted/resolved by the analyst" makes the human validation explicit; questions are resolved. */
  protected decisionLabel(decision: DecisionEntry): string {
    if (decision.outcome === 'DISMISSED') return 'discovery.decision.dismissed';
    if (decision.type === 'CLARIFYING_QUESTION') return 'discovery.decision.resolvedBy';
    return this.storyOutcomeKey(decision.storyStatus, 'discovery.decision');
  }

  /** The decision wording for the status the story ended in; neutral when the backend did not say. */
  private storyOutcomeKey(status: StoryStatus | null | undefined, prefix: string): string {
    if (status === 'APPROVED' || status === 'EXPORTED') return `${prefix}.approvedBy`;
    if (status === 'DRAFT') return `${prefix}.draftBy`;
    return `${prefix}.acceptedBy`;
  }

  /**
   * What the AI is doing for a session block (live/paused/processing/failed), or
   * null for a settled session. "Last suggestion" is the newest pending one of
   * this session still in the review queue.
   */
  protected activityFor(block: RenderBlock): AiActivity | null {
    const pending = this.store.queue().filter((s) => s.sessionId === block.session.id);
    // The recorder holds the freshest copy of the live session (e.g. its suggestion mode).
    const live = this.recording.session();
    const session = live?.id === block.session.id ? { ...block.session, ...live } : block.session;
    return aiActivityFor(session, pending, this.now());
  }

  protected activityClass(state: AiActivity['state']): string {
    switch (state) {
      case 'listening':
      case 'processing':
        return 'bg-ai-soft text-ai';
      case 'failed':
        return 'border border-destructive/30 bg-destructive/5 text-destructive';
      default:
        return 'bg-muted/70 text-muted-foreground';
    }
  }

  /** Re-runs the initial feed load after an error. */
  protected retryLoad(): void {
    this.store.init(this.projectId());
  }

  /**
   * "Share again" from the no-meeting-audio notice: mid-session it re-opens the
   * share picker for the running recording; before one, it simply retries the
   * record flow (both straight from the click, which the picker needs).
   */
  protected retryMeetingShare(): void {
    if (this.recording.isActive()) {
      void this.recorder.shareMeetingAudio();
      return;
    }
    this.record();
  }

  /**
   * The stable speaker display for a segment, or undefined when the session has
   * no diarization (no labeled segments) — in which case every bubble keeps the
   * default single-column left layout.
   */
  protected speakerFor(
    block: RenderBlock,
    segment: SessionTranscriptSegmentMessage,
  ): SpeakerView | undefined {
    const label = segment.speakerLabel?.trim();
    return label ? block.speakers.get(label) : undefined;
  }

  /** The speaker's name: the analyst's, else "Hablante N" (US40). */
  protected nameOf(speaker: SpeakerView): string {
    return speakerName(speaker, (n) => this.transloco.translate('discovery.speaker', { n }));
  }

  /** The speaker's color, stable by order of first appearance. */
  protected colorOf(speaker: SpeakerView): SpeakerColor {
    return speakerColor(speaker.index);
  }

  /** The client tag stands out (their needs drive the stories); the team tag stays muted. */
  protected roleClass(speaker: SpeakerView): string {
    return speaker.role === 'CLIENT'
      ? 'bg-foreground text-background'
      : 'bg-secondary text-muted-foreground';
  }

  /** The overlapping-speech warning of a session, or null. */
  protected overlapNoticeOf(block: RenderBlock): ReturnType<typeof overlapNotice> {
    return overlapNotice(block.overlaps);
  }

  /**
   * Bubble styling per side, kept neutral so the transcript recedes behind AI and
   * human decisions: the left speaker is filled, the right (2nd) one outlined.
   */
  protected segmentBubbleClass(speaker: SpeakerView | undefined): string {
    return speaker?.side === 'right'
      ? 'rounded-tr-md border border-border bg-card'
      : 'rounded-tl-md bg-secondary';
  }

  /** Picks a language and persists it as this user's per-project override. */
  protected setLanguage(code: string): void {
    this.language.set(code);
    try {
      localStorage.setItem(languageStorageKey(this.projectId()), code);
    } catch {
      // Storage can be unavailable (private mode / quota); the in-memory value still applies.
    }
  }

  /** This user's stored per-project language override, or null when absent/unreadable. */
  private storedLanguage(): string | null {
    try {
      return localStorage.getItem(languageStorageKey(this.projectId()));
    } catch {
      return null;
    }
  }

  /** Picks the audio source and persists it as this user's preference. */
  protected setAudioSource(source: AudioSource): void {
    this.audioSource.set(source);
    this.audioSourceChosen.set(true);
    this.meetingUnavailableHint.set(false);
    // A previous attempt's capture warning no longer applies to the new choice.
    this.recorder.notice.set(null);
    const userId = this.auth.user()?.id;
    if (!userId) return;
    try {
      localStorage.setItem(audioSourceStorageKey(userId), source);
    } catch {
      // Storage can be unavailable (private mode / quota); the in-memory value still applies.
    }
  }

  /**
   * A source was picked in the menu; when Record asked for it, the choice is stored and recording starts
   * right away. Picking the source that is already selected (the microphone, by default) raises no value
   * change, so it is stored here rather than relying on one.
   */
  protected onSourcePicked(source: AudioSource): void {
    if (!this.askingSource()) return;
    this.askingSource.set(false);
    this.setAudioSource(source);
    this.record();
  }

  /** Opens the speakers dialog of the current (live or latest) session from the ⋯ menu. */
  protected openCurrentSpeakers(): void {
    const target = this.speakersTarget();
    if (target) this.speakersSessionId.set(target.session.id);
  }

  /** Hides the virtual-meeting tips for good on this browser. */
  protected hideMeetingTips(): void {
    this.meetingTipsHidden.set(true);
    const userId = this.auth.user()?.id;
    if (!userId) return;
    try {
      localStorage.setItem(meetingTipsStorageKey(userId), '1');
    } catch {
      // Storage can be unavailable (private mode / quota); the tips stay hidden for this visit.
    }
  }

  private storedMeetingTipsHidden(): boolean {
    const userId = this.auth.user()?.id;
    if (!userId) return false;
    try {
      return localStorage.getItem(meetingTipsStorageKey(userId)) === '1';
    } catch {
      return false;
    }
  }

  /** This user's stored audio-source choice, or null when absent/unreadable. */
  private storedAudioSource(): string | null {
    const userId = this.auth.user()?.id;
    if (!userId) return null;
    try {
      return localStorage.getItem(audioSourceStorageKey(userId));
    } catch {
      return null;
    }
  }

  /** The org's configured meeting language, or null when unset. */
  private projectLanguage(): string | null {
    const org = this.workspace.organizations().find((o) => o.id === this.auth.organizationId());
    return org?.meetingLanguage || null;
  }

  private defaultTitle(): string {
    const now = new Date();
    return this.transloco.translate('discovery.sessionDefaultTitle', {
      date: now.toLocaleDateString(),
    });
  }
}
