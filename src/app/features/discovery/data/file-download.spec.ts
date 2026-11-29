import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { filenameFromDisposition, readBlobError } from './file-download';

describe('file download rules', () => {
  it('takes the file name from Content-Disposition, preferring the UTF-8 form', () => {
    expect(filenameFromDisposition(`attachment; filename="a-20261129.csv"`, 'x.csv')).toBe(
      'a-20261129.csv',
    );
    expect(
      filenameFromDisposition(
        `attachment; filename="plain.md"; filename*=UTF-8''casos-%C3%B1and%C3%BA.md`,
        'x.md',
      ),
    ).toBe('casos-ñandú.md');
  });

  it('falls back when the header says none or something unusable', () => {
    expect(filenameFromDisposition(null, 'x.csv')).toBe('x.csv');
    expect(filenameFromDisposition('attachment', 'x.csv')).toBe('x.csv');
    expect(filenameFromDisposition(`attachment; filename*=UTF-8''%E0%A4%A`, 'x.csv')).toBe('x.csv');
  });

  it('never lets the server name carry a path', () => {
    expect(
      filenameFromDisposition(`attachment; filename="../../etc/passwd"`, 'x.csv'),
    ).not.toContain('/');
  });

  it('reads an error that arrived as a blob back into a normal HTTP error', async () => {
    const blob = new Blob([JSON.stringify({ code: 'STORY_WITHOUT_CRITERIA' })], {
      type: 'application/json',
    });
    const err = new HttpErrorResponse({ error: blob, status: 422, headers: new HttpHeaders() });

    const result = await new Promise<HttpErrorResponse>((resolve) =>
      readBlobError(err).subscribe({ error: (e: HttpErrorResponse) => resolve(e) }),
    );

    expect(result.status).toBe(422);
    expect((result.error as { code: string }).code).toBe('STORY_WITHOUT_CRITERIA');
  });

  it('keeps an error that is not a blob as it is, and a blob that is not JSON as an empty body', async () => {
    const plain = new HttpErrorResponse({ error: { code: 'X' }, status: 500 });
    const kept = await new Promise<unknown>((resolve) =>
      readBlobError(plain).subscribe({ error: (e: unknown) => resolve(e) }),
    );
    expect(kept).toBe(plain);

    const html = new HttpErrorResponse({ error: new Blob(['<html>']), status: 502 });
    const parsed = await new Promise<HttpErrorResponse>((resolve) =>
      readBlobError(html).subscribe({ error: (e: HttpErrorResponse) => resolve(e) }),
    );
    expect(parsed.status).toBe(502);
    expect(parsed.error).toBeNull();
  });
});
