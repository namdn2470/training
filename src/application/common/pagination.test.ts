import { describe, it, expect } from "vitest";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, makePageInfo, normalizePageRequest } from "./pagination";

describe("normalizePageRequest", () => {
  it("uses defaults for missing input", () => {
    expect(normalizePageRequest(undefined)).toEqual({ page: 1, pageSize: DEFAULT_PAGE_SIZE });
  });

  it("clamps page to >= 1", () => {
    expect(normalizePageRequest({ page: 0, pageSize: 10 }).page).toBe(1);
    expect(normalizePageRequest({ page: -5, pageSize: 10 }).page).toBe(1);
  });

  it("caps pageSize at MAX_PAGE_SIZE", () => {
    expect(normalizePageRequest({ page: 1, pageSize: 10_000 }).pageSize).toBe(MAX_PAGE_SIZE);
  });

  it("rejects non-finite values", () => {
    expect(normalizePageRequest({ page: NaN, pageSize: Infinity })).toEqual({
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
    });
  });
});

describe("makePageInfo", () => {
  it("computes totals and hasNext/hasPrev", () => {
    const info = makePageInfo(2, 10, 25);
    expect(info).toEqual({
      page: 2,
      pageSize: 10,
      totalItems: 25,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });

  it("handles empty result set", () => {
    const info = makePageInfo(1, 10, 0);
    expect(info.totalPages).toBe(0);
    expect(info.hasNextPage).toBe(false);
    expect(info.hasPreviousPage).toBe(false);
  });
});
