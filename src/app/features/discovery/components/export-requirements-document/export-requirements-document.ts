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
import { lucideCircleAlert, lucideFileDown } from '@ng-icons/lucide';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { DiscoveryApiService } from '../../data/discovery-api.service';
import {
  RequirementsDocumentFormat,
  RequirementsDocumentTemplate,
} from '../../data/requirements-document.models';
import { documentLanguage, saveFile } from '../../data/requirements-document';
import { Modal } from '../../../../shared/components/modal/modal';
import { ToastService } from '../../../../shared/toast/toast.service';
import { messageForError } from '../../../../core/errors/error-message';
import { HlmButton, HlmIcon, HlmSpinner } from '../../../../shared/ui';

/**
 * "Exportar documento" (F1): the approved stories of the project as a requirements document in Word or PDF. The
 * analyst picks the format, the layout (the standard one or the sections of ISO/IEC/IEEE 29148) and whether each story carries the quotes of the meetings it comes from; while the file
 * is made the button shows a spinner, and on success the browser downloads it and the dialog closes. A project
 * without approved stories, or any other failure, is explained in the dialog and nothing is downloaded.
 */
@Component({
  selector: 'app-export-requirements-document',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Modal, TranslocoPipe, HlmButton, HlmIcon, HlmSpinner],
  viewProviders: [provideIcons({ lucideCircleAlert, lucideFileDown })],
  template: `
    <app-modal [(open)]="open">
      <span modalTitle>{{ 'requirementsDocument.title' | transloco }}</span>
      <div class="flex flex-col gap-4" data-testid="export-document">
        <p class="text-sm text-muted-foreground">
          {{ 'requirementsDocument.description' | transloco }}
        </p>

        <fieldset class="flex flex-col gap-2" data-testid="export-format">
          <legend class="mb-1 text-sm text-foreground">
            {{ 'requirementsDocument.format' | transloco }}
          </legend>
          @for (option of formats; track option) {
            <label
              class="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border p-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
            >
              <input
                type="radio"
                name="export-format"
                class="mt-1"
                [checked]="format() === option"
                [disabled]="busy()"
                (change)="format.set(option)"
                [attr.data-testid]="'export-format-' + option"
              />
              <span class="flex flex-col">
                <span class="font-medium">{{ 'requirementsDocument.' + option | transloco }}</span>
                <span class="text-xs text-muted-foreground">{{
                  'requirementsDocument.' + option + 'Hint' | transloco
                }}</span>
              </span>
            </label>
          }
        </fieldset>

        <fieldset class="flex flex-col gap-2" data-testid="export-template">
          <legend class="mb-1 text-sm text-foreground">
            {{ 'requirementsDocument.template' | transloco }}
          </legend>
          @for (option of templates; track option) {
            <label
              class="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border p-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
            >
              <input
                type="radio"
                name="export-template"
                class="mt-1"
                [checked]="template() === option"
                [disabled]="busy()"
                (change)="template.set(option)"
                [attr.data-testid]="'export-template-' + option"
              />
              <span class="flex flex-col">
                <span class="font-medium">{{
                  'requirementsDocument.template_' + option | transloco
                }}</span>
                <span class="text-xs text-muted-foreground">{{
                  'requirementsDocument.template_' + option + 'Hint' | transloco
                }}</span>
              </span>
            </label>
          }
        </fieldset>

        <label class="flex w-fit cursor-pointer items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            class="mt-0.5 size-4 shrink-0 accent-primary"
            [checked]="includeSources()"
            [disabled]="busy()"
            (change)="includeSources.set($any($event.target).checked)"
            data-testid="export-sources"
          />
          <span class="flex flex-col gap-0.5">
            <span class="font-medium">{{ 'requirementsDocument.sources' | transloco }}</span>
            <span class="text-xs text-muted-foreground">{{
              'requirementsDocument.sourcesHint' | transloco
            }}</span>
          </span>
        </label>

        @if (error(); as message) {
          <p
            class="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
            data-testid="export-error"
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
        data-testid="export-cancel"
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
        data-testid="export-submit"
      >
        @if (busy()) {
          <hlm-spinner class="h-4 w-4" data-testid="export-busy" />
          {{ 'requirementsDocument.exporting' | transloco }}
        } @else {
          <hlm-icon name="lucideFileDown" size="15px" aria-hidden="true" />
          {{ 'requirementsDocument.export' | transloco }}
        }
      </button>
    </app-modal>
  `,
})
export class ExportRequirementsDocument {
  private readonly api = inject(DiscoveryApiService);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  readonly projectId = input.required<string>();
  readonly open = model(false);

  protected readonly formats: RequirementsDocumentFormat[] = ['docx', 'pdf'];
  protected readonly format = signal<RequirementsDocumentFormat>('docx');
  protected readonly templates: RequirementsDocumentTemplate[] = ['standard', 'iso29148'];
  protected readonly template = signal<RequirementsDocumentTemplate>('standard');
  protected readonly includeSources = signal(false);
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
      .exportRequirementsDocument(this.projectId(), {
        format: this.format(),
        template: this.template(),
        includeSources: this.includeSources(),
        language: documentLanguage(this.transloco.getActiveLang()),
      })
      .subscribe({
        next: (file) => {
          this.busy.set(false);
          saveFile(file);
          this.toast.success(this.transloco.translate('requirementsDocument.done'));
          this.open.set(false);
        },
        error: (err: unknown) => {
          this.busy.set(false);
          this.error.set(messageForError(err, this.transloco));
        },
      });
  }
}
