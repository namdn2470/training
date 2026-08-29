import { describe, it, expect } from "vitest";
import { safeRedirect } from "./safe-redirect";

describe("safeRedirect", () => {
  it("accepts single-slash internal paths", () => {
    expect(safeRedirect("/dao-tao/lop")).toBe("/dao-tao/lop");
    expect(safeRedirect("/dashboard?tab=1")).toBe("/dashboard?tab=1");
  });

  it("rejects protocol-relative URLs", () => {
    expect(safeRedirect("//evil.com/x")).toBe("/dashboard");
  });

  it("rejects absolute URLs", () => {
    expect(safeRedirect("https://evil.com")).toBe("/dashboard");
    expect(safeRedirect("http://x")).toBe("/dashboard");
  });

  it("rejects auth routes to prevent loops", () => {
    expect(safeRedirect("/auth/login")).toBe("/dashboard");
    expect(safeRedirect("/auth")).toBe("/dashboard");
  });

  it("falls back for empty / bad input", () => {
    expect(safeRedirect(undefined)).toBe("/dashboard");
    expect(safeRedirect(null)).toBe("/dashboard");
    expect(safeRedirect("")).toBe("/dashboard");
    expect(safeRedirect(42)).toBe("/dashboard");
  });

  it("uses custom fallback", () => {
    expect(safeRedirect("//x", "/home")).toBe("/home");
  });
});
