import { HttpErrorResponse } from '@angular/common/http';
import { Observable, from, switchMap, throwError } from 'rxjs';

/** A file the API answered, ready to be saved. */
export interface DownloadedFile {
  blob: Blob;
  filename: string;
}

/**
 * The file name the server suggests in `Content-Disposition` (the `filename*=UTF-8''...` form first, then the plain
 * one); `fallback` when it says none or something unusable. Never carries a path.
 */
export function filenameFromDisposition(
  contentDisposition: string | null | undefined,
  fallback: string,
): string {
  if (!contentDisposition) return fallback;
  const encoded = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(contentDisposition);
  if (encoded) {
    try {
      return cleanFilename(decodeURIComponent(encoded[1].trim()), fallback);
    } catch {
      // fall through to the plain form
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(contentDisposition);
  return plain ? cleanFilename(plain[1].trim(), fallback) : fallback;
}

function cleanFilename(name: string, fallback: string): string {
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
export function saveFile(file: DownloadedFile): void {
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
