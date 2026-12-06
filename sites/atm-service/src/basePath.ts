// Base-path resolution for assets and public data.
//
// GitHub Pages can host this site under a project subpath, so every public URL
// is resolved against the Vite base path rather than written as an absolute
// site-root path.

/** Join a base path and a relative path, normalising slashes. Pure/testable. */
export function joinBase(base: string, relativePath: string): string {
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  const normalizedRelative = relativePath.replace(/^\/+/, "");
  return `${normalizedBase}${normalizedRelative}`;
}

/** The build-time base path (Vite exposes it via `import.meta.env.BASE_URL`). */
export function currentBase(): string {
  const base = import.meta.env.BASE_URL;
  return base && base !== "/" ? base : "/";
}

/** Resolve a public asset/data path against the current base. */
export function resolveAsset(relativePath: string): string {
  return joinBase(currentBase(), relativePath);
}
