import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideCopy, lucideListChecks } from '@ng-icons/lucide';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { DiscoveryApiService } from '../../data/discovery-api.service';
import { problemCode } from '../../data/duplicate-error';
import { testCaseAsText } from '../../data/test-cases';
import { StoryTestCasesResponse, TestCaseResponse } from '../../data/test-cases.models';
import { ToastService } from '../../../../shared/toast/toast.service';
import { HlmButton, HlmIcon, HlmSpinner } from '../../../../shared/ui';

/**
 * "Casos de prueba" (F6), in the story detail: one test case per acceptance criterion, derived by rules (no AI)
 * with its preconditions, steps and expected result, as a starting point the team reviews. The section is closed
 * until opened; once open it is read again when `refreshKey` changes (the criteria were edited). A story without
 * criteria says that criteria must be added first.
 */
@Component({
  selector: 'app-story-test-cases',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoPipe, HlmButton, HlmIcon, HlmSpinner],
  viewProviders: [provideIcons({ lucideChevronDown, lucideCopy, lucideListChecks })],
  template: `
    <section
      class="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5"
      data-testid="story-test-cases"
    >
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="flex items-center gap-2 text-base font-semibold">
            <hlm-icon name="lucideListChecks" size="16px" aria-hidden="true" />
            {{ 'testCases.title' | transloco }}
            @if (data(); as result) {
              <span class="text-sm font-normal text-muted-foreground tabular-nums">{{
                result.items.length
              }}</span>
            }
          </h2>
          <p class="mt-0.5 text-xs text-muted-foreground">{{ 'testCases.hint' | transloco }}</p>
        </div>
        <button
          hlmBtn
          size="sm"
          variant="outline"
          type="button"
          [attr.aria-expanded]="opened()"
          (click)="toggle()"
          data-testid="test-cases-toggle"
        >
          <hlm-icon
            name="lucideChevronDown"
            size="14px"
            class="transition-transform"
            [class.rotate-180]="opened()"
            aria-hidden="true"
          />
          {{ (opened() ? 'testCases.hide' : 'testCases.show') | transloco }}
        </button>
      </div>

      @if (opened()) {
        @switch (state()) {
          @case ('loading') {
            <div class="grid place-items-center py-4" data-testid="test-cases-loading">
              <hlm-spinner class="h-5 w-5" />
            </div>
          }
          @case ('empty') {
            <p
              class="rounded-xl border border-dashed border-border px-3 py-4 text-sm text-muted-foreground"
              data-testid="test-cases-empty"
            >
              {{ 'testCases.empty' | transloco }}
            </p>
          }
          @case ('error') {
            <div
              class="flex flex-wrap items-center gap-3"
              role="alert"
              data-testid="test-cases-error"
            >
              <p class="text-sm text-destructive">{{ 'testCases.loadError' | transloco }}</p>
              <button hlmBtn size="sm" variant="outline" type="button" (click)="load()">
                {{ 'discovery.retry' | transloco }}
              </button>
            </div>
          }
          @default {
            @if (data(); as result) {
              <ol class="flex flex-col gap-3" data-testid="test-cases-list">
                @for (testCase of result.items; track testCase.criterionId) {
                  <li
                    class="flex flex-col gap-2.5 rounded-xl border border-border bg-background/40 p-3.5"
                    data-testid="test-case"
                  >
                    <div class="flex items-start justify-between gap-2">
                      <h3 class="text-sm font-semibold" data-testid="test-case-title">
                        {{ testCase.number }}. {{ testCase.title }}
                      </h3>
                      <button
                        hlmBtn
                        size="sm"
                        variant="ghost"
                        type="button"
                        (click)="copy(testCase)"
                        [attr.aria-label]="'testCases.copy' | transloco"
                        data-testid="test-case-copy"
                      >
                        <hlm-icon name="lucideCopy" size="14px" aria-hidden="true" />
                      </button>
                    </div>
                    <div>
                      <p class="text-xs font-medium text-muted-foreground">
                        {{ 'testCases.preconditions' | transloco }}
                      </p>
                      <ul class="mt-1 list-disc pl-5 text-sm" data-testid="test-case-preconditions">
                        @for (item of testCase.preconditions; track $index) {
                          <li>{{ item }}</li>
                        }
                      </ul>
                    </div>
                    <div>
                      <p class="text-xs font-medium text-muted-foreground">
                        {{ 'testCases.steps' | transloco }}
                      </p>
                      <ol class="mt-1 list-decimal pl-5 text-sm" data-testid="test-case-steps">
                        @for (item of testCase.steps; track $index) {
                          <li>{{ item }}</li>
                        }
                      </ol>
                    </div>
                    <div>
                      <p class="text-xs font-medium text-muted-foreground">
                        {{ 'testCases.expected' | transloco }}
                      </p>
                      <p class="mt-1 text-sm" data-testid="test-case-expected">
                        {{ testCase.expectedResult }}
                      </p>
                    </div>
                  </li>
                }
              </ol>
            }
          }
        }
      }
    </section>
  `,
})
export class StoryTestCases {
  private readonly api = inject(DiscoveryApiService);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  readonly projectId = input.required<string>();
  readonly storyId = input.required<string>();
  /** Changes whenever the story's criteria change; an open section reads the cases again. */
  readonly refreshKey = input(0);

  protected readonly opened = signal(false);
  protected readonly state = signal<'idle' | 'loading' | 'ready' | 'empty' | 'error'>('idle');
  protected readonly data = signal<StoryTestCasesResponse | null>(null);

  constructor() {
    effect(() => {
      this.refreshKey();
      this.storyId();
      untracked(() => {
        if (this.opened()) this.load();
      });
    });
  }

  protected toggle(): void {
    const next = !this.opened();
    this.opened.set(next);
    if (next) this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.api.getStoryTestCases(this.projectId(), this.storyId()).subscribe({
      next: (result) => {
        this.data.set(result);
        this.state.set('ready');
      },
      error: (err: unknown) => {
        this.data.set(null);
        this.state.set(problemCode(err) === 'STORY_WITHOUT_CRITERIA' ? 'empty' : 'error');
      },
    });
  }

  protected copy(testCase: TestCaseResponse): void {
    const text = testCaseAsText(testCase, {
      preconditions: this.transloco.translate('testCases.preconditions'),
      steps: this.transloco.translate('testCases.steps'),
      expected: this.transloco.translate('testCases.expected'),
    });
    navigator.clipboard.writeText(text).then(
      () => this.toast.success(this.transloco.translate('testCases.copied')),
      () => this.toast.error(this.transloco.translate('testCases.copyFailed')),
    );
  }
}
