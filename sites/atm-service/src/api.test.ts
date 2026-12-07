import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, parseJobSnapshot, ServiceApi } from "./api";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("job snapshot parsing", () => {
  it("accepts the queued state and ignores unknown server fields", () => {
    const snapshot = parseJobSnapshot({
      job_id: "job-42",
      track: 2,
      state: "queued",
      created_at: "2026-12-06T12:00:00Z",
      files: [{ name: "scan.nii.gz", size: 1024, status: "ready" }],
      upload: { received_bytes: 1024, total_bytes: 1024, percent: 100 },
      drive_upload: { received_bytes: 512, total_bytes: 1024, percent: 50 },
      inference: null,
      log: [{ ts: "2026-12-06T12:00:01Z", level: "info", message: "Queued" }],
      result: null,
      error: null,
      // Newer backends may add fields; they must not break the service.
      track_name: "Branch-wise Airway Anatomical Labeling",
      updated_at: "2026-12-06T12:00:02Z",
    });

    expect(snapshot).not.toBeNull();
    expect(snapshot?.state).toBe("queued");
    expect(snapshot?.drive_upload?.percent).toBe(50);
    expect(snapshot?.track).toBe(2);
    expect(
      (snapshot as unknown as Record<string, unknown>).track_name,
    ).toBeUndefined();
  });
});

describe("waiting-queue parsing", () => {
  const base = {
    job_id: "job-42",
    track: 1,
    state: "queued",
    created_at: "2026-12-06T12:00:00Z",
    files: [],
    upload: { received_bytes: 0, total_bytes: 0, percent: 0 },
    drive_upload: null,
    inference: null,
    log: [],
    result: null,
    error: null,
  };

  it("keeps the slot position and capacity while waiting", () => {
    const snapshot = parseJobSnapshot({
      ...base,
      queue: {
        waiting: true,
        position: 3,
        ahead: 2,
        queued_total: 3,
        busy: 8,
        capacity: 8,
        eta_seconds: 180,
      },
    });

    expect(snapshot?.queue).toEqual({
      waiting: true,
      position: 3,
      ahead: 2,
      queued_total: 3,
      busy: 8,
      capacity: 8,
      eta_seconds: 180,
    });
  });

  it("treats a non-waiting queue as idle", () => {
    const snapshot = parseJobSnapshot({
      ...base,
      state: "inferring",
      queue: { waiting: false, position: 0, ahead: 0, capacity: 8 },
    });

    expect(snapshot?.queue).toBeNull();
  });

  it("discards malformed queue values", () => {
    const snapshot = parseJobSnapshot({
      ...base,
      queue: { waiting: true, position: "x", ahead: -4, busy: 2, capacity: 8 },
    });

    expect(snapshot?.queue?.position).toBeNull();
    expect(snapshot?.queue?.ahead).toBe(0);
    expect(snapshot?.queue?.eta_seconds).toBeNull();
  });
});

describe("backend error details", () => {
  it("surfaces a 400 detail verbatim", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ detail: "Unsupported file type: scan.dcm" }, 400),
    );
    vi.stubGlobal("fetch", fetchMock);

    const api = new ServiceApi("https://gpu.example");
    let caught: unknown;
    try {
      await api.createJob(1, [{ name: "scan.dcm", size: 10 }]);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ApiError);
    expect((caught as Error).message).toBe("Unsupported file type: scan.dcm");
  });

  it("surfaces a 503 Google Drive detail verbatim", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        { detail: "Google Drive is not available: quota exceeded" },
        503,
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const api = new ServiceApi("https://gpu.example");
    await expect(
      api.createJob(2, [{ name: "scan.nii.gz", size: 10 }]),
    ).rejects.toThrow("Google Drive is not available: quota exceeded");
  });

  it("reads the queued state returned by submit", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ ok: true, state: "queued" }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const api = new ServiceApi("https://gpu.example");
    await expect(api.submitJob("job-42")).resolves.toBe("queued");
  });
});
