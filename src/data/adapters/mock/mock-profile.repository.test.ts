import { describe, it, expect } from "vitest";
import { createMockProfileRepository } from "./mock-profile.repository";

describe("MockProfileRepository", () => {
  it("returns null when no theme is stored", async () => {
    const r = createMockProfileRepository();
    expect(await r.getThemePreference("u1")).toBeNull();
  });

  it("persists and reads back a theme", async () => {
    const r = createMockProfileRepository();
    await r.setThemePreference("u1", "dark");
    expect(await r.getThemePreference("u1")).toBe("dark");
    await r.setThemePreference("u1", "light");
    expect(await r.getThemePreference("u1")).toBe("light");
  });

  it("accepts seed values", async () => {
    const r = createMockProfileRepository({ u2: "dark" });
    expect(await r.getThemePreference("u2")).toBe("dark");
  });
});
