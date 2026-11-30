import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastService } from '../../../../shared/toast/toast.service';
import { ExportRequirementsDocument } from './export-requirements-document';

const EN = {
  common: { cancel: 'Cancel', close: 'Close' },
  errors: {
    generic: 'Something went wrong.',
    NO_APPROVED_STORIES: 'No approved stories yet.',
  },
  requirementsDocument: {
    title: 'Export requirements document',
    description: 'Download the approved stories.',
    format: 'Format',
    docx: 'Word (.docx)',
    docxHint: 'Editable.',
    pdf: 'PDF',
    pdfHint: 'Ready to share.',
    template: 'Layout',
    template_standard: 'Standard',
    template_standardHint: 'Cover and stories.',
    template_iso29148: 'ISO/IEC/IEEE 29148',
    template_iso29148Hint: 'Numbered sections.',
    sources: 'Include the meeting origin',
    sourcesHint: 'Adds quotes.',
    export: 'Export',
    exporting: 'Generating…',
    done: 'The document was downloaded.',
  },
};

describe('ExportRequirementsDocument', () => {
  let fixture: ComponentFixture<ExportRequirementsDocument>;
  let http: HttpTestingController;
  let toast: ToastService;
  let el: HTMLElement;

  const byId = (id: string): HTMLElement | null => el.querySelector(`[data-testid="${id}"]`);
  const submit = (): void => {
    (byId('export-submit') as HTMLButtonElement).click();
    fixture.detectChanges();
  };
  const exportRequest = () =>
    http.expectOne((r) => r.url === '/api/projects/proj-1/requirements-document');

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        ExportRequirementsDocument,
        TranslocoTestingModule.forRoot({
          langs: { en: EN },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
          preloadLangs: true,
        }),
      ],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    toast = TestBed.inject(ToastService);
    fixture = TestBed.createComponent(ExportRequirementsDocument);
    fixture.componentRef.setInput('projectId', 'proj-1');
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
    URL.createObjectURL = vi.fn(() => 'blob:fake');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => http.verify());

  it('shows the layouts, with the standard one chosen', () => {
    expect(byId('export-template')).not.toBeNull();
    expect((byId('export-template-standard') as HTMLInputElement).checked).toBe(true);
    expect((byId('export-template-iso29148') as HTMLInputElement).checked).toBe(false);
    expect(byId('export-template')!.textContent).toContain('ISO/IEC/IEEE 29148');
  });

  it('Given the standard layout, when Export is pressed, then it asks for template=standard', () => {
    submit();

    const req = exportRequest();
    expect(req.request.params.get('template')).toBe('standard');
    req.flush(new Blob(['x']));
  });

  it('Given the ISO layout, when Export is pressed, then it asks for template=iso29148', () => {
    (byId('export-template-iso29148') as HTMLInputElement).click();
    fixture.detectChanges();
    expect((byId('export-template-standard') as HTMLInputElement).checked).toBe(false);

    submit();

    const req = exportRequest();
    expect(req.request.params.get('template')).toBe('iso29148');
    expect(req.request.params.get('format')).toBe('docx');
    req.flush(new Blob(['x']));
  });

  it('shows the formats, with Word chosen, and the sources option off', () => {
    expect(byId('export-document')).not.toBeNull();
    expect((byId('export-format-docx') as HTMLInputElement).checked).toBe(true);
    expect((byId('export-format-pdf') as HTMLInputElement).checked).toBe(false);
    expect((byId('export-sources') as HTMLInputElement).checked).toBe(false);
  });

  it('Given the PDF and the origin option, when Export is pressed, then it asks for that and shows the loading state', () => {
    (byId('export-format-pdf') as HTMLInputElement).click();
    (byId('export-sources') as HTMLInputElement).click();
    fixture.detectChanges();

    submit();

    const req = exportRequest();
    expect(req.request.params.get('format')).toBe('pdf');
    expect(req.request.params.get('includeSources')).toBe('true');
    expect(req.request.params.get('language')).toBe('en');
    expect(byId('export-busy')).not.toBeNull();
    expect((byId('export-submit') as HTMLButtonElement).disabled).toBe(true);
    req.flush(new Blob(['%PDF-']));
  });

  it('downloads the file, says so and closes the dialog when it succeeds', () => {
    submit();
    exportRequest().flush(new Blob(['PK']), {
      headers: { 'Content-Disposition': `attachment; filename="requisitos-p-20261129.docx"` },
    });
    fixture.detectChanges();

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(toast.toasts().at(-1)?.message).toBe('The document was downloaded.');
    expect(byId('export-document')).toBeNull();
  });

  it('Given a project without approved stories, when Export is pressed, then the dialog says so and nothing is downloaded', async () => {
    submit();
    exportRequest().flush(
      new Blob([JSON.stringify({ code: 'NO_APPROVED_STORIES' })], { type: 'application/json' }),
      { status: 422, statusText: 'Unprocessable' },
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
    fixture.detectChanges();

    expect(byId('export-error')?.textContent).toContain('No approved stories yet.');
    expect(byId('export-document')).not.toBeNull();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect((byId('export-submit') as HTMLButtonElement).disabled).toBe(false);
  });

  it('shows a generic message for any other failure', async () => {
    submit();
    exportRequest().flush(new Blob(['boom']), { status: 500, statusText: 'Server Error' });
    await new Promise((resolve) => setTimeout(resolve, 20));
    fixture.detectChanges();

    expect(byId('export-error')?.textContent).toContain('Something went wrong.');
  });

  it('does not send a second request while one is running', () => {
    submit();
    submit();

    exportRequest().flush(new Blob(['PK']));
  });
});
