import { describe, it, expect } from "vitest";
import { createRepositoryRegistry, RepositoryProviderError } from "./repository-provider";
import type { FrontendEnv } from "@/infrastructure/config/env";

function env(overrides: Partial<FrontendEnv>): FrontendEnv {
  return {
    appEnv: "development",
    supabaseUrl: "https://backend.example.test",
    supabasePublishableKey: "sb_publishable_x",
    dataAdapter: "mock",
    ...overrides,
  };
}

describe("createRepositoryRegistry", () => {
  it("returns a mock registry in development when adapter=mock", () => {
    const reg = createRepositoryRegistry(env({ dataAdapter: "mock" }));
    expect(typeof reg.reference.list).toBe("function");
  });

  it("returns a supabase registry when adapter=supabase", () => {
    const reg = createRepositoryRegistry(env({ dataAdapter: "supabase" }));
    expect(typeof reg.reference.list).toBe("function");
  });

  it("denies mock adapter in production", () => {
    expect(() =>
      createRepositoryRegistry(env({ appEnv: "production", dataAdapter: "mock" })),
    ).toThrow(RepositoryProviderError);
  });
});
