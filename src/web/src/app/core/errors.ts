import { HttpErrorResponse } from '@angular/common/http';

/** Extracts a readable message from an API problem-details response. */
export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Cannot reach the server.';
    if (error.status === 429) return 'Too many attempts. Please wait a minute and try again.';
    const body = error.error as { detail?: string; title?: string } | null;
    return body?.detail || body?.title || fallback;
  }
  return fallback;
}
