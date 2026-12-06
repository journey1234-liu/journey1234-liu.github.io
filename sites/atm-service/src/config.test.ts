import { describe, expect, it } from "vitest";
import {
  DEFAULT_CHALLENGE_URL,
  DEFAULT_SERVICE_CONFIG,
  parseServiceConfig,
} from "./config";

describe("runtime service configuration", () => {
  it("uses safe defaults when configuration is absent or malformed", () => {
    for (const raw of [null, undefined, 42, "nope", {}]) {
      const config = parseServiceConfig(raw);
      expect(config.apiBase).toBe("");
      expect(config.maxFileSizeMB).toBe(500);
      expect(config.maxFiles).toBe(20);
      expect(config.challengeUrl).toBe(DEFAULT_CHALLENGE_URL);
    }
    expect(DEFAULT_SERVICE_CONFIG.apiBase).toBe("");
  });

  it("reads the documented fields and normalises the API base", () => {
    const config = parseServiceConfig({
      apiBase: "  https://example.trycloudflare.com///  ",
      challengeUrl: "https://journey1234-liu.github.io/atm26/",
      maxFileSizeMB: 250,
      maxFiles: 5,
      accept: [".NII", ".nii.gz", ".MHA"],
    });
    expect(config.apiBase).toBe("https://example.trycloudflare.com");
    expect(config.maxFileSizeMB).toBe(250);
    expect(config.maxFiles).toBe(5);
    expect(config.accept).toEqual([".nii", ".nii.gz", ".mha"]);
  });

  it("falls back for invalid numbers and clearly empty values", () => {
    const config = parseServiceConfig({
      apiBase: "",
      maxFileSizeMB: -10,
      maxFiles: "many",
      accept: "not-an-array",
    });
    expect(config.apiBase).toBe("");
    expect(config.maxFileSizeMB).toBe(500);
    expect(config.maxFiles).toBe(20);
    expect(config.accept).toEqual([".nii", ".nii.gz", ".mha"]);
  });

  it("rounds maxFiles down to a positive integer", () => {
    expect(parseServiceConfig({ maxFiles: 3.9 }).maxFiles).toBe(3);
    expect(parseServiceConfig({ maxFiles: 0.2 }).maxFiles).toBe(1);
  });
});
