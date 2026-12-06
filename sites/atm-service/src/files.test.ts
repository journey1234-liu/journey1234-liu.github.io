import { describe, expect, it } from "vitest";
import {
  ACCEPTED_EXTENSIONS,
  acceptedExtension,
  getFileExtension,
  isAcceptedFileName,
  totalFileSize,
  validateSelection,
} from "./files";

const MB = 1024 * 1024;

describe("extension validation", () => {
  it("recognises .nii, .nii.gz and .mha case-insensitively", () => {
    expect(isAcceptedFileName("scan.nii")).toBe(true);
    expect(isAcceptedFileName("scan.NII")).toBe(true);
    expect(isAcceptedFileName("scan.nii.gz")).toBe(true);
    expect(isAcceptedFileName("scan.NII.GZ")).toBe(true);
    expect(isAcceptedFileName("scan.mha")).toBe(true);
    expect(isAcceptedFileName("scan.MHA")).toBe(true);
  });

  it("treats .nii.gz as one extension and rejects bare .gz", () => {
    expect(acceptedExtension("scan.nii.gz")).toBe(".nii.gz");
    expect(getFileExtension("scan.nii.gz")).toBe(".nii.gz");
    expect(getFileExtension("scan.NII.GZ")).toBe(".nii.gz");
    expect(isAcceptedFileName("scan.gz")).toBe(false);
    expect(getFileExtension("scan.gz")).toBe(".gz");
  });

  it("rejects archives, DICOM files and lookalikes", () => {
    for (const name of [
      "scan.zip",
      "scan.dcm",
      "scan.tar.gz",
      "scan.nii.zip",
      "scan.mha.gz",
      "scan.nii.gz.zip",
      "scan",
    ]) {
      expect(isAcceptedFileName(name), name).toBe(false);
    }
  });

  it("keeps the public extension list in the documented order", () => {
    expect(ACCEPTED_EXTENSIONS).toEqual([".nii", ".nii.gz", ".mha"]);
  });
});

describe("selection validation", () => {
  const file = (name: string, size = 10 * MB) => ({ name, size });
  const limits = { maxFiles: 3, maxFileSizeMB: 500 };

  it("reports unsupported names while keeping valid files", () => {
    const result = validateSelection(
      [file("a.nii"), file("b.zip"), file("c.dcm")],
      limits,
    );
    expect(result.accepted.map((entry) => entry.name)).toEqual(["a.nii"]);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain("b.zip");
    expect(result.errors[0]).toContain("c.dcm");
  });

  it("rejects the whole batch over maxFiles", () => {
    const result = validateSelection(
      [file("a.nii"), file("b.nii.gz"), file("c.mha"), file("d.nii")],
      limits,
    );
    expect(result.accepted).toEqual([]);
    expect(result.errors[0]).toContain("limit is 3");
  });

  it("reports oversized files with their human-readable size", () => {
    const result = validateSelection(
      [file("small.nii", 2 * MB), file("large.nii.gz", 501 * MB)],
      limits,
    );
    expect(result.accepted.map((entry) => entry.name)).toEqual(["small.nii"]);
    expect(result.errors[0]).toContain("large.nii.gz");
    expect(result.errors[0]).toContain("501 MB");
  });

  it("does nothing for an empty/cancelled picker", () => {
    expect(validateSelection([], limits)).toEqual({ accepted: [], errors: [] });
  });

  it("totals bytes safely", () => {
    expect(totalFileSize([{ name: "a.nii", size: 4 }, { name: "b.nii", size: 6 }])).toBe(10);
    expect(totalFileSize([{ name: "a.nii", size: Number.NaN }])).toBe(0);
  });
});
