// localStorage can be unavailable (private mode, blocked site data) or hold garbage from an older version.
// Every read falls back to a default instead of crashing the app.

const PREFIX = "hirify:";

export function readJson<T>(key: string, fallback: T, isValid: (value: unknown) => value is T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    const value: unknown = JSON.parse(raw);
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

// Returns false when the browser refused to save, so the caller can tell the person.
export function writeJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // Nothing to do: storage is unavailable, so there is nothing stored either.
  }
}
