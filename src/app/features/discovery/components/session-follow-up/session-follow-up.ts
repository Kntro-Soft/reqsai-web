import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';
import { provideIcons } from '@ng-icons/core';
import { lucideCircleAlert, lucideCopy, lucideDownload, lucideRefreshCw } from '@ng-icons/lucide';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { DiscoveryApiService } from '../../data/discovery-api.service';
import { SessionFollowUpResponse, FollowUpPoint } from '../../data/session-follow-up.models';
import {
  followUpFilename,
  followUpLanguage,
  followUpMarkdown,
  pointsWithEvidence,
  saveMarkdown,
} from '../../data/session-follow-up';
import { Modal } from '../../../../shared/components/modal/modal';
import { ToastService } from '../../../../shared/toast/toast.service';
import { messageForError } from '../../../../core/errors/error-message';
import { HlmButton, HlmIcon, HlmSpinner } from '../../../../shared/ui';

/**
 * "Seguimiento" (F5): the follow-up of a meeting for the client. The AI writes, from the transcript, a summary, what
 * was agreed and the questions still open, in the language of the session; the analyst reads it in an editable text,
 * checks the fragments of the transcript each point rests on, edits it and copies it or downloads it as Markdown. The
 * system sends nothing. Opening the dialog writes the follow-up once per session (it spends AI allowance), and
 * "Generar de nuevo" asks again, which replaces the text.
 */
@Component({
  selector: 'app-session-follow-up',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Modal, TranslocoPipe, HlmButton, HlmIcon, HlmSpinner],
  viewProviders: [provideIcons({ lucideCircleAlert, lucideCopy, lucideDownload, lucideRefreshCw })],
  template: `
    <app-modal [(open)]="open" size="lg">
      <span modalTitle>{{ 'followUp.title' | transloco }}</span>
      <div class="flex flex-col gap-3" data-testid="follow-up-dialog">
        @if (loading()) {
          <div class="grid place-items-center py-8" data-testid="follow-up-loading">
            <hlm-spinner class="h-5 w-5" />
          </div>
        } @else if (error(); as message) {
          <p
            class="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
            data-testid="follow-up-error"
          >
            <hlm-icon
              name="lucideCircleAlert"
              size="16px"
              class="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            {{ message }}
          </p>
        } @else if (result()) {
          <p class="text-xs text-muted-foreground">{{ 'followUp.hint' | transloco }}</p>
          <textarea
            class="min-h-72 w-full resize-y rounded-md border border-input bg-background p-3 font-mono text-sm leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            [value]="text()"
            (input)="text.set($any($event.target).value)"
            [attr.aria-label]="'followUp.textLabel' | transloco"
            spellcheck="true"
            data-testid="follow-up-text"
          ></textarea>

          @if (sources().length > 0) {
            <details
              class="rounded-lg border border-border px-3 py-2"
              data-testid="follow-up-sources"
            >
              <summary class="cursor-pointer text-xs font-medium text-muted-foreground">
                {{ 'followUp.sources' | transloco: { count: sources().length } }}
              </summary>
              <ul class="mt-2 flex flex-col gap-2">
                @for (point of sources(); track $index) {
                  <li class="text-xs" data-testid="follow-up-source">
                    <span class="font-medium text-foreground">{{ point.text }}</span>
                    <q class="mt-0.5 block text-muted-foreground">{{ point.evidence }}</q>
                  </li>
                }
              </ul>
            </details>
          }
        }
      </div>

      <button
        modalFooter
        hlmBtn
        variant="ghost"
        size="sm"
        type="button"
        [disabled]="loading()"
        (click)="generate()"
        data-testid="follow-up-regenerate"
      >
        <hlm-icon name="lucideRefreshCw" size="14px" aria-hidden="true" />
        {{ 'followUp.regenerate' | transloco }}
      </button>
      <button
        modalFooter
        hlmBtn
        variant="outline"
        size="sm"
        type="button"
        [disabled]="!hasText()"
        (click)="copy()"
        data-testid="follow-up-copy"
      >
        <hlm-icon name="lucideCopy" size="14px" aria-hidden="true" />
        {{ 'followUp.copy' | transloco }}
      </button>
      <button
        modalFooter
        hlmBtn
        size="sm"
        type="button"
        [disabled]="!hasText()"
        (click)="download()"
        data-testid="follow-up-download"
      >
        <hlm-icon name="lucideDownload" size="14px" aria-hidden="true" />
        {{ 'followUp.download' | transloco }}
      </button>
    </app-modal>
  `,
})
export class SessionFollowUp {
  private readonly api = inject(DiscoveryApiService);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  readonly projectId = input.required<string>();
  readonly sessionId = input.required<string>();
  /** The session's title, for the heading and the file name. */
  readonly sessionTitle = input<string | null>(null);
  readonly open = model(false);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<SessionFollowUpResponse | null>(null);
  /** The follow-up as the analyst edits it. */
  protected readonly text = signal('');
  protected readonly sources = signal<FollowUpPoint[]>([]);

  /** The session the current text was written for, so reopening the dialog does not spend allowance again. */
  private loadedFor: string | null = null;
  /** A request in flight when the session changes must not land on the new one. */
  private generation = 0;

  constructor() {
    effect(() => {
      const isOpen = this.open();
      const session = this.sessionId();
      untracked(() => {
        if (!isOpen) return;
        if (this.loadedFor !== session) this.generate();
      });
    });
  }

  protected hasText(): boolean {
    return this.result() !== null && this.text().trim().length > 0;
  }

  protected generate(): void {
    if (this.loading()) return;
    const generation = ++this.generation;
    const session = this.sessionId();
    this.loading.set(true);
    this.error.set(null);
    this.loadedFor = session;
    this.api.getSessionFollowUp(this.projectId(), session).subscribe({
      next: (followUp) => {
        if (generation !== this.generation) return;
        this.loading.set(false);
        this.result.set(followUp);
        this.text.set(followUpMarkdown(followUp, this.sessionTitle()));
        this.sources.set(pointsWithEvidence(followUp));
      },
      error: (err: unknown) => {
        if (generation !== this.generation) return;
        this.loading.set(false);
        this.result.set(null);
        this.loadedFor = null;
        this.error.set(messageForError(err, this.transloco));
      },
    });
  }

  protected copy(): void {
    navigator.clipboard.writeText(this.text()).then(
      () => this.toast.success(this.transloco.translate('followUp.copied')),
      () => this.toast.error(this.transloco.translate('followUp.copyFailed')),
    );
  }

  protected download(): void {
    const language = followUpLanguage(this.result()?.language);
    saveMarkdown(this.text(), followUpFilename(this.sessionTitle(), new Date(), language));
    this.toast.success(this.transloco.translate('followUp.downloaded'));
  }
}
