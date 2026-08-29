import { describe, it, expect } from "vitest";
import {
  resolveMockAuthorization,
  isMockAuthorizationEnabled,
  isProductionEnvironment,
} from "./mock-authorization-adapter";
import { PERMISSIONS } from "@/features/authorization";

describe("isProductionEnvironment", () => {
  it("detects MODE=production", () => {
    expect(isProductionEnvironment({ MODE: "production" })).toBe(true);
    expect(isProductionEnvironment({ MODE: "development" })).toBe(false);
  });
  it("detects PROD flag", () => {
    expect(isProductionEnvironment({ PROD: true })).toBe(true);
    expect(isProductionEnvironment({ PROD: false })).toBe(false);
  });
  it("defaults to false", () => {
    expect(isProductionEnvironment({})).toBe(false);
  });
});

describe("isMockAuthorizationEnabled", () => {
  it("defaults to enabled outside production", () => {
    expect(isMockAuthorizationEnabled({})).toBe(true);
  });
  it("disables in production regardless of opt-in", () => {
    expect(isMockAuthorizationEnabled({ MODE: "production" })).toBe(false);
    expect(
      isMockAuthorizationEnabled({ MODE: "production", VITE_USE_MOCK_AUTHORIZATION: "true" }),
    ).toBe(false);
  });
  it("disables when VITE_USE_MOCK_AUTHORIZATION is falsy", () => {
    expect(isMockAuthorizationEnabled({ VITE_USE_MOCK_AUTHORIZATION: "false" })).toBe(false);
    expect(isMockAuthorizationEnabled({ VITE_USE_MOCK_AUTHORIZATION: "0" })).toBe(false);
    expect(isMockAuthorizationEnabled({ VITE_USE_MOCK_AUTHORIZATION: false })).toBe(false);
  });
});

describe("resolveMockAuthorization", () => {
  it("returns null when disabled", () => {
    expect(resolveMockAuthorization("training@hospital.local", { enabled: false })).toBeNull();
    expect(resolveMockAuthorization(null, { enabled: false })).toBeNull();
  });

  it("fails closed in production even for known accounts", () => {
    expect(
      resolveMockAuthorization("admin@hospital.local", { env: { MODE: "production" } }),
    ).toBeNull();
  });

  it("resolves known emails to role + derived permissions", () => {
    const res = resolveMockAuthorization("training@hospital.local", { enabled: true });
    expect(res).not.toBeNull();
    expect(res!.roleCodes).toEqual(["TRAINING_MANAGER"]);
    expect(res!.permissionCodes).toContain(PERMISSIONS.TRAINING_CLASSES_APPROVE);
    expect(res!.permissionCodes).not.toContain(PERMISSIONS.USERS_MANAGE);
  });

  it("default-deny for unknown emails (no SYSTEM_ADMIN fallback)", () => {
    const res = resolveMockAuthorization("nobody@example.com", { enabled: true });
    expect(res).not.toBeNull();
    expect(res!.roleCodes).toEqual([]);
    expect(res!.permissionCodes).toEqual([]);
  });

  it("default-deny for null/empty email", () => {
    const res = resolveMockAuthorization(null, { enabled: true });
    expect(res!.roleCodes).toEqual([]);
    expect(res!.permissionCodes).toEqual([]);
  });

  it("honors VITE_MOCK_DEFAULT_ROLE when set to a valid role", () => {
    const res = resolveMockAuthorization("nobody@example.com", {
      env: { VITE_MOCK_DEFAULT_ROLE: "DEPARTMENT_HEAD" },
    });
    expect(res!.roleCodes).toEqual(["DEPARTMENT_HEAD"]);
    expect(res!.permissionCodes.length).toBeGreaterThan(0);
    expect(res!.permissionCodes).not.toContain(PERMISSIONS.USERS_MANAGE);
  });

  it("ignores invalid VITE_MOCK_DEFAULT_ROLE values", () => {
    const res = resolveMockAuthorization("nobody@example.com", {
      env: { VITE_MOCK_DEFAULT_ROLE: "NOT_A_ROLE" },
    });
    expect(res!.roleCodes).toEqual([]);
  });
});
