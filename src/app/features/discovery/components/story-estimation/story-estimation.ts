import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { lucideCircleAlert, lucideSparkles, lucideTriangleAlert } from '@ng-icons/lucide';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { DiscoveryApiService } from '../../data/discovery-api.service';
import {
  StoryPriority,
  UpdateUserStoryRequest,
  UserStoryResponse,
} from '../../data/discovery.models';
import { StoryEstimateResponse } from '../../data/story-estimation.models';
import { changesPoints, isLowConfidence, similarityPercent } from '../../data/story-estimation';
import { Modal } from '../../../../shared/components/modal/modal';
import { ToastService } from '../../../../shared/toast/toast.service';
import { messageForError } from '../../../../core/errors/error-message';
import { HlmButton, HlmIcon, HlmSpinner } from '../../../../shared/ui';

/**
 * "Estimar con IA" (F2), next to the points of a story: the AI suggests a value of the team's scale with its
 * reason, how much to trust it and the similar stories already estimated that it was calibrated against. It only
 * suggests: the story keeps its points until the analyst presses Aplicar, which saves that value as a normal edit
 * of the story (the other fields as they are stored); Descartar leaves it as it was. From 13 points the dialog
 * recommends splitting the story, and with no reference stories it warns that the confidence is low.
 */
@Component({
  selector: 'app-story-estimation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Modal, TranslocoPipe, HlmButton, HlmIcon, HlmSpinner],
  viewProviders: [provideIcons({ lucideCircleAlert, lucideSparkles, lucideTriangleAlert })],
  template: `
    <button
      hlmBtn
      size="sm"
      variant="outline"
      type="button"
      [disabled]="!story()"
      (click)="show()"
      data-testid="estimate-open"
    >
      <hlm-icon name="lucideSparkles" size="15px" aria-hidden="true" />
      {{ 'estimation.action' | transloco }}
    </button>

    <app-modal [(open)]="opened">
      <span modalTitle>{{ 'estimation.title' | transloco }}</span>
      <div class="flex flex-col gap-4" data-testid="estimate-dialog">
        @if (loading()) {
          <div class="grid place-items-center py-6" data-testid="estimate-loading">
            <hlm-spinner class="h-5 w-5" />
          </div>
        } @else if (error(); as message) {
          <p
            class="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
            data-testid="estimate-error"
          >
            <hlm-icon
              name="lucideCircleAlert"
              size="16px"
              class="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            {{ message }}
          </p>
        } @else if (estimate(); as result) {
          <div class="flex flex-wrap items-center gap-3">
            <span
              class="grid h-16 min-w-16 place-items-center rounded-2xl bg-primary/10 px-3 text-3xl font-bold tabular-nums text-primary"
              data-testid="estimate-points"
            >
              {{ result.suggestedPoints }}
            </span>
            <div class="flex flex-col gap-1">
              <span class="text-sm font-medium text-foreground">
                {{ 'estimation.points' | transloco: { n: result.suggestedPoints } }}
              </span>
              <span
                class="w-fit rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground"
                data-testid="estimate-confidence"
              >
                {{ 'estimation.confidence.' + result.confidence | transloco }}
              </span>
              @if (story()?.storyPoints; as current) {
                <span class="text-xs text-muted-foreground" data-testid="estimate-current">
                  {{ 'estimation.current' | transloco: { n: current } }}
                </span>
              }
            </div>
          </div>

          <p class="leading-relaxed text-foreground" data-testid="estimate-reason">
            {{ result.reason }}
          </p>

          @if (lowConfidence(result.confidence)) {
            <p
              class="flex items-start gap-2 rounded-lg border border-pending-border bg-pending-soft px-3 py-2 text-xs text-pending"
              role="status"
              data-testid="estimate-low-confidence"
            >
              <hlm-icon
                name="lucideTriangleAlert"
                size="14px"
                class="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              {{
                (result.similarStories.length === 0
                  ? 'estimation.lowNoReferences'
                  : 'estimation.lowConfidence'
                ) | transloco
              }}
            </p>
          }
          @if (result.splitRecommended) {
            <p
              class="flex items-start gap-2 rounded-lg border border-pending-border bg-pending-soft px-3 py-2 text-xs text-pending"
              role="status"
              data-testid="estimate-split"
            >
              <hlm-icon
                name="lucideTriangleAlert"
                size="14px"
                class="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              {{ 'estimation.split' | transloco }}
            </p>
          }

          <div class="flex flex-col gap-1.5">
            <p class="text-xs font-medium text-muted-foreground">
              {{ 'estimation.references' | transloco }}
            </p>
            @if (result.similarStories.length === 0) {
              <p class="text-xs text-muted-foreground" data-testid="estimate-no-references">
                {{ 'estimation.noReferences' | transloco }}
              </p>
            } @else {
              <ul class="flex flex-col gap-1.5" data-testid="estimate-references">
                @for (reference of result.similarStories; track reference.id) {
                  <li
                    class="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm"
                    data-testid="estimate-reference"
                  >
                    <a
                      [routerLink]="['/projects', projectId(), 'stories', reference.id]"
                      (click)="opened.set(false)"
                      class="min-w-0 truncate font-medium text-primary hover:underline"
                    >
                      {{ reference.title }}
                    </a>
                    <span class="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {{ 'estimation.points' | transloco: { n: reference.points } }} ·
                      {{ percent(reference.similarity) }} %
                    </span>
                  </li>
                }
              </ul>
            }
          </div>

          <p class="text-xs text-muted-foreground">{{ 'estimation.teamDecides' | transloco }}</p>
        }
      </div>
      <button
        modalFooter
        hlmBtn
        variant="outline"
        size="sm"
        type="button"
        [disabled]="applying()"
        (click)="opened.set(false)"
        data-testid="estimate-discard"
      >
        {{ (estimate() ? 'estimation.discard' : 'common.close') | transloco }}
      </button>
      @if (estimate(); as result) {
        <button
          modalFooter
          hlmBtn
          size="sm"
          type="button"
          [disabled]="applying() || !changes(result)"
          (click)="apply(result)"
          data-testid="estimate-apply"
        >
          @if (applying()) {
            <hlm-spinner class="h-4 w-4" />
          }
          {{ 'estimation.apply' | transloco: { n: result.suggestedPoints } }}
        </button>
      }
    </app-modal>
  `,
})
export class StoryEstimation {
  private readonly api = inject(DiscoveryApiService);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  readonly projectId = input.required<string>();
  readonly storyId = input.required<string>();
  /** The story as it is stored; Apply keeps every other field as it is. */
  readonly story = input<UserStoryResponse | null>(null);
  /** The story after the value was applied. */
  readonly applied = output<UserStoryResponse>();

  protected readonly opened = signal(false);
  protected readonly loading = signal(false);
  protected readonly applying = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly estimate = signal<StoryEstimateResponse | null>(null);

  protected readonly lowConfidence = isLowConfidence;
  protected readonly percent = similarityPercent;

  protected show(): void {
    this.opened.set(true);
    this.loading.set(true);
    this.error.set(null);
    this.estimate.set(null);
    this.api.estimateStory(this.projectId(), this.storyId()).subscribe({
      next: (result) => {
        this.loading.set(false);
        this.estimate.set(result);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(messageForError(err, this.transloco));
      },
    });
  }

  protected changes(result: StoryEstimateResponse): boolean {
    return changesPoints(this.story()?.storyPoints, result.suggestedPoints);
  }

  protected apply(result: StoryEstimateResponse): void {
    const current = this.story();
    if (!current || this.applying()) return;
    this.applying.set(true);
    const body: UpdateUserStoryRequest = {
      title: current.title,
      role: current.role,
      action: current.action,
      benefit: current.benefit,
      priority: current.priority as StoryPriority,
      storyPoints: result.suggestedPoints,
    };
    this.api.updateStory(this.projectId(), this.storyId(), body).subscribe({
      next: (updated) => {
        this.applying.set(false);
        this.opened.set(false);
        this.toast.success(
          this.transloco.translate('estimation.applied', { n: result.suggestedPoints }),
        );
        this.applied.emit(updated);
      },
      error: (err: unknown) => {
        this.applying.set(false);
        this.error.set(messageForError(err, this.transloco));
      },
    });
  }
}
