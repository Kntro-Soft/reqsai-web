import { HttpErrorResponse } from '@angular/common/http';
import { Observable, from, switchMap, throwError } from 'rxjs';
import { RequirementsDocumentFormat } from './requirements-document.models';

/**
 * Pure rules for exporting the requirements document (F1): the language of the document, the name of the file
 * and how an error that arrives as a blob is read. Kept free of components so they are unit-testable.
 */

/** The document's language for the interface language in use: English for `en*`, Spanish otherwise. */
export function documentLanguage(lang: string | null | undefined): 'es' | 'en' {
  return lang?.toLowerCase().startsWith('en') ? 'en' : 'es';
}

/**
 * The file name the server suggests in `Content-Disposition` (the `filename*=UTF-8''...` form first, then the plain
 * one); when it says none, `requisitos.<format>`.
 */
export function documentFilename(
  contentDisposition: string | null | undefined,
  format: RequirementsDocumentFormat,
): string {
  const fallback = `requisitos.${format}`;
  if (!contentDisposition) return fallback;
  const encoded = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(contentDisposition);
  if (encoded) {
    try {
      return sanitizeFilename(decodeURIComponent(encoded[1].trim()), fallback);
    } catch {
      // fall through to the plain form
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(contentDisposition);
  return plain ? sanitizeFilename(plain[1].trim(), fallback) : fallback;
}

/** A name safe to hand to the browser: no path separators or control characters. */
function sanitizeFilename(name: string, fallback: string): string {
  // eslint-disable-next-line no-control-regex
  const clean = name.replace(/[\\/\u0000-\u001f]+/g, '_').trim();
  return clean.length > 0 ? clean : fallback;
}

/**
 * A failed download answers its ProblemDetail as a blob (the request asked for a file): read it back into a plain
 * `HttpErrorResponse` so the usual error messages (`errors.<code>`) apply.
 */
export function readBlobError(err: unknown): Observable<never> {
  if (!(err instanceof HttpErrorResponse) || !(err.error instanceof Blob)) {
    return throwError(() => err);
  }
  return from(err.error.text()).pipe(
    switchMap((text) => {
      let body: unknown = null;
      try {
        body = JSON.parse(text);
      } catch {
        body = null;
      }
      return throwError(
        () =>
          new HttpErrorResponse({
            error: body,
            status: err.status,
            statusText: err.statusText,
            url: err.url ?? undefined,
            headers: err.headers,
          }),
      );
    }),
  );
}

/** Hands a file to the browser as a download. */
export function saveFile(file: { blob: Blob; filename: string }): void {
  const url = URL.createObjectURL(file.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
