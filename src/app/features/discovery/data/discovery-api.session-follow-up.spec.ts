import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DiscoveryApiService } from './discovery-api.service';
import { SessionFollowUpResponse } from './session-follow-up.models';

/** Session follow-up (F5): POST .../sessions/{id}/follow-up answering the AI's summary and open questions. */
describe('DiscoveryApiService session follow-up', () => {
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

  it('POSTs, without body, to write the follow-up of a session of the project', () => {
    let result: SessionFollowUpResponse | undefined;
    api.getSessionFollowUp('proj-1', 'sess-1').subscribe((r) => (result = r));

    const req = http.expectOne('/api/projects/proj-1/sessions/sess-1/follow-up');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeNull();
    req.flush({
      summary: 'Hablamos de reservas.',
      decisions: [{ text: 'Reservar en línea.', evidence: 'reserve una mesa' }],
      openQuestions: [],
      language: 'es-PE',
    });

    expect(result?.summary).toBe('Hablamos de reservas.');
    expect(result?.decisions[0].evidence).toBe('reserve una mesa');
  });
});
