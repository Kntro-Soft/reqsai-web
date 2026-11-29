import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { provideIcons } from '@ng-icons/core';
import { lucideCircleAlert, lucideDownload } from '@ng-icons/lucide';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { DiscoveryApiService } from '../../data/discovery-api.service';
import { saveFile } from '../../data/file-download';
import { exportLanguage } from '../../data/test-cases';
import { TestCasesFormat, TestCasesScope } from '../../data/test-cases.models';
import { Modal } from '../../../../shared/components/modal/modal';
import { ToastService } from '../../../../shared/toast/toast.service';
import { messageForError } from '../../../../core/errors/error-message';
import { HlmButton, HlmIcon, HlmSpinner } from '../../../../shared/ui';

/**
 * "Exportar casos de prueba" (F6), from the stories list: the test cases derived from the acceptance criteria
 * of the project's stories, as a CSV (one row per case with its story, importable into test tools) or a Markdown
 * file, of the approved stories or all of them. While the file is made the button shows a spinner; on success the
 * browser downloads it. When no story has criteria the dialog says so and nothing is downloaded.
 */
@Component({
  selector: 'app-export-test-cases',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Modal, TranslocoPipe, HlmButton, HlmIcon, HlmSpinner],
  viewProviders: [provideIcons({ lucideCircleAlert, lucideDownload })],
  template: `
    <app-modal [(open)]="open">
      <span modalTitle>{{ 'testCases.export.title' | transloco }}</span>
      <div class="flex flex-col gap-4" data-testid="export-test-cases">
        <p class="text-sm text-muted-foreground">
          {{ 'testCases.export.description' | transloco }}
        </p>

        <fieldset class="flex flex-col gap-2" data-testid="export-tc-format">
          <legend class="mb-1 text-sm text-foreground">
            {{ 'testCases.export.format' | transloco }}
          </legend>
          @for (option of formats; track option) {
            <label
              class="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border p-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
            >
              <input
                type="radio"
                name="export-tc-format"
                class="mt-1"
                [checked]="format() === option"
                [disabled]="busy()"
                (change)="format.set(option)"
                [attr.data-testid]="'export-tc-format-' + option"
              />
              <span class="flex flex-col">
                <span class="font-medium">{{ 'testCases.export.' + option | transloco }}</span>
                <span class="text-xs text-muted-foreground">{{
                  'testCases.export.' + option + 'Hint' | transloco
                }}</span>
              </span>
            </label>
          }
        </fieldset>

        <fieldset class="flex flex-col gap-2" data-testid="export-tc-scope">
          <legend class="mb-1 text-sm text-foreground">
            {{ 'testCases.export.scope' | transloco }}
          </legend>
          @for (option of scopes; track option) {
            <label class="flex cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="radio"
                name="export-tc-scope"
                [checked]="scope() === option"
                [disabled]="busy()"
                (change)="scope.set(option)"
                [attr.data-testid]="'export-tc-scope-' + option"
              />
              {{ 'testCases.export.scope' + option | transloco }}
            </label>
          }
        </fieldset>

        @if (error(); as message) {
          <p
            class="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
            data-testid="export-tc-error"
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
      </div>
      <button
        modalFooter
        hlmBtn
        variant="outline"
        size="sm"
        type="button"
        [disabled]="busy()"
        (click)="open.set(false)"
        data-testid="export-tc-cancel"
      >
        {{ 'common.cancel' | transloco }}
      </button>
      <button
        modalFooter
        hlmBtn
        size="sm"
        type="button"
        [disabled]="busy()"
        (click)="export()"
        data-testid="export-tc-submit"
      >
        @if (busy()) {
          <hlm-spinner class="h-4 w-4" data-testid="export-tc-busy" />
          {{ 'testCases.export.exporting' | transloco }}
        } @else {
          <hlm-icon name="lucideDownload" size="15px" aria-hidden="true" />
          {{ 'testCases.export.submit' | transloco }}
        }
      </button>
    </app-modal>
  `,
})
export class ExportTestCases {
  private readonly api = inject(DiscoveryApiService);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  readonly projectId = input.required<string>();
  readonly open = model(false);

  protected readonly formats: TestCasesFormat[] = ['csv', 'md'];
  protected readonly scopes: TestCasesScope[] = ['APPROVED', 'ALL'];
  protected readonly format = signal<TestCasesFormat>('csv');
  protected readonly scope = signal<TestCasesScope>('APPROVED');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    // Each time the dialog opens it starts clean: no leftover error from the last attempt.
    effect(() => {
      if (this.open()) this.error.set(null);
    });
  }

  protected export(): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    this.api
      .exportTestCases(this.projectId(), {
        format: this.format(),
        scope: this.scope(),
        language: exportLanguage(this.transloco.getActiveLang()),
      })
      .subscribe({
        next: (file) => {
          this.busy.set(false);
          saveFile(file);
          this.toast.success(this.transloco.translate('testCases.export.done'));
          this.open.set(false);
        },
        error: (err: unknown) => {
          this.busy.set(false);
          this.error.set(messageForError(err, this.transloco));
        },
      });
  }
}
