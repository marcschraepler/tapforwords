import { STORAGE_KEYS } from '../constants';

// sessionStorage: the bottom bar loads new pages; the draft expires on closing.
export function retrieveDraft(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.DRAFT);
  } catch {
    return null;
  }
}

export function rememberDraft(value: string): void {
  try {
    sessionStorage.setItem(STORAGE_KEYS.DRAFT, value);
  } catch {
    /* private mode or full */
  }
}
