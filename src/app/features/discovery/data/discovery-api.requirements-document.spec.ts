import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DiscoveryApiService } from './discovery-api.service';
import { DownloadedDocument } from './requirements-document.models';

/** Requirements document export (F1): GET .../requirements-document answering a Word or PDF file. */
describe('DiscoveryApiService requirements document', () => {
  let api: DiscoveryApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [DiscoveryApiService, provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(DiscoveryApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('GETs the document as a blob with the format, the sources option and the language', () => {
    let result: DownloadedDocument | undefined;
    api
      .exportRequirementsDocument('proj-1', {
        format: 'pdf',
        template: 'iso29148',
        includeSources: true,
        language: 'en',
      })
      .subscribe((d) => (result = d));

    const req = http.expectOne(
      (r) => r.url === '/api/projects/proj-1/requirements-document' && r.method === 'GET',
    );
    expect(req.request.responseType).toBe('blob');
    expect(req.request.params.get('format')).toBe('pdf');
    expect(req.request.params.get('template')).toBe('iso29148');
    expect(req.request.params.get('includeSources')).toBe('true');
    expect(req.request.params.get('language')).toBe('en');
    req.flush(new Blob(['%PDF-']), {
      headers: { 'Content-Disposition': `attachment; filename="requisitos-p-20261129.pdf"` },
    });

    expect(result?.filename).toBe('requisitos-p-20261129.pdf');
    expect(result?.blob.size).toBe(5);
  });

  it('turns a 422 problem sent as a blob into an error that carries its code', () => {
    let error: { status: number; error: { code: string } } | undefined;
    api
      .exportRequirementsDocument('proj-1', {
        format: 'docx',
        template: 'standard',
        includeSources: false,
        language: 'es',
      })
      .subscribe({ error: (e) => (error = e) });

    http
      .expectOne((r) => r.url === '/api/projects/proj-1/requirements-document')
      .flush(
        new Blob([JSON.stringify({ code: 'NO_APPROVED_STORIES' })], { type: 'application/json' }),
        {
          status: 422,
          statusText: 'Unprocessable',
        },
      );

    return new Promise<void>((resolve) =>
      setTimeout(() => {
        expect(error?.status).toBe(422);
        expect(error?.error.code).toBe('NO_APPROVED_STORIES');
        resolve();
      }, 20),
    );
  });
});
