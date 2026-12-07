import { describe, expect, it } from "vitest";
import {
  clearJob,
  jobStorageKey,
  loadJob,
  saveJob,
  MAX_AGE_MS,
} from "./jobStorage";

function memoryStorage(): Pick<Storage, "getItem" | "setItem" | "removeItem"> & {
  data: Map<string, string>;
} {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
  };
}

const ID = "0123456789abcdef";

describe("job storage", () => {
  it("round-trips a job id per track", () => {
    const storage = memoryStorage();
    saveJob(1, ID, storage, 1000);
    expect(loadJob(1, storage, 2000)).toEqual({ jobId: ID, savedAt: 1000 });
    expect(loadJob(2, storage, 2000)).toBeNull();
    expect(storage.data.has(jobStorageKey(1))).toBe(true);
  });

  it("expires entries after the re-attach window", () => {
    const storage = memoryStorage();
    saveJob(2, ID, storage, 0);
    expect(loadJob(2, storage, MAX_AGE_MS + 1)).toBeNull();
    expect(storage.data.size).toBe(0);
  });

  it("rejects malformed ids and clears them", () => {
    const storage = memoryStorage();
    storage.setItem(jobStorageKey(1), JSON.stringify({ jobId: "not-an-id", savedAt: 5 }));
    expect(loadJob(1, storage, 10)).toBeNull();
    expect(storage.data.size).toBe(0);
  });

  it("ignores corrupt JSON", () => {
    const storage = memoryStorage();
    storage.setItem(jobStorageKey(1), "{nope");
    expect(loadJob(1, storage, 10)).toBeNull();
  });

  it("clears a stored job", () => {
    const storage = memoryStorage();
    saveJob(1, ID, storage, 1000);
    clearJob(1, storage);
    expect(loadJob(1, storage, 2000)).toBeNull();
  });

  it("survives storage that throws", () => {
    const storage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(() => saveJob(1, ID, storage, 1)).not.toThrow();
    expect(loadJob(1, storage, 2)).toBeNull();
    expect(() => clearJob(1, storage)).not.toThrow();
  });
});
