import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { documentFilename, documentLanguage, readBlobError } from './requirements-document';

describe('requirements document rules', () => {
  it('writes the document in English for an English interface and in Spanish otherwise', () => {
    expect(documentLanguage('en')).toBe('en');
    expect(documentLanguage('en-US')).toBe('en');
    expect(documentLanguage('es')).toBe('es');
    expect(documentLanguage('pt-BR')).toBe('es');
    expect(documentLanguage(null)).toBe('es');
  });

  it('takes the file name from Content-Disposition, preferring the UTF-8 form', () => {
    expect(documentFilename(`attachment; filename="requisitos-x-20261129.docx"`, 'docx')).toBe(
      'requisitos-x-20261129.docx',
    );
    expect(
      documentFilename(
        `attachment; filename="plain.pdf"; filename*=UTF-8''requisitos-%C3%B1and%C3%BA.pdf`,
        'pdf',
      ),
    ).toBe('requisitos-ñandú.pdf');
  });

  it('falls back to a default name when the header says none or something unusable', () => {
    expect(documentFilename(null, 'docx')).toBe('requisitos.docx');
    expect(documentFilename('attachment', 'pdf')).toBe('requisitos.pdf');
    expect(documentFilename(`attachment; filename*=UTF-8''%E0%A4%A`, 'pdf')).toBe('requisitos.pdf');
  });

  it('never lets the server name carry a path', () => {
    expect(documentFilename(`attachment; filename="../../etc/passwd"`, 'docx')).not.toContain('/');
  });

  it('reads an error that arrived as a blob back into a normal HTTP error', async () => {
    const blob = new Blob([JSON.stringify({ code: 'NO_APPROVED_STORIES' })], {
      type: 'application/json',
    });
    const err = new HttpErrorResponse({ error: blob, status: 422, headers: new HttpHeaders() });

    const result = await new Promise<HttpErrorResponse>((resolve) =>
      readBlobError(err).subscribe({ error: (e: HttpErrorResponse) => resolve(e) }),
    );

    expect(result.status).toBe(422);
    expect((result.error as { code: string }).code).toBe('NO_APPROVED_STORIES');
  });

  it('keeps an error that is not a blob, or a body that is not JSON, as it is', async () => {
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
