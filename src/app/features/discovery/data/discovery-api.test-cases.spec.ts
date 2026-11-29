import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DiscoveryApiService } from './discovery-api.service';
import { DownloadedFile } from './file-download';
import { StoryTestCasesResponse } from './test-cases.models';

/** Test cases (F6): the cases of one story and the file of the project's stories. */
describe('DiscoveryApiService test cases', () => {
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

  it('GETs the test cases of a story', () => {
    let result: StoryTestCasesResponse | undefined;
    api.getStoryTestCases('proj-1', 'story-1').subscribe((r) => (result = r));

    const req = http.expectOne('/api/projects/proj-1/stories/story-1/test-cases');
    expect(req.request.method).toBe('GET');
    req.flush({ storyId: 'story-1', storyTitle: 'Reservar', items: [] });

    expect(result?.storyTitle).toBe('Reservar');
  });

  it('GETs the project file as a blob, asking for the approved stories only when so chosen', () => {
    let result: DownloadedFile | undefined;
    api
      .exportTestCases('proj-1', { format: 'csv', scope: 'APPROVED', language: 'es' })
      .subscribe((f) => (result = f));

    const req = http.expectOne((r) => r.url === '/api/projects/proj-1/test-cases');
    expect(req.request.responseType).toBe('blob');
    expect(req.request.params.get('format')).toBe('csv');
    expect(req.request.params.get('status')).toBe('APPROVED');
    expect(req.request.params.get('language')).toBe('es');
    req.flush(new Blob(['a,b']), {
      headers: { 'Content-Disposition': `attachment; filename="casos-de-prueba-p-20261129.csv"` },
    });

    expect(result?.filename).toBe('casos-de-prueba-p-20261129.csv');
  });

  it('does not filter by status when all the stories are chosen', () => {
    api.exportTestCases('proj-1', { format: 'md', scope: 'ALL', language: 'en' }).subscribe();

    const req = http.expectOne((r) => r.url === '/api/projects/proj-1/test-cases');
    expect(req.request.params.has('status')).toBe(false);
    expect(req.request.params.get('format')).toBe('md');
    req.flush(new Blob(['# x']));
  });

  it('turns a 422 problem sent as a blob into an error that carries its code', async () => {
    let error: { status: number; error: { code: string } } | undefined;
    api
      .exportTestCases('proj-1', { format: 'csv', scope: 'ALL', language: 'es' })
      .subscribe({ error: (e) => (error = e) });

    http
      .expectOne((r) => r.url === '/api/projects/proj-1/test-cases')
      .flush(
        new Blob([JSON.stringify({ code: 'STORY_WITHOUT_CRITERIA' })], {
          type: 'application/json',
        }),
        {
          status: 422,
          statusText: 'Unprocessable',
        },
      );
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(error?.status).toBe(422);
    expect(error?.error.code).toBe('STORY_WITHOUT_CRITERIA');
  });
});
