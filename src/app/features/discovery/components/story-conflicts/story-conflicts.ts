import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import {
  lucideArrowUpRight,
  lucideCircleAlert,
  lucideCircleCheckBig,
  lucideGitCompare,
  lucideTriangleAlert,
} from '@ng-icons/lucide';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { DiscoveryApiService } from '../../data/discovery-api.service';
import { StoryConflictsResponse } from '../../data/story-conflicts.models';
import {
  complementsOf,
  conflictsOf,
  conflictsVerdict,
  similarityPercent,
  unrelatedCount,
} from '../../data/story-conflicts';
import { messageForError } from '../../../../core/errors/error-message';
import { HlmButton, HlmIcon, HlmSpinner } from '../../../../shared/ui';

/**
 * "Posibles conflictos" (F3), in the story detail: the analyst presses "Revisar" and the AI compares the story
 * with the up to 5 stories of the backlog most like it. A duplicate or a contradiction is shown with the story, a
 * link to it and a sentence that says what clashes; compatible related stories are listed below; with none like the
 * story it says no conflicts were found. It only informs (approving stays possible) and nothing is stored, so the
 * result is dropped when the story changes (`refreshKey`) and must be reviewed again.
 */
@Component({
  selector: 'app-story-conflicts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslocoPipe, HlmButton, HlmIcon, HlmSpinner],
  viewProviders: [
    provideIcons({
      lucideArrowUpRight,
      lucideCircleAlert,
      lucideCircleCheckBig,
      lucideGitCompare,
      lucideTriangleAlert,
    }),
  ],
  template: `
    <section
      class="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5"
      data-testid="story-conflicts"
    >
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="flex items-center gap-2 text-base font-semibold">
            <hlm-icon name="lucideGitCompare" size="16px" aria-hidden="true" />
            {{ 'conflicts.title' | transloco }}
          </h2>
          <p class="mt-0.5 text-xs text-muted-foreground">{{ 'conflicts.hint' | transloco }}</p>
        </div>
        <button
          hlmBtn
          size="sm"
          variant="outline"
          type="button"
          [disabled]="loading()"
          (click)="review()"
          data-testid="conflicts-review"
        >
          @if (loading()) {
            <hlm-spinner class="h-4 w-4" />
          }
          {{ (result() ? 'conflicts.reviewAgain' : 'conflicts.review') | transloco }}
        </button>
      </div>

      @if (error(); as message) {
        <p
          class="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
          data-testid="conflicts-error"
        >
          <hlm-icon
            name="lucideCircleAlert"
            size="16px"
            class="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          {{ message }}
        </p>
      }

      @if (result(); as data) {
        @switch (verdict(data)) {
          @case ('noSimilar') {
            <p
              class="flex items-center gap-2 rounded-xl border border-dashed border-border px-3 py-4 text-sm"
              data-testid="conflicts-none-similar"
            >
              <hlm-icon
                name="lucideCircleCheckBig"
                size="16px"
                class="text-emerald-500"
                aria-hidden="true"
              />
              {{ 'conflicts.noSimilar' | transloco }}
            </p>
          }
          @case ('none') {
            <p
              class="flex items-center gap-2 rounded-xl border border-dashed border-border px-3 py-4 text-sm"
              data-testid="conflicts-none"
            >
              <hlm-icon
                name="lucideCircleCheckBig"
                size="16px"
                class="text-emerald-500"
                aria-hidden="true"
              />
              {{ 'conflicts.none' | transloco: { count: data.compared } }}
            </p>
          }
          @default {
            <ul class="flex flex-col gap-2.5" data-testid="conflicts-list">
              @for (item of conflicts(data); track item.storyId) {
                <li
                  class="flex flex-col gap-1.5 rounded-xl border border-pending-border bg-pending-soft px-3.5 py-3"
                  [attr.data-relation]="item.relation"
                  data-testid="conflict"
                >
                  <div class="flex flex-wrap items-center gap-2">
                    <span
                      class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                      [class]="
                        item.relation === 'CONTRADICTORIA'
                          ? 'bg-destructive/15 text-destructive'
                          : 'bg-pending/15 text-pending'
                      "
                      data-testid="conflict-relation"
                    >
                      <hlm-icon name="lucideTriangleAlert" size="12px" aria-hidden="true" />
                      {{ 'conflicts.relation.' + item.relation | transloco }}
                    </span>
                    <a
                      [routerLink]="['/projects', projectId(), 'stories', item.storyId]"
                      class="inline-flex min-w-0 items-center gap-1 text-sm font-medium text-primary hover:underline"
                      data-testid="conflict-link"
                    >
                      <span class="truncate">{{ item.title }}</span>
                      <hlm-icon name="lucideArrowUpRight" size="12px" aria-hidden="true" />
                    </a>
                    <span class="ml-auto text-xs tabular-nums text-muted-foreground">
                      {{
                        'conflicts.similarity' | transloco: { percent: percent(item.similarity) }
                      }}
                    </span>
                  </div>
                  @if (item.explanation) {
                    <p class="text-sm leading-relaxed" data-testid="conflict-explanation">
                      {{ item.explanation }}
                    </p>
                  }
                </li>
              }
            </ul>
          }
        }

        @if (complements(data).length > 0) {
          <div class="flex flex-col gap-1.5" data-testid="conflicts-related">
            <p class="text-xs font-medium text-muted-foreground">
              {{ 'conflicts.related' | transloco }}
            </p>
            <ul class="flex flex-col gap-1.5">
              @for (item of complements(data); track item.storyId) {
                <li class="text-sm" data-testid="conflict-related">
                  <a
                    [routerLink]="['/projects', projectId(), 'stories', item.storyId]"
                    class="font-medium text-primary hover:underline"
                    >{{ item.title }}</a
                  >
                  @if (item.explanation) {
                    <span class="text-muted-foreground"> · {{ item.explanation }}</span>
                  }
                </li>
              }
            </ul>
          </div>
        }
        @if (unrelated(data) > 0) {
          <p class="text-xs text-muted-foreground" data-testid="conflicts-unrelated">
            {{ 'conflicts.unrelated' | transloco: { count: unrelated(data) } }}
          </p>
        }
        @if (verdict(data) === 'conflicts') {
          <p class="text-xs text-muted-foreground">{{ 'conflicts.decision' | transloco }}</p>
        }
      }
    </section>
  `,
})
export class StoryConflicts {
  private readonly api = inject(DiscoveryApiService);
  private readonly transloco = inject(TranslocoService);

  readonly projectId = input.required<string>();
  readonly storyId = input.required<string>();
  /** Changes whenever the story or its criteria change: the result no longer describes it and is dropped. */
  readonly refreshKey = input(0);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<StoryConflictsResponse | null>(null);

  protected readonly verdict = conflictsVerdict;
  protected readonly conflicts = conflictsOf;
  protected readonly complements = complementsOf;
  protected readonly unrelated = unrelatedCount;
  protected readonly percent = similarityPercent;

  /** A request in flight when the story changes must not land on the new story. */
  private generation = 0;

  constructor() {
    effect(() => {
      this.refreshKey();
      this.storyId();
      untracked(() => {
        this.generation++;
        this.result.set(null);
        this.error.set(null);
        this.loading.set(false);
      });
    });
  }

  protected review(): void {
    if (this.loading()) return;
    const generation = ++this.generation;
    this.loading.set(true);
    this.error.set(null);
    this.api.detectStoryConflicts(this.projectId(), this.storyId()).subscribe({
      next: (data) => {
        if (generation !== this.generation) return;
        this.loading.set(false);
        this.result.set(data);
      },
      error: (err: unknown) => {
        if (generation !== this.generation) return;
        this.loading.set(false);
        this.result.set(null);
        this.error.set(messageForError(err, this.transloco));
      },
    });
  }
}
