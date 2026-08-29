import { describe, it, expect } from "vitest";
import { mapAuthError } from "./auth-error-mapper";

describe("mapAuthError", () => {
  it.each([
    [
      "invalid_credentials via code",
      { code: "invalid_credentials", message: "" },
      "invalid_credentials",
    ],
    [
      "invalid_credentials via message",
      { message: "Invalid login credentials" },
      "invalid_credentials",
    ],
    ["email_not_confirmed", { message: "Email not confirmed" }, "email_not_confirmed"],
    ["rate_limited via 429", { status: 429, message: "" }, "rate_limited"],
    ["rate_limited via message", { message: "rate limit exceeded" }, "rate_limited"],
    ["user_already_exists", { message: "User already registered" }, "user_already_exists"],
    ["network_error", { message: "Failed to fetch" }, "network_error"],
    ["session_expired via 401", { status: 401, message: "" }, "session_expired"],
    ["session_expired via jwt", { message: "JWT expired" }, "session_expired"],
    ["unknown_error fallback", { message: "boom" }, "unknown_error"],
  ])("%s", (_, input, expected) => {
    expect(mapAuthError(input).code).toBe(expected);
  });

  it("handles null / undefined", () => {
    expect(mapAuthError(null).code).toBe("unknown_error");
    expect(mapAuthError(undefined).code).toBe("unknown_error");
  });

  it("returns i18n key", () => {
    expect(mapAuthError({ code: "invalid_credentials" }).i18nKey).toBe(
      "auth.errors.invalid_credentials",
    );
  });

  it("maps TypeError network failures", () => {
    expect(mapAuthError(new TypeError("Failed to fetch")).code).toBe("network_error");
  });

  it("never surfaces raw messages", () => {
    const err = mapAuthError({ message: "secret internal error trace" });
    expect(Object.values(err)).not.toContain("secret internal error trace");
  });
});
