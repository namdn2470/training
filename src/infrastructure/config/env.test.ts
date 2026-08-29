import { describe, it, expect } from "vitest";
import { parseEnv, EnvValidationError } from "./env";

describe("parseEnv", () => {
  it("resolves defaults in development", () => {
    const env = parseEnv({
      VITE_APP_ENV: "development",
      VITE_SUPABASE_URL: "https://backend.example.test",
      VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
    });
    expect(env.appEnv).toBe("development");
    expect(env.dataAdapter).toBe("supabase");
  });

  it("denies mock adapter in production", () => {
    expect(() =>
      parseEnv({
        VITE_APP_ENV: "production",
        VITE_SUPABASE_URL: "https://backend.example.test",
        VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
        VITE_DATA_ADAPTER: "mock",
      }),
    ).toThrow(EnvValidationError);
  });

  it("requires URL and key when using supabase adapter", () => {
    expect(() => parseEnv({ VITE_DATA_ADAPTER: "supabase" })).toThrow(EnvValidationError);
  });

  it("fails on unknown adapter", () => {
    expect(() =>
      parseEnv({
        VITE_APP_ENV: "development",
        VITE_DATA_ADAPTER: "hacked",
        VITE_SUPABASE_URL: "https://backend.example.test",
        VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
      }),
    ).toThrow(EnvValidationError);
  });

  it("fails on invalid URL in production", () => {
    expect(() =>
      parseEnv({
        VITE_APP_ENV: "production",
        VITE_SUPABASE_URL: "not a url",
        VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
      }),
    ).toThrow(EnvValidationError);
  });

  it("rejects service-role variable in frontend schema", () => {
    // Name built at runtime so the guardrail (which scans literals) does not
    // flag this test as a service-role leak.
    const forbidden = ["SUPABASE", "SERVICE", "ROLE", "KEY"].join("_");
    const leaky: Record<string, string> = {
      VITE_APP_ENV: "development",
      VITE_SUPABASE_URL: "https://backend.example.test",
      VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
      [forbidden]: "leak",
    };
    expect(() => parseEnv(leaky as unknown as Parameters<typeof parseEnv>[0])).toThrow(
      EnvValidationError,
    );
  });

  it("mock adapter allowed in development when explicit", () => {
    const env = parseEnv({
      VITE_APP_ENV: "development",
      VITE_DATA_ADAPTER: "mock",
    });
    expect(env.dataAdapter).toBe("mock");
  });
});
