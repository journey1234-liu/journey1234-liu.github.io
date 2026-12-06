import { describe, expect, it } from "vitest";
import {
  MILESTONES,
  milestoneIndexForState,
  milestoneStatuses,
} from "./jobs";

describe("job-state to milestone mapping", () => {
  it("defines the five service milestones in order", () => {
    expect(MILESTONES.map((milestone) => milestone.title)).toEqual([
      "Fetching images",
      "Preparing environment",
      "Starting inference",
      "Packing results",
      "Uploading results",
    ]);
  });

  it("maps every processing state to its active row", () => {
    expect(milestoneStatuses("fetching")).toEqual([
      "active",
      "pending",
      "pending",
      "pending",
      "pending",
    ]);
    expect(milestoneStatuses("preparing")).toEqual([
      "done",
      "active",
      "pending",
      "pending",
      "pending",
    ]);
    expect(milestoneStatuses("inferring")).toEqual([
      "done",
      "done",
      "active",
      "pending",
      "pending",
    ]);
    expect(milestoneStatuses("packing")).toEqual([
      "done",
      "done",
      "done",
      "active",
      "pending",
    ]);
    expect(milestoneStatuses("uploading_results")).toEqual([
      "done",
      "done",
      "done",
      "done",
      "active",
    ]);
  });

  it("marks all rows done when the job completes", () => {
    expect(milestoneStatuses("done")).toEqual([
      "done",
      "done",
      "done",
      "done",
      "done",
    ]);
  });

  it("leaves rows pending before processing begins", () => {
    expect(milestoneStatuses("created")).toEqual(Array(5).fill("pending"));
    expect(milestoneStatuses("uploading")).toEqual(Array(5).fill("pending"));
  });

  it("shows a queued GPU wait as pending, not as a failure", () => {
    expect(milestoneStatuses("queued")).toEqual(Array(5).fill("pending"));
    expect(milestoneStatuses("queued", "fetching")).toEqual(
      Array(5).fill("pending"),
    );
    expect(milestoneIndexForState("queued")).toBe(-1);
  });

  it("shows where a failed job stopped", () => {
    expect(milestoneStatuses("error", "fetching")).toEqual([
      "error",
      "pending",
      "pending",
      "pending",
      "pending",
    ]);
    expect(milestoneStatuses("error", "inferring")).toEqual([
      "done",
      "done",
      "error",
      "pending",
      "pending",
    ]);
    expect(milestoneStatuses("error", "uploading")).toEqual(Array(5).fill("pending"));
  });

  it("exposes the numeric index used by the progress log", () => {
    expect(milestoneIndexForState("fetching")).toBe(0);
    expect(milestoneIndexForState("uploading_results")).toBe(4);
    expect(milestoneIndexForState("done")).toBe(5);
    expect(milestoneIndexForState("error")).toBe(-1);
  });
});
