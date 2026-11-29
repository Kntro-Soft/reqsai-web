import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { lucideArrowUpRight, lucideClock, lucideMic, lucideSparkles } from '@ng-icons/lucide';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { DiscoveryApiService } from '../../data/discovery-api.service';
import { SuggestionResponse } from '../../data/discovery.models';
import { SessionCoverageResponse, UncoveredSegment } from '../../data/session-coverage.models';
import { coverageBarWidth, coverageLevel, segmentSessionParams } from '../../data/session-coverage';
import { formatMeetingMoment } from '../../data/story-sources';
import { ToastService } from '../../../../shared/toast/toast.service';
import { messageForError } from '../../../../core/errors/error-message';
import { HlmButton, HlmIcon, HlmSpinner } from '../../../../shared/ui';

/**
 * "Cobertura" (F4): for a finished session, how much of what was said ended up in a story. A bar with the
 * percentage and the list of relevant fragments no story covers, each with its minute in the meeting, who
 * said it and a "Generar historia" button that asks the AI for a draft from that fragment (the draft arrives
 * as a pending suggestion). The coverage is read when the session changes and after each generation.
 */
@Component({
  selector: 'app-session-coverage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, HlmButton, HlmIcon, HlmSpinner, TranslocoPipe],
  viewProviders: [provideIcons({ lucideArrowUpRight, lucideClock, lucideMic, lucideSparkles })],
  template: `
    @switch (state()) {
      @case ('loading') {
        <div class="grid place-items-center py-6" data-testid="coverage-loading">
          <hlm-spinner class="h-5 w-5" />
        </div>
      }
      @case ('notFinished') {
        <p
          class="rounded-xl border border-dashed border-border px-3 py-4 text-sm text-muted-foreground"
          data-testid="coverage-not-finished"
        >
          {{ 'coverage.notFinished' | transloco }}
        </p>
      }
      @case ('error') {
        <div class="flex flex-wrap items-center gap-3" role="alert" data-testid="coverage-error">
          <p class="text-sm text-destructive">{{ 'coverage.loadError' | transloco }}</p>
          <button hlmBtn size="sm" variant="outline" type="button" (click)="load()">
            {{ 'discovery.retry' | transloco }}
          </button>
        </div>
      }
      @default {
        @if (coverage(); as data) {
          <div class="flex flex-col gap-3">
            <div class="flex flex-col gap-1.5">
              <div class="flex items-baseline justify-between gap-2">
                <span class="text-sm font-medium">{{ 'coverage.title' | transloco }}</span>
                <span class="text-lg font-semibold tabular-nums" data-testid="coverage-percent">
                  {{ data.coveragePercent }} %
                </span>
              </div>
              <div
                class="h-2 overflow-hidden rounded-full bg-secondary"
                role="progressbar"
                aria-valuemin="0"
                aria-valuemax="100"
                [attr.aria-valuenow]="width()"
                [attr.aria-label]="'coverage.title' | transloco"
                data-testid="coverage-bar"
              >
                <div
                  class="h-full rounded-full transition-[width]"
                  [class]="barClass()"
                  [style.width.%]="width()"
                ></div>
              </div>
              <p class="text-xs text-muted-foreground" data-testid="coverage-summary">
                @if (data.relevantSegments === 0) {
                  {{ 'coverage.nothingRelevant' | transloco }}
                } @else {
                  {{
                    'coverage.summary'
                      | transloco: { covered: data.coveredSegments, total: data.relevantSegments }
                  }}
                }
              </p>
            </div>

            @if (data.relevantSegments > 0) {
              @if (data.uncovered.length === 0) {
                <p
                  class="rounded-xl border border-dashed border-border px-3 py-4 text-sm"
                  data-testid="coverage-complete"
                >
                  {{ 'coverage.complete' | transloco }}
                </p>
              } @else {
                <p class="text-xs text-muted-foreground">{{ 'coverage.hint' | transloco }}</p>
                <ol class="flex flex-col gap-2.5" data-testid="coverage-list">
                  @for (segment of data.uncovered; track segment.sequence) {
                    <li
                      class="flex flex-col gap-2 rounded-xl border border-border bg-card px-3 py-2.5"
                      data-testid="coverage-segment"
                    >
                      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span
                          class="inline-flex items-center gap-1 font-medium tabular-nums text-foreground"
                          data-testid="coverage-minute"
                        >
                          <hlm-icon name="lucideClock" size="12px" aria-hidden="true" />
                          {{ minute(segment) }}
                        </span>
                        @if (segment.speaker) {
                          <span
                            class="inline-flex items-center gap-1 text-muted-foreground"
                            data-testid="coverage-speaker"
                          >
                            <hlm-icon name="lucideMic" size="12px" aria-hidden="true" />
                            {{ segment.speaker }}
                          </span>
                        }
                      </div>
                      <p class="text-sm leading-relaxed" data-testid="coverage-text">
                        {{ segment.text }}
                      </p>
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <a
                          [routerLink]="['/projects', projectId(), 'sessions']"
                          [queryParams]="params(segment)"
                          class="inline-flex items-center gap-1 rounded-md text-xs font-medium text-primary hover:underline"
                          data-testid="coverage-link"
                        >
                          {{ 'coverage.viewInTranscript' | transloco }}
                          <hlm-icon name="lucideArrowUpRight" size="12px" aria-hidden="true" />
                        </a>
                        @if (canGenerate()) {
                          <button
                            hlmBtn
                            size="sm"
                            variant="outline"
                            type="button"
                            [disabled]="generating() !== null"
                            (click)="generate(segment)"
                            data-testid="coverage-generate"
                          >
                            @if (generating() === segment.sequence) {
                              <hlm-spinner class="mr-1.5 h-3.5 w-3.5" />
                            } @else {
                              <hlm-icon name="lucideSparkles" size="14px" aria-hidden="true" />
                            }
                            {{ 'coverage.generate' | transloco }}
                          </button>
                        }
                      </div>
                    </li>
                  }
                </ol>
              }
            }
          </div>
        }
      }
    }
  `,
})
export class SessionCoverage {
  private readonly api = inject(DiscoveryApiService);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  readonly projectId = input.required<string>();
  readonly sessionId = input.required<string>();
  /** Whether the viewer may ask for a story (SESSION_RUN); without it the list is read-only. */
  readonly canGenerate = input(false);
  /** The suggestions a "Generar historia" raised, so the page can add them to its review queue. */
  readonly generated = output<SuggestionResponse[]>();

  protected readonly state = signal<'loading' | 'ready' | 'error' | 'notFinished'>('loading');
  protected readonly coverage = signal<SessionCoverageResponse | null>(null);
  /** Sequence of the segment a story is being generated from, or null. */
  protected readonly generating = signal<number | null>(null);

  protected readonly width = computed(() => coverageBarWidth(this.coverage()?.coveragePercent));
  protected readonly barClass = computed(() => {
    const data = this.coverage();
    const level = data ? coverageLevel(data.coveragePercent, data.relevantSegments) : 'none';
    return {
      none: 'bg-muted-foreground/40',
      low: 'bg-destructive',
      partial: 'bg-pending',
      full: 'bg-emerald-500',
    }[level];
  });

  constructor() {
    effect(() => {
      this.sessionId();
      this.projectId();
      untracked(() => this.load());
    });
  }

  protected minute(segment: UncoveredSegment): string {
    return formatMeetingMoment(segment.startMs);
  }

  protected params(segment: UncoveredSegment): { session: string; segment: number } {
    return segmentSessionParams(this.sessionId(), segment.sequence);
  }

  protected load(): void {
    this.state.set('loading');
    this.api.getSessionCoverage(this.projectId(), this.sessionId()).subscribe({
      next: (data) => {
        this.coverage.set(data);
        this.state.set('ready');
      },
      error: (err: unknown) => {
        const code =
          err instanceof HttpErrorResponse ? (err.error as { code?: string })?.code : null;
        this.state.set(code === 'SESSION_NOT_FINISHED' ? 'notFinished' : 'error');
      },
    });
  }

  protected generate(segment: UncoveredSegment): void {
    if (this.generating() !== null) return;
    this.generating.set(segment.sequence);
    this.api
      .generateStoryFromSegment(this.projectId(), this.sessionId(), segment.sequence)
      .subscribe({
        next: (suggestions) => {
          this.generating.set(null);
          if (suggestions.length === 0) {
            this.toast.info(this.transloco.translate('coverage.alreadyCovered'));
            return;
          }
          this.generated.emit(suggestions);
          this.toast.success(
            this.transloco.translate('coverage.generated', { count: suggestions.length }),
          );
        },
        error: (err: unknown) => {
          this.generating.set(null);
          this.toast.error(messageForError(err, this.transloco));
        },
      });
  }
}
