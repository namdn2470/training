import { describe, it, expect } from "vitest";
import { createPermissionEvaluator } from "./permission-service";
import { PERMISSIONS } from "./permissions";
import { ROLE_CODES } from "./roles";

describe("createPermissionEvaluator", () => {
  it("returns false for permissions not granted", () => {
    const ev = createPermissionEvaluator({ roleCodes: [], permissionCodes: [] });
    expect(ev.hasPermission(PERMISSIONS.DASHBOARD_VIEW)).toBe(false);
  });

  it("returns true when the permission is in the set", () => {
    const ev = createPermissionEvaluator({
      roleCodes: [],
      permissionCodes: [PERMISSIONS.DASHBOARD_VIEW],
    });
    expect(ev.hasPermission(PERMISSIONS.DASHBOARD_VIEW)).toBe(true);
    expect(ev.hasPermission(PERMISSIONS.RESULTS_VIEW)).toBe(false);
  });

  it("SYSTEM_ADMIN short-circuits to true for any known permission", () => {
    const ev = createPermissionEvaluator({
      roleCodes: [ROLE_CODES.SYSTEM_ADMIN],
      permissionCodes: [],
    });
    expect(ev.hasPermission(PERMISSIONS.RESULTS_LOCK)).toBe(true);
    expect(ev.hasPermission(PERMISSIONS.USERS_MANAGE)).toBe(true);
  });

  it("hasAnyPermission short-circuits on first hit", () => {
    const ev = createPermissionEvaluator({
      roleCodes: [],
      permissionCodes: [PERMISSIONS.REPORTS_EXPORT],
    });
    expect(ev.hasAnyPermission([PERMISSIONS.USERS_MANAGE, PERMISSIONS.REPORTS_EXPORT])).toBe(true);
    expect(ev.hasAnyPermission([])).toBe(false);
  });

  it("hasAllPermissions requires all", () => {
    const ev = createPermissionEvaluator({
      roleCodes: [],
      permissionCodes: [PERMISSIONS.REPORTS_EXPORT, PERMISSIONS.REPORTS_TRAINING_VIEW],
    });
    expect(
      ev.hasAllPermissions([PERMISSIONS.REPORTS_EXPORT, PERMISSIONS.REPORTS_TRAINING_VIEW]),
    ).toBe(true);
    expect(ev.hasAllPermissions([PERMISSIONS.REPORTS_EXPORT, PERMISSIONS.USERS_MANAGE])).toBe(
      false,
    );
    // vacuous truth
    expect(ev.hasAllPermissions([])).toBe(true);
  });

  it("rejects unknown permission strings", () => {
    const ev = createPermissionEvaluator({
      roleCodes: [ROLE_CODES.SYSTEM_ADMIN],
      permissionCodes: [],
    });
    // @ts-expect-error - intentionally passing an unknown code
    expect(ev.hasPermission("does.not.exist")).toBe(false);
  });
});
