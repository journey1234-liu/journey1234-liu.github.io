import { clampPercent } from "./format";
import type {
  JobFile,
  JobInferenceProgress,
  JobLogEntry,
  JobLogLevel,
  JobProgress,
  JobQueueStatus,
  JobResult,
  JobSnapshot,
  JobState,
} from "./jobs";

export class ApiError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export interface UploadFileDescriptor {
  name: string;
  size: number;
}

type JsonRecord = Record<string, unknown>;

const JOB_STATES: readonly JobState[] = [
  "created",
  "uploading",
  "queued",
  "fetching",
  "preparing",
  "inferring",
  "packing",
  "uploading_results",
  "done",
  "error",
];

const LOG_LEVELS: readonly JobLogLevel[] = ["info", "success", "warning", "error"];

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function nonNegativeInteger(value: unknown): number {
  return Math.max(0, Math.trunc(finiteNumber(value)));
}

function stringValue(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function nullableString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function normalizeProgress(value: unknown): JobProgress {
  const record = isRecord(value) ? value : {};
  const received = Math.max(0, finiteNumber(record.received_bytes));
  const total = Math.max(0, finiteNumber(record.total_bytes));
  const percent = clampPercent(finiteNumber(record.percent));
  return { received_bytes: received, total_bytes: total, percent };
}

function normalizeInference(value: unknown): JobInferenceProgress | null {
  if (!isRecord(value)) return null;
  return {
    done: nonNegativeInteger(value.done),
    total: nonNegativeInteger(value.total),
    percent: clampPercent(finiteNumber(value.percent)),
    current: nullableString(value.current),
    eta_seconds:
      typeof value.eta_seconds === "number" && Number.isFinite(value.eta_seconds)
        ? value.eta_seconds
        : null,
  };
}

function normalizeFile(value: unknown): JobFile | null {
  if (!isRecord(value) || typeof value.name !== "string") return null;
  const status = value.status;
  const validStatus =
    status === "pending" ||
    status === "received" ||
    status === "ready" ||
    status === "done" ||
    status === "failed"
      ? status
      : "pending";
  return {
    name: value.name,
    size: Math.max(0, finiteNumber(value.size)),
    status: validStatus,
  };
}

function normalizeLogEntry(value: unknown): JobLogEntry | null {
  if (!isRecord(value) || typeof value.message !== "string") return null;
  const rawLevel = value.level;
  const level = LOG_LEVELS.includes(rawLevel as JobLogLevel)
    ? (rawLevel as JobLogLevel)
    : "info";
  return {
    ts: stringValue(value.ts),
    level,
    message: value.message,
  };
}

function nullableInteger(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.trunc(value))
    : null;
}

function normalizeQueue(value: unknown): JobQueueStatus | null {
  if (!isRecord(value) || value.waiting !== true) return null;
  const position = nullableInteger(value.position);
  return {
    waiting: true,
    position,
    ahead: nonNegativeInteger(value.ahead),
    queued_total: nonNegativeInteger(value.queued_total),
    busy: nonNegativeInteger(value.busy),
    capacity: nonNegativeInteger(value.capacity),
    eta_seconds:
      typeof value.eta_seconds === "number" && Number.isFinite(value.eta_seconds)
        ? Math.max(0, Math.trunc(value.eta_seconds))
        : null,
  };
}

function normalizeResult(value: unknown): JobResult | null {
  if (!isRecord(value)) return null;
  return {
    zip_name: stringValue(value.zip_name, "atm26-results.zip"),
    size: Math.max(0, finiteNumber(value.size)),
    download_url: stringValue(value.download_url),
    drive_url: stringValue(value.drive_url),
    folder_url:
      typeof value.folder_url === "string" ? value.folder_url : undefined,
  };
}

/**
 * Validate an untrusted snapshot from SSE or polling and discard malformed
 * values. A missing job id or unrecognised state makes the update unusable.
 */
export function parseJobSnapshot(value: unknown): JobSnapshot | null {
  if (!isRecord(value)) return null;
  const state = JOB_STATES.includes(value.state as JobState)
    ? (value.state as JobState)
    : null;
  if (!state || typeof value.job_id !== "string" || !value.job_id) return null;

  const files = Array.isArray(value.files)
    ? value.files
        .map(normalizeFile)
        .filter((file): file is JobFile => file !== null)
    : [];
  const log = Array.isArray(value.log)
    ? value.log
        .map(normalizeLogEntry)
        .filter((entry): entry is JobLogEntry => entry !== null)
    : [];

  return {
    job_id: value.job_id,
    track: value.track === 2 ? 2 : 1,
    state,
    created_at: stringValue(value.created_at),
    files,
    upload: normalizeProgress(value.upload),
    drive_upload: isRecord(value.drive_upload)
      ? normalizeProgress(value.drive_upload)
      : null,
    inference: normalizeInference(value.inference),
    queue: normalizeQueue(value.queue),
    log,
    result: normalizeResult(value.result),
    error: typeof value.error === "string" && value.error ? value.error : null,
  };
}

function errorMessageFrom(value: unknown): string | null {
  if (!isRecord(value)) return null;
  // FastAPI error responses carry the human-readable reason in `detail`.
  // Surface it verbatim (including HTTP 400/503 intake/Drive failures).
  for (const key of ["detail", "error", "message"] as const) {
    const candidate = value[key];
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }
  return null;
}

function bodyAsError(text: string): string | null {
  if (!text) return null;
  try {
    return errorMessageFrom(JSON.parse(text) as unknown);
  } catch {
    // Never reflect arbitrary HTML/plain server bodies into the UI.
    return null;
  }
}

interface RequestOptions {
  method?: string;
  body?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

async function requestJson(url: string, options: RequestOptions = {}): Promise<unknown> {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 30_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let response: Response;
    try {
      response = await fetch(url, {
        method: options.method ?? "GET",
        body: options.body,
        headers: {
          Accept: "application/json",
          ...options.headers,
        },
        cache: "no-store",
        signal: controller.signal,
      });
    } catch (error) {
      if (isAbortError(error)) {
        throw new ApiError(
          "服务器响应超时，请重试。",
        );
      }
      throw new ApiError(
        "无法连接服务器，请检查网络后重试。",
      );
    }

    let text: string;
    try {
      text = await response.text();
    } catch (error) {
      if (isAbortError(error)) {
        throw new ApiError(
          "服务器响应超时，请重试。",
        );
      }
      throw new ApiError(
        "无法读取服务器响应，请重试。",
      );
    }

    let payload: unknown = null;
    if (text) {
      try {
        payload = JSON.parse(text) as unknown;
      } catch {
        payload = null;
      }
    }

    if (!response.ok) {
      const serverMessage = bodyAsError(text);
      throw new ApiError(
        serverMessage ??
          `服务器返回错误（HTTP ${response.status}）。`,
        response.status,
      );
    }

    return payload;
  } finally {
    clearTimeout(timer);
  }
}

/** Typed access to the ATM26 evaluation-server API. */
export class ServiceApi {
  private readonly base: string;

  constructor(apiBase: string) {
    this.base = apiBase.trim().replace(/\/+$/, "");
  }

  get configured(): boolean {
    return this.base.length > 0;
  }

  private url(path: string): string {
    return `${this.base}${path}`;
  }

  async createJob(track: 1 | 2, files: readonly UploadFileDescriptor[]): Promise<string> {
    const payload = await requestJson(this.url("/api/jobs"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        track,
        files: files.map((file) => ({ name: file.name, size: file.size })),
      }),
    });

    if (!isRecord(payload) || typeof payload.job_id !== "string" || !payload.job_id) {
      throw new ApiError("服务器未返回有效的任务编号。");
    }
    return payload.job_id;
  }

  fileUrl(jobId: string, index: number, name: string): string {
    return this.url(
      `/api/jobs/${encodeURIComponent(jobId)}/files/${index}?name=${encodeURIComponent(name)}`,
    );
  }

  async submitJob(jobId: string): Promise<JobState | null> {
    const payload = await requestJson(
      this.url(`/api/jobs/${encodeURIComponent(jobId)}/submit`),
      { method: "POST", timeoutMs: 30_000 },
    );
    if (!isRecord(payload) || payload.ok !== true) {
      throw new ApiError("服务器无法启动分析任务。");
    }
    // The documented response is `{ ok: true, state: "queued" }`. Return the
    // state when present so the card can show the waiting line immediately;
    // the follow-up snapshot remains the source of truth.
    return typeof payload.state === "string" &&
      JOB_STATES.includes(payload.state as JobState)
      ? (payload.state as JobState)
      : null;
  }

  async fetchSnapshot(jobId: string): Promise<JobSnapshot> {
    const payload = await requestJson(
      this.url(`/api/jobs/${encodeURIComponent(jobId)}`),
      { timeoutMs: 15_000 },
    );
    const snapshot = parseJobSnapshot(payload);
    if (!snapshot) {
      throw new ApiError("服务器返回了无效的任务状态。");
    }
    return snapshot;
  }

  eventsUrl(jobId: string): string {
    return this.url(`/api/jobs/${encodeURIComponent(jobId)}/events`);
  }

  downloadUrl(jobId: string): string {
    return this.url(`/api/jobs/${encodeURIComponent(jobId)}/download`);
  }
}

/**
 * Upload one file with XHR so the browser exposes real upload-byte progress.
 * The caller chains these sequentially to preserve the order declared in
 * `POST /api/jobs`.
 */
export function uploadJobFile(
  url: string,
  file: File,
  onProgress: (loadedBytes: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url, true);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        onProgress(Math.max(0, Math.min(event.loaded, file.size)));
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(file.size);
        resolve();
        return;
      }
      const serverMessage = bodyAsError(xhr.responseText);
      reject(
        new ApiError(
          serverMessage
            ? `上传“${file.name}”失败：${serverMessage}`
            : `上传“${file.name}”失败（HTTP ${xhr.status}）。`,
        ),
      );
    });

    xhr.addEventListener("error", () => {
      reject(
        new ApiError(
          `无法上传“${file.name}”，请检查网络后重试。`,
        ),
      );
    });

    xhr.addEventListener("abort", () => {
      reject(new ApiError(`已取消上传“${file.name}”。`));
    });

    xhr.addEventListener("timeout", () => {
      reject(new ApiError(`上传“${file.name}”超时。`));
    });

    xhr.send(file);
  });
}
