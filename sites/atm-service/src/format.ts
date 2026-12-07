// Small, pure display helpers shared by the UI and the unit tests.

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB", "PB"] as const;

/**
 * Human-readable file size. Binary units (1 KB = 1024 B) keep the numbers
 * familiar to users of imaging data, and trailing zeroes are removed.
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;

  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    BYTE_UNITS.length - 1,
  );
  const value = bytes / 1024 ** exponent;
  const decimals = value >= 100 ? 0 : value >= 10 ? 1 : 2;
  const rounded = Number(value.toFixed(decimals));
  return `${rounded} ${BYTE_UNITS[exponent]}`;
}

/**
 * Clamp a percentage to an integer in [0, 100]. Non-finite and malformed
 * values degrade to 0 instead of rendering `NaN%`.
 */
export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

/** Aggregate byte progress, clamped to integers in [0, 100]. */
export function aggregatePercent(loadedBytes: number, totalBytes: number): number {
  if (!Number.isFinite(loadedBytes) || !Number.isFinite(totalBytes) || totalBytes <= 0) {
    return 0;
  }
  return clampPercent((loadedBytes / totalBytes) * 100);
}

/** The exact upload label required by the service workflow. */
export function uploadLabel(percent: number): string {
  return `正在上传 CT 影像… ${clampPercent(percent)}%`;
}

/** The label used while the server stores a copy of the inputs. */
export function driveUploadLabel(percent: number): string {
  return `正在准备影像… ${clampPercent(percent)}%`;
}

/** Render an inference counter as `(done/total)`. */
export function inferenceCount(done: number, total: number): string {
  const safeDone = Number.isFinite(done) ? Math.max(0, Math.trunc(done)) : 0;
  const safeTotal = Number.isFinite(total) ? Math.max(0, Math.trunc(total)) : 0;
  return `(${safeDone}/${safeTotal})`;
}

/** Show a server log timestamp as local wall-clock time when it parses. */
export function formatLogTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  const pad = (part: number): string => String(part).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** Human-friendly waiting time for the queue note. */
export function formatWaitTime(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 60) {
    return "不到 1 分钟";
  }
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `约 ${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `约 ${hours} 小时 ${rest} 分钟` : `约 ${hours} 小时`;
}
