import { describe, it, expect } from "vitest";
import { canonicalize } from "./query-key-utils";
import { referenceQueryKeys } from "./reference-query-keys";

describe("canonicalize", () => {
  it("is property-order independent", () => {
    const a = canonicalize({ b: 2, a: 1 });
    const b = canonicalize({ a: 1, b: 2 });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("drops undefined and blank strings", () => {
    expect(canonicalize({ q: "", x: undefined, y: "keep" })).toEqual({ y: "keep" });
  });
});

describe("referenceQueryKeys", () => {
  it("produces equal keys for equivalent inputs", () => {
    const k1 = referenceQueryKeys.list({ page: 1, pageSize: 20, query: undefined });
    const k2 = referenceQueryKeys.list({ page: 1, pageSize: 20 });
    expect(JSON.stringify(k1)).toBe(JSON.stringify(k2));
  });

  it("distinguishes different filters", () => {
    const k1 = referenceQueryKeys.list({ page: 1, pageSize: 20, status: "ACTIVE" });
    const k2 = referenceQueryKeys.list({ page: 1, pageSize: 20, status: "INACTIVE" });
    expect(JSON.stringify(k1)).not.toBe(JSON.stringify(k2));
  });

  it("does not collide between list and detail", () => {
    const list = referenceQueryKeys.list({ page: 1, pageSize: 20 });
    const detail = referenceQueryKeys.detail("id");
    expect(JSON.stringify(list)).not.toBe(JSON.stringify(detail));
  });

  it("normalizes blank query into no-query", () => {
    const k1 = referenceQueryKeys.list({ page: 1, pageSize: 20, query: "   " });
    const k2 = referenceQueryKeys.list({ page: 1, pageSize: 20 });
    // canonicalize inside the key removes blank strings
    const stringified = JSON.stringify(k1);
    expect(stringified).not.toContain("query");
    expect(stringified).toBe(JSON.stringify(k2));
  });
});
