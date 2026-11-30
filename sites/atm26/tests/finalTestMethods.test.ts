import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { parseLeaderboard } from "../src/leaderboardSchema";
import { renderBoard } from "../src/leaderboard";
import {
  FINAL_TEST_METHODS,
  FINAL_TEST_METHOD_SEEDED,
} from "../src/content";

const here = dirname(fileURLToPath(import.meta.url));
const dataPath = resolve(here, "../public/data/leaderboard.json");
const snapshot = parseLeaderboard(
  JSON.parse(readFileSync(dataPath, "utf-8")),
).snapshot!;

const FINAL_TEST = { id: "miccai26-final-test", label: "MICCAI 26 · Final Test" };
const LONGTERM = { id: "longterm-test", label: "Longterm Test" };
const ARCHIVE = { id: "longterm-validation", label: "Longterm Validation" };
const ASC = { key: "rank", dir: "asc" as const };

/** Every row of one board (page size 0 = all). */
function board(trackId: string, phase = FINAL_TEST): string {
  return renderBoard(
    phase,
    trackId,
    snapshot.phases[phase.id].tracks[trackId],
    "",
    ASC,
    { size: 0, index: 0 },
  );
}

const count = (html: string, needle: string): number =>
  html.split(needle).length - 1;

describe("Final Test method names", () => {
  it("covers exactly the teams on the frozen Final Test board", () => {
    for (const trackId of ["track-1", "track-2"]) {
      const teams = snapshot.phases["miccai26-final-test"].tracks[
        trackId
      ].entries.map((entry) => entry.team_display_name);
      expect(Object.keys(FINAL_TEST_METHODS[trackId]).sort(), trackId).toEqual(
        [...teams].sort(),
      );
    }
  });

  it("names every own submission and marks every seeded row", () => {
    for (const trackId of ["track-1", "track-2"]) {
      const entries =
        snapshot.phases["miccai26-final-test"].tracks[trackId].entries;
      const own = entries.filter((entry) => entry.origin === "own");
      const seeded = entries.filter((entry) => entry.origin === "seeded");
      expect(seeded.length).toBeGreaterThan(0);

      for (const entry of own) {
        expect(
          FINAL_TEST_METHODS[trackId][entry.team_display_name],
          entry.team_display_name,
        ).toBeTruthy();
      }
      for (const entry of seeded) {
        expect(
          FINAL_TEST_METHODS[trackId][entry.team_display_name],
          entry.team_display_name,
        ).toBeNull();
      }
    }
  });

  it("keeps every label a single, plain line of text", () => {
    for (const byTeam of Object.values(FINAL_TEST_METHODS)) {
      for (const [team, label] of Object.entries(byTeam)) {
        if (label === null) continue;
        expect(label.trim(), team).toBe(label);
        expect(label.length, team).toBeGreaterThan(8);
        expect(label.length, team).toBeLessThanOrEqual(96);
        expect(label, team).not.toMatch(/[\n<>]/);
      }
    }
  });

  it("renders one method line per Track-1 row, including the four dashes", () => {
    const html = board("track-1");
    expect(count(html, '<span class="lb-method')).toBe(19);
    expect(count(html, "lb-method-none")).toBe(4);
    expect(count(html, FINAL_TEST_METHOD_SEEDED)).toBe(4);
    expect(html).toContain("Implicit SDF ensemble");
    expect(html).toContain("Spherical Modulated Convolution");
    expect(html).toContain("ASTRA-Net");
    expect(html).toContain("lb-method-note");
    expect(html).toContain("Method names are based on each team");
  });

  it("renders one method line per Track-2 row, including the four dashes", () => {
    const html = board("track-2");
    expect(count(html, '<span class="lb-method')).toBe(12);
    expect(count(html, "lb-method-none")).toBe(4);
    expect(count(html, FINAL_TEST_METHOD_SEEDED)).toBe(4);
    expect(html).toContain("Graph Diffusion for Airway Anatomical Labeling");
    expect(html).toContain("Two-Stage Hierarchical Segmentation (AutoTree)");
    expect(html).toContain("lb-method-note");
    expect(html).toContain("Method names are based on each team");
  });

  it("leaves the live and validation boards unchanged", () => {
    for (const phase of [LONGTERM, ARCHIVE]) {
      for (const trackId of ["track-1", "track-2"]) {
        const html = board(trackId, phase);
        expect(html, `${phase.id}/${trackId}`).not.toContain("lb-method");
        expect(html, `${phase.id}/${trackId}`).not.toContain("lb-method-note");
      }
    }
  });

  it("leaves a team missing from the map unlabelled instead of calling it seeded", () => {
    // Guards the hasOwn check: only a mapped null means "seeded, no report".
    const track = {
      metrics: [
        { name: "DSC", higher_is_better: true },
        { name: "clDice", higher_is_better: true },
        { name: "TLD", higher_is_better: true },
        { name: "BD", higher_is_better: true },
        { name: "Betti0Error", higher_is_better: false },
      ],
      entries: [
        {
          rank: 1,
          team_display_name: "Some Future Team",
          metrics: { DSC: 0.9, clDice: 0.9, TLD: 0.9, BD: 0.9, Betti0Error: 0 },
          mean_rank: 1,
        },
      ],
    };
    const html = renderBoard(FINAL_TEST, "track-1", track, "", ASC, {
      size: 0,
      index: 0,
    });
    expect(html).not.toContain('<span class="lb-method');
    expect(html).not.toContain(FINAL_TEST_METHOD_SEEDED);
  });

  it("escapes nothing that needs escaping but keeps the text exact", () => {
    const html = board("track-2");
    // The arrows and middots are literal Unicode, not HTML entities.
    expect(html).toContain("Dense nnU-Net → graph-implicit branch decoder");
    expect(html).toContain("E087 · E084 Crop64 voxel-fusion");
  });
});
