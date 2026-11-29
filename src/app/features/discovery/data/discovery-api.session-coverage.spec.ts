import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DiscoveryApiService } from './discovery-api.service';
import { SessionCoverageResponse } from './session-coverage.models';

/** Session coverage (F4): what of a finished meeting no story covers, and a story from a gap. */
describe('DiscoveryApiService session coverage', () => {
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

  it('GETs the coverage of a session of the project', () => {
    let result: SessionCoverageResponse | undefined;
    api.getSessionCoverage('proj-1', 'sess-1').subscribe((c) => (result = c));

    const req = http.expectOne('/api/projects/proj-1/sessions/sess-1/coverage');
    expect(req.request.method).toBe('GET');
    req.flush({
      coveragePercent: 50,
      relevantSegments: 2,
      coveredSegments: 1,
      uncovered: [{ sequence: 2, startMs: 4000, endMs: 6000, speaker: null, text: 'Hola mundo' }],
    });

    expect(result?.coveragePercent).toBe(50);
    expect(result?.uncovered[0].sequence).toBe(2);
  });

  it('POSTs, without body, to generate a story from one segment', () => {
    let count = -1;
    api.generateStoryFromSegment('proj-1', 'sess-1', 2).subscribe((s) => (count = s.length));

    const req = http.expectOne('/api/projects/proj-1/sessions/sess-1/coverage/segments/2/story');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeNull();
    req.flush([]);

    expect(count).toBe(0);
  });
});
