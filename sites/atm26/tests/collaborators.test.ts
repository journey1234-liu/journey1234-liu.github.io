// Home-page collaborator band: the logo set, its generated assets and the
// seamless-loop contract. Each of the two rows is rendered twice in its own
// track and translated by exactly -50%, so every row loops on its own width;
// a row that ends a few pixels earlier cannot leave a hole at the seam. The
// marks pass in alphabetical order, and the rows are balanced so they travel
// at the same speed.
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { COLLABORATORS } from "../src/content";
import { renderHome } from "../src/pages";

const publicFile = (relative: string): string =>
  fileURLToPath(new URL(`../public/${relative}`, import.meta.url));

/** Lowercase letters and digits only, so punctuation never decides the order. */
const sortKey = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** The renderer escapes text before it reaches an attribute. */
const attr = (value: string): string =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");

const unattr = (value: string): string =>
  value.replaceAll("&#39;", "'").replaceAll("&quot;", '"')
    .replaceAll("&gt;", ">").replaceAll("&lt;", "<").replaceAll("&amp;", "&");

/** Mirrors `.logo-marquee-item img` and `.logo-marquee-row` in styles.css. */
const ROW_HEIGHT = 60;
const MAX_WIDTH = 300;
const ROW_GAP = 24;

/** Assets are generated at 2x the 60x300 box of `.logo-marquee-item img`. */
const ASSET_MAX_WIDTH = 610;
const ASSET_MAX_HEIGHT = 124;

const displayWidth = (width: number, height: number): number =>
  Math.min(MAX_WIDTH, (ROW_HEIGHT * width) / height);

/** Markup of each track's first (visible) row, before the hidden duplicate. */
function firstRows(html: string): string[] {
  const tracks = html.split('<div class="logo-marquee-track"').slice(1);
  expect(tracks).toHaveLength(2);
  return tracks.map((track) => {
    const hiddenAt = track.indexOf('<div class="logo-marquee-row" aria-hidden="true">');
    expect(hiddenAt).toBeGreaterThan(-1);
    return track.slice(0, hiddenAt);
  });
}

/** Names in each row of the first copy, in render order. */
function rowNames(html: string): string[][] {
  return firstRows(html).map((row) =>
    [...row.matchAll(/alt="([^"]+)"/g)].map((match) => unattr(match[1])),
  );
}

describe("home collaborator band", () => {
  it("lists the collaborators in alphabetical order, without duplicates", () => {
    expect(COLLABORATORS.logos.length).toBeGreaterThan(30);
    expect(new Set(COLLABORATORS.logos.map((logo) => logo.name)).size).toBe(
      COLLABORATORS.logos.length,
    );
    expect(new Set(COLLABORATORS.logos.map((logo) => logo.src)).size).toBe(
      COLLABORATORS.logos.length,
    );
    const keys = COLLABORATORS.logos.map((logo) => sortKey(logo.name));
    expect(keys).toEqual([...keys].sort());
  });

  it("uses the requested introduction and drops the trademark footnote", () => {
    expect(COLLABORATORS.intro).toBe(
      "The Airway Tree Modeling (ATM) benchmark series has attracted more than 1,500 collaborators from leading international universities, hospitals, research institutes, and industry partners to jointly build and advance the initiative. Collaborating institutions are listed below.",
    );
    const html = renderHome();
    expect(html).toContain("Collaborating institutions are listed below.");
    expect(html).not.toContain("Logos are trademarks");
    expect(html).not.toContain("collaborators-note");
  });

  it("ships one trimmed WebP per logo at strip resolution", () => {
    for (const logo of COLLABORATORS.logos) {
      expect(logo.src).toMatch(/^img\/collaborators\/[a-z0-9-]+\.webp$/);
      const path = publicFile(logo.src);
      expect(existsSync(path), `${logo.name}: ${logo.src} is missing`).toBe(true);
      expect(statSync(path).size).toBeGreaterThan(0);
      const head = readFileSync(path).subarray(0, 12).toString("latin1");
      expect(head.startsWith("RIFF")).toBe(true);
      expect(head.endsWith("WEBP")).toBe(true);
      // Anything bigger would be a full-resolution source that slipped through
      // the conversion tool; smaller would be soft on a high-density screen.
      expect(logo.width).toBeLessThanOrEqual(ASSET_MAX_WIDTH);
      expect(logo.height).toBeLessThanOrEqual(ASSET_MAX_HEIGHT);
      expect(logo.width).toBeGreaterThan(0);
      expect(logo.height).toBeGreaterThan(0);
    }
  });

  it("renders each row twice for the seamless loop", () => {
    const html = renderHome();
    expect(html).toContain('id="collaborators"');
    expect(html.match(/class="logo-marquee-track"/g)).toHaveLength(2);
    expect(html.match(/class="logo-marquee-row"/g)).toHaveLength(4);
    expect(html.match(/class="logo-marquee-row" aria-hidden="true"/g)).toHaveLength(2);
    expect(html.match(/class="logo-marquee-item"/g)).toHaveLength(
      COLLABORATORS.logos.length * 2,
    );
    expect(html.match(/<img\s+src="\/img\/collaborators\//g)).toHaveLength(
      COLLABORATORS.logos.length * 2,
    );
  });

  it("splits the list over two rows, keeping the alphabetical run intact", () => {
    const rows = rowNames(renderHome());
    expect(rows).toHaveLength(2);
    const [first, second] = rows;
    expect(first.length).toBeGreaterThan(0);
    expect(second.length).toBeGreaterThan(0);
    expect(first.length + second.length).toBe(COLLABORATORS.logos.length);
    expect([...first, ...second]).toEqual(COLLABORATORS.logos.map((logo) => logo.name));
  });

  it("balances the rows so both travel at the same speed", () => {
    const rows = rowNames(renderHome());
    const widths = rows.map(
      (names) =>
        names.reduce((sum, name) => {
          const logo = COLLABORATORS.logos.find((item) => item.name === name);
          expect(logo, `${name} is not in the content list`).toBeDefined();
          return sum + displayWidth(logo!.width, logo!.height);
        }, 0) + ROW_GAP * (names.length - 1),
    );
    const longest = Math.max(...widths);
    expect(Math.abs(widths[0] - widths[1])).toBeLessThan(longest * 0.05);
  });

  it("scales the loop duration with the row so the speed stays constant", () => {
    const html = renderHome();
    const durations = [...html.matchAll(/--marquee-duration: (\d+)s/g)].map((match) =>
      Number(match[1]),
    );
    expect(durations).toHaveLength(2);
    for (const duration of durations) {
      expect(duration).toBeGreaterThan(30);
    }
    // The rows are balanced, so their one-copy widths — and durations — are
    // within a few seconds of each other.
    expect(Math.max(...durations) - Math.min(...durations)).toBeLessThanOrEqual(5);
  });

  it("names every mark and reserves its box", () => {
    const firstCopy = firstRows(renderHome()).join("");
    for (const logo of COLLABORATORS.logos) {
      expect(firstCopy).toContain(`alt="${attr(logo.name)}"`);
      expect(firstCopy).toContain(`width="${logo.width}"`);
      expect(firstCopy).toContain(`height="${logo.height}"`);
    }
    // The copy is already moving when it enters the viewport: a lazy mark
    // would leave a blank slot until its file arrives. Load the band eagerly.
    expect(firstCopy).not.toContain('loading="lazy"');
    expect(firstCopy.match(/loading="eager"/g)).toHaveLength(COLLABORATORS.logos.length);
    expect(firstCopy.match(/decoding="async"/g)).toHaveLength(COLLABORATORS.logos.length);
  });

  it("closes the home page, after the About section", () => {
    const html = renderHome();
    const about = html.indexOf("<h2>About ATM26</h2>");
    const collaborators = html.indexOf('id="collaborators"');
    const visitors = html.indexOf('id="visitors"');
    expect(about).toBeGreaterThan(-1);
    expect(collaborators).toBeGreaterThan(about);
    expect(visitors).toBeGreaterThan(collaborators);
  });

  it("scrolls leftward so the marks pass in alphabetical order", () => {
    const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
    const keyframes =
      /@keyframes logo-marquee-scroll \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
    // From 0 to -50%: each track moves left by exactly one copy, so the next
    // letters enter on the right, in the same direction as the photo strip.
    expect(keyframes.indexOf("translate3d(0, 0, 0)")).toBeGreaterThan(-1);
    expect(keyframes.indexOf("translate3d(0, 0, 0)")).toBeLessThan(
      keyframes.indexOf("translate3d(-50%, 0, 0)"),
    );
    expect(css).toMatch(
      /\.logo-marquee:hover \.logo-marquee-track,[\s\S]*?animation-play-state: paused;/,
    );
    expect(css).toMatch(/\.logo-marquee-track \{[\s\S]*?animation: logo-marquee-scroll/);
    expect(css).toMatch(/\.logo-marquee-track \{[\s\S]*?will-change: transform;/);
    expect(css).toMatch(/width: min\(\d+px, \d+px \* var\(--logo-ratio, 1\)\);/);
    expect(css).toMatch(/aspect-ratio: var\(--logo-ratio, 1\);/);
    expect(css).toMatch(
      /\.logo-marquee-row \{[\s\S]*?gap: 1\.5rem;[\s\S]*?padding-right: 1\.5rem;/,
    );
  });

  it("falls back to a plain horizontal scroller for reduced motion", () => {
    const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
    const reduced =
      /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
    expect(reduced).toContain(".logo-marquee {");
    expect(reduced).toContain("overflow-x: auto;");
    expect(reduced).toMatch(/\.logo-marquee-track \{\s*animation: none;/);
    expect(reduced).toMatch(
      /\.logo-marquee-row\[aria-hidden="true"\] \{\s*display: none;/,
    );
  });
});
