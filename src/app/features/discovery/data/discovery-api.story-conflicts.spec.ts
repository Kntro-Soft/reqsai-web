import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DiscoveryApiService } from './discovery-api.service';
import { StoryConflictsResponse } from './story-conflicts.models';

/** Story conflicts (F3): POST .../stories/{id}/conflicts comparing a story with the ones like it. */
describe('DiscoveryApiService story conflicts', () => {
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

  it('POSTs, without body, to review a story of the project', () => {
    let result: StoryConflictsResponse | undefined;
    api.detectStoryConflicts('proj-1', 'story-9').subscribe((r) => (result = r));

    const req = http.expectOne('/api/projects/proj-1/stories/story-9/conflicts');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeNull();
    req.flush({
      storyId: 'story-9',
      compared: 1,
      items: [
        {
          storyId: 's-2',
          title: 'Cancelar hasta 24 horas antes',
          relation: 'CONTRADICTORIA',
          explanation: 'Chocan los plazos.',
          similarity: 0.88,
        },
      ],
    });

    expect(result?.compared).toBe(1);
    expect(result?.items[0].relation).toBe('CONTRADICTORIA');
  });
});
