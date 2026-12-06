/**
 * Only permit http(s) URLs from runtime config or server responses. This
 * blocks `javascript:` and other executable schemes from ending up in an href.
 */
export function safeHttpUrl(raw: unknown, baseUrl?: string): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const fallbackBase =
      baseUrl ??
      (typeof window !== "undefined" && window.location
        ? window.location.href
        : "https://journey1234-liu.github.io/");
    const parsed = new URL(raw.trim(), fallbackBase);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.href;
  } catch {
    return null;
  }
}
