import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DiscoveryApiService } from './discovery-api.service';
import { StoryEstimateResponse } from './story-estimation.models';

/** Story estimation (F2): POST .../stories/{id}/estimate answering the AI's suggested points. */
describe('DiscoveryApiService story estimation', () => {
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

  it('POSTs, without body, to estimate a story of the project', () => {
    let result: StoryEstimateResponse | undefined;
    api.estimateStory('proj-1', 'story-9').subscribe((e) => (result = e));

    const req = http.expectOne('/api/projects/proj-1/stories/story-9/estimate');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeNull();
    req.flush({
      storyId: 'story-9',
      suggestedPoints: 5,
      reason: 'Parecida a otra',
      confidence: 'MEDIUM',
      similarStories: [{ id: 's-1', title: 'Reservar', points: 5, similarity: 0.82 }],
      splitRecommended: false,
    });

    expect(result?.suggestedPoints).toBe(5);
    expect(result?.similarStories[0].title).toBe('Reservar');
  });
});
