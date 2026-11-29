/**
 * Centralized browser storage wrapper for Phase 1 frontend demo persistence.
 * Components MUST NOT access localStorage directly; all persistence passes
 * through this utility and `src/services/demo/` so Phase 2 can replace it cleanly
 * with FastAPI + PostgreSQL Axios calls.
 */
const STORAGE_PREFIX = 'strandpath_xai_v1_';

export const storageService = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${key}`);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
    } catch {
      // Gracefully ignore storage quota errors in prototype mode
    }
  },

  remove(key: string): void {
    try {
      localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
    } catch {
      // Ignore
    }
  },

  clearAllDemoState(): void {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore
    }
  },
};
