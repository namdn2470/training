import { describe, it, expect } from "vitest";
import { mapSupabaseError } from "./map-supabase-error";

describe("mapSupabaseError", () => {
  it("maps SQLSTATE 23505 to CONFLICT", () => {
    expect(mapSupabaseError({ code: "23505" }).code).toBe("CONFLICT");
  });

  it("maps SQLSTATE 42501 to PERMISSION_DENIED", () => {
    expect(mapSupabaseError({ code: "42501" }).code).toBe("PERMISSION_DENIED");
  });

  it("maps PGRST116 to NOT_FOUND", () => {
    expect(mapSupabaseError({ code: "PGRST116" }).code).toBe("NOT_FOUND");
  });

  it("maps HTTP 401 to UNAUTHENTICATED", () => {
    expect(mapSupabaseError({ status: 401 }).code).toBe("UNAUTHENTICATED");
  });

  it("maps HTTP 5xx to SERVICE_UNAVAILABLE (retryable)", () => {
    const e = mapSupabaseError({ status: 503 });
    expect(e.code).toBe("SERVICE_UNAVAILABLE");
    expect(e.retryable).toBe(true);
  });

  it("maps TypeError to NETWORK_ERROR", () => {
    expect(mapSupabaseError(new TypeError("Failed to fetch")).code).toBe("NETWORK_ERROR");
  });

  it("maps RLS message to PERMISSION_DENIED", () => {
    expect(mapSupabaseError({ message: "row-level security policy violated" }).code).toBe(
      "PERMISSION_DENIED",
    );
  });

  it("falls through to INTERNAL_ERROR for unknown shapes", () => {
    expect(mapSupabaseError({ foo: "bar" }).code).toBe("INTERNAL_ERROR");
  });

  it("never surfaces raw message in the returned error", () => {
    const e = mapSupabaseError({ message: "secret table_users leaked", status: 500 });
    expect(JSON.stringify(e)).not.toContain("secret");
  });
});
