import { describe, expect, it } from "vitest";
import {
  aggregatePercent,
  clampPercent,
  driveUploadLabel,
  formatBytes,
  formatLogTimestamp,
  formatWaitTime,
  inferenceCount,
  uploadLabel,
} from "./format";

describe("human-readable sizes", () => {
  it("formats bytes, binary units and zero", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(-10)).toBe("0 B");
    expect(formatBytes(Number.NaN)).toBe("0 B");
    expect(formatBytes(1)).toBe("1 B");
    expect(formatBytes(1023)).toBe("1023 B");
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(1024 ** 2)).toBe("1 MB");
    expect(formatBytes(1234567)).toBe("1.18 MB");
    expect(formatBytes(500 * 1024 ** 2)).toBe("500 MB");
    expect(formatBytes(1.25 * 1024 ** 3)).toBe("1.25 GB");
  });

  it("keeps very large sizes readable instead of producing NaN", () => {
    expect(formatBytes(1024 ** 6)).toBe("1024 PB");
  });
});

describe("percent clamping", () => {
  it("always returns an integer in [0, 100]", () => {
    expect(clampPercent(-5)).toBe(0);
    expect(clampPercent(0)).toBe(0);
    expect(clampPercent(13.2)).toBe(13);
    expect(clampPercent(42.6)).toBe(43);
    expect(clampPercent(99.6)).toBe(100);
    expect(clampPercent(1000)).toBe(100);
    expect(clampPercent(1e12)).toBe(100);
    expect(clampPercent(Number.NaN)).toBe(0);
    expect(clampPercent(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("aggregates bytes without exceeding the bar", () => {
    expect(aggregatePercent(0, 0)).toBe(0);
    expect(aggregatePercent(1, 8)).toBe(13);
    expect(aggregatePercent(8, 8)).toBe(100);
    expect(aggregatePercent(9, 8)).toBe(100);
  });

  it("uses the required upload wording", () => {
    expect(uploadLabel(42.2)).toBe("正在上传 CT 影像… 42%");
  });

  it("uses the required input-copy wording", () => {
    expect(driveUploadLabel(42.2)).toBe("正在准备影像… 42%");
    expect(driveUploadLabel(-5)).toBe("正在准备影像… 0%");
    expect(driveUploadLabel(500)).toBe("正在准备影像… 100%");
  });

  it("formats inference counters exactly as (done/total)", () => {
    expect(inferenceCount(1, 8)).toBe("(1/8)");
    expect(inferenceCount(0, 0)).toBe("(0/0)");
    expect(inferenceCount(1.9, 8.9)).toBe("(1/8)");
    expect(inferenceCount(-2, 8)).toBe("(0/8)");
  });

  it("falls back to the raw timestamp when it cannot be parsed", () => {
    expect(formatLogTimestamp("not-a-date")).toBe("not-a-date");
  });

  it("describes the waiting time in whole minutes", () => {
    expect(formatWaitTime(null)).toBe("不到 1 分钟");
    expect(formatWaitTime(10)).toBe("不到 1 分钟");
    expect(formatWaitTime(180)).toBe("约 3 分钟");
    expect(formatWaitTime(5400)).toBe("约 1 小时 30 分钟");
    expect(formatWaitTime(7200)).toBe("约 2 小时");
  });
});
