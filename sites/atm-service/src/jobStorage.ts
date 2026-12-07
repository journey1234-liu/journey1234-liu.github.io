// Persist the current job id per track so a page refresh can re-attach to a
// running job instead of losing it. The id is random and non-secret; the
// backend keeps the authoritative state.

export interface StoredJob {
  jobId: string;
  savedAt: number;
}

const PREFIX = "atm26-service.job.";
/** Re-attach window: older entries are ignored (and removed). */
export const MAX_AGE_MS = 48 * 60 * 60 * 1000;

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" && window.localStorage
      ? window.localStorage
      : null;
  } catch {
    // Private mode / disabled storage: persistence is simply unavailable.
    return null;
  }
}

export function jobStorageKey(track: 1 | 2): string {
  return `${PREFIX}${track}`;
}

export function saveJob(
  track: 1 | 2,
  jobId: string,
  storage: StorageLike | null = defaultStorage(),
  now: number = Date.now(),
): void {
  if (!storage) return;
  try {
    storage.setItem(jobStorageKey(track), JSON.stringify({ jobId, savedAt: now }));
  } catch {
    // quota / disabled storage: ignore
  }
}

export function loadJob(
  track: 1 | 2,
  storage: StorageLike | null = defaultStorage(),
  now: number = Date.now(),
  maxAgeMs: number = MAX_AGE_MS,
): StoredJob | null {
  if (!storage) return null;
  const key = jobStorageKey(track);
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredJob>;
    if (
      typeof parsed.jobId !== "string" ||
      !/^[a-f0-9]{8,64}$/i.test(parsed.jobId)
    ) {
      storage.removeItem(key);
      return null;
    }
    const savedAt = typeof parsed.savedAt === "number" ? parsed.savedAt : 0;
    if (
      savedAt <= 0 ||
      now - savedAt > maxAgeMs ||
      now - savedAt < -60_000
    ) {
      storage.removeItem(key);
      return null;
    }
    return { jobId: parsed.jobId, savedAt };
  } catch {
    return null;
  }
}

export function clearJob(
  track: 1 | 2,
  storage: StorageLike | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(jobStorageKey(track));
  } catch {
    // ignore
  }
}
