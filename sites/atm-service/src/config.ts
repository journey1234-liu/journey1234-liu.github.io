import { resolveAsset } from "./basePath";

/** Default link used by the header when runtime configuration is unavailable. */
export const DEFAULT_CHALLENGE_URL = "https://journey1234-liu.github.io/atm26/";

export interface ServiceConfig {
  apiBase: string;
  challengeUrl: string;
  maxFileSizeMB: number;
  maxFiles: number;
  accept: string[];
}

export const DEFAULT_SERVICE_CONFIG: ServiceConfig = {
  apiBase: "",
  challengeUrl: DEFAULT_CHALLENGE_URL,
  maxFileSizeMB: 500,
  maxFiles: 20,
  accept: [".nii", ".nii.gz", ".mha"],
};

function positiveNumber(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return fallback;
  }
  return value;
}

function positiveInteger(value: unknown, fallback: number): number {
  const parsed = positiveNumber(value, fallback);
  return Math.max(1, Math.floor(parsed));
}

function normalizeApiBase(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  return trimmed.replace(/\/+$/, "");
}

/**
 * Coerce the runtime JSON into the expected shape. Any missing or malformed
 * field falls back to the documented default instead of breaking the page.
 */
export function parseServiceConfig(raw: unknown): ServiceConfig {
  const record =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  const accepted = Array.isArray(record.accept)
    ? record.accept.filter(
        (entry): entry is string =>
          typeof entry === "string" && entry.trim().startsWith("."),
      )
    : [];

  return {
    apiBase: normalizeApiBase(record.apiBase),
    challengeUrl:
      typeof record.challengeUrl === "string" && record.challengeUrl.trim()
        ? record.challengeUrl.trim()
        : DEFAULT_CHALLENGE_URL,
    maxFileSizeMB: positiveNumber(
      record.maxFileSizeMB,
      DEFAULT_SERVICE_CONFIG.maxFileSizeMB,
    ),
    maxFiles: positiveInteger(record.maxFiles, DEFAULT_SERVICE_CONFIG.maxFiles),
    accept:
      accepted.length > 0
        ? accepted.map((entry) => entry.trim().toLowerCase())
        : [...DEFAULT_SERVICE_CONFIG.accept],
  };
}

/**
 * Load `data/service-config.json` through the Vite base path. A missing,
 * malformed, or slow config resolves to the safe defaults so the page still
 * renders (with upload disabled and the unconfigured notice shown).
 */
export async function loadServiceConfig(
  fetchImpl: typeof fetch = fetch,
): Promise<ServiceConfig> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetchImpl(resolveAsset("data/service-config.json"), {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) return { ...DEFAULT_SERVICE_CONFIG };
    const raw: unknown = await response.json();
    return parseServiceConfig(raw);
  } catch {
    return { ...DEFAULT_SERVICE_CONFIG };
  } finally {
    clearTimeout(timer);
  }
}

