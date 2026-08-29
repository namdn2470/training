import { describe, it, expect } from "vitest";
import { normalizeSearchQuery, normalizeSort } from "./sorting";

describe("normalizeSort", () => {
  const allowed = ["code", "name"] as const;

  it("returns undefined when field is not allowlisted", () => {
    expect(normalizeSort({ field: "hacked", direction: "asc" }, allowed)).toBeUndefined();
  });

  it("defaults direction to asc", () => {
    expect(normalizeSort({ field: "code" }, allowed)).toEqual({ field: "code", direction: "asc" });
  });

  it("accepts valid input", () => {
    expect(normalizeSort({ field: "name", direction: "desc" }, allowed)).toEqual({
      field: "name",
      direction: "desc",
    });
  });
});

describe("normalizeSearchQuery", () => {
  it("returns undefined for blank input", () => {
    expect(normalizeSearchQuery("")).toBeUndefined();
    expect(normalizeSearchQuery("   ")).toBeUndefined();
    expect(normalizeSearchQuery(null)).toBeUndefined();
  });

  it("trims and collapses whitespace", () => {
    expect(normalizeSearchQuery("  hello   world ")).toBe("hello world");
  });
});
