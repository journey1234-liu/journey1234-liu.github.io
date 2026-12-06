import { formatBytes } from "./format";

/** The only scan formats accepted by the service. Order matters for .nii.gz. */
export const ACCEPTED_EXTENSIONS = [".nii", ".nii.gz", ".mha"] as const;

export interface FileLike {
  name: string;
  size: number;
}

export interface SelectionLimits {
  maxFiles: number;
  maxFileSizeMB: number;
}

export interface FileSelectionResult<T extends FileLike> {
  accepted: T[];
  errors: string[];
}

/** Return the longest matching accepted extension, lower-case, for a file. */
export function acceptedExtension(
  name: string,
  accept: readonly string[] = ACCEPTED_EXTENSIONS,
): string | null {
  const lowerName = name.toLowerCase();
  const ordered = [...accept]
    .map((extension) => extension.toLowerCase())
    .sort((a, b) => b.length - a.length);
  return ordered.find((extension) => lowerName.endsWith(extension)) ?? null;
}

/** Case-insensitive extension check; `.nii.gz` is treated as one extension. */
export function isAcceptedFileName(
  name: string,
  accept: readonly string[] = ACCEPTED_EXTENSIONS,
): boolean {
  return acceptedExtension(name, accept) !== null;
}

/** Extract the final extension, preserving `.nii.gz` as a single extension. */
export function getFileExtension(name: string): string {
  const lowerName = name.toLowerCase();
  if (lowerName.endsWith(".nii.gz")) return ".nii.gz";
  const dot = lowerName.lastIndexOf(".");
  return dot < 0 ? "" : lowerName.slice(dot);
}

function quoteName(name: string): string {
  return `“${name}”`;
}

function nameList(names: readonly string[]): string {
  return names.map(quoteName).join(", ");
}

/**
 * Validate a multi-file selection. Unsupported or oversized files are listed
 * in a visible error, while the remaining valid files can still be uploaded.
 * Exceeding the file-count limit rejects the whole batch.
 */
export function validateSelection<T extends FileLike>(
  files: readonly T[],
  limits: SelectionLimits,
): FileSelectionResult<T> {
  if (files.length === 0) return { accepted: [], errors: [] };

  if (files.length > limits.maxFiles) {
    return {
      accepted: [],
      errors: [
        `Too many scans selected: you chose ${files.length}, but the limit is ${limits.maxFiles} per job.`,
      ],
    };
  }

  const maxBytes = Math.max(0, limits.maxFileSizeMB) * 1024 * 1024;
  const accepted: T[] = [];
  const unsupported: string[] = [];
  const oversized: string[] = [];

  for (const file of files) {
    if (!isAcceptedFileName(file.name)) {
      unsupported.push(file.name);
      continue;
    }
    if (!Number.isFinite(file.size) || file.size > maxBytes) {
      oversized.push(`${quoteName(file.name)} (${formatBytes(file.size)})`);
      continue;
    }
    accepted.push(file);
  }

  const errors: string[] = [];
  const acceptedText = ACCEPTED_EXTENSIONS.join(" / ");
  if (unsupported.length > 0) {
    errors.push(
      `Unsupported file type: ${nameList(unsupported)}. Only ${acceptedText} CT scans are allowed.`,
    );
  }
  if (oversized.length > 0) {
    errors.push(
      `File too large: ${oversized.join(", ")}. Each scan must be at most ${limits.maxFileSizeMB} MB.`,
    );
  }

  return { accepted, errors };
}

/** Total byte size of a selection. */
export function totalFileSize(files: readonly FileLike[]): number {
  return files.reduce(
    (total, file) => total + (Number.isFinite(file.size) ? Math.max(0, file.size) : 0),
    0,
  );
}
