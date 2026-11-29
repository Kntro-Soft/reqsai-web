import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastService } from '../../../../shared/toast/toast.service';
import { ExportTestCases } from './export-test-cases';

const EN = {
  common: { cancel: 'Cancel' },
  errors: {
    generic: 'Something went wrong.',
    STORY_WITHOUT_CRITERIA: 'No story has criteria yet.',
  },
  testCases: {
    export: {
      title: 'Export test cases',
      description: 'Download the cases.',
      format: 'Format',
      csv: 'CSV',
      csvHint: 'One row per case.',
      md: 'Markdown',
      mdHint: 'To read.',
      scope: 'Stories',
      scopeAPPROVED: 'Approved only',
      scopeALL: 'All the stories',
      submit: 'Export',
      exporting: 'Generating…',
      done: 'The test cases were downloaded.',
    },
  },
};

describe('ExportTestCases', () => {
  let fixture: ComponentFixture<ExportTestCases>;
  let http: HttpTestingController;
  let toast: ToastService;
  let el: HTMLElement;

  const byId = (id: string): HTMLElement | null => el.querySelector(`[data-testid="${id}"]`);
  const submit = (): void => {
    (byId('export-tc-submit') as HTMLButtonElement).click();
    fixture.detectChanges();
  };
  const exportRequest = () => http.expectOne((r) => r.url === '/api/projects/proj-1/test-cases');

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        ExportTestCases,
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
    fixture = TestBed.createComponent(ExportTestCases);
    fixture.componentRef.setInput('projectId', 'proj-1');
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
    URL.createObjectURL = vi.fn(() => 'blob:fake');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => http.verify());

  it('starts with CSV and the approved stories chosen', () => {
    expect((byId('export-tc-format-csv') as HTMLInputElement).checked).toBe(true);
    expect((byId('export-tc-format-md') as HTMLInputElement).checked).toBe(false);
    expect((byId('export-tc-scope-APPROVED') as HTMLInputElement).checked).toBe(true);
  });

  it('Given Markdown and all the stories, when Export is pressed, then it asks for that and shows the loading state', () => {
    (byId('export-tc-format-md') as HTMLInputElement).click();
    (byId('export-tc-scope-ALL') as HTMLInputElement).click();
    fixture.detectChanges();

    submit();

    const req = exportRequest();
    expect(req.request.params.get('format')).toBe('md');
    expect(req.request.params.has('status')).toBe(false);
    expect(byId('export-tc-busy')).not.toBeNull();
    expect((byId('export-tc-submit') as HTMLButtonElement).disabled).toBe(true);
    req.flush(new Blob(['# x']));
  });

  it('downloads the file, says so and closes the dialog when it succeeds', () => {
    submit();
    const req = exportRequest();
    expect(req.request.params.get('status')).toBe('APPROVED');
    req.flush(new Blob(['a,b']), {
      headers: { 'Content-Disposition': `attachment; filename="casos-de-prueba-p-20261129.csv"` },
    });
    fixture.detectChanges();

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(toast.toasts().at(-1)?.message).toBe('The test cases were downloaded.');
    expect(byId('export-test-cases')).toBeNull();
  });

  it('when no story has criteria, the dialog says so and nothing is downloaded', async () => {
    submit();
    exportRequest().flush(
      new Blob([JSON.stringify({ code: 'STORY_WITHOUT_CRITERIA' })], { type: 'application/json' }),
      { status: 422, statusText: 'Unprocessable' },
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
    fixture.detectChanges();

    expect(byId('export-tc-error')?.textContent).toContain('No story has criteria yet.');
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect((byId('export-tc-submit') as HTMLButtonElement).disabled).toBe(false);
  });

  it('does not send a second request while one is running', () => {
    submit();
    submit();

    exportRequest().flush(new Blob(['a,b']));
  });
});
