import { describe, it, expect } from "vitest";
import { filterNavigation, findRouteRule, NAVIGATION } from "@/config/navigation";
import { createPermissionEvaluator, PERMISSIONS, ROLE_CODES } from "@/features/authorization";

describe("navigation filter", () => {
  it("hides items without permission", () => {
    const ev = createPermissionEvaluator({
      roleCodes: [],
      permissionCodes: [PERMISSIONS.DASHBOARD_VIEW],
    });
    const items = filterNavigation(NAVIGATION, ev);
    const ids = items.map((i) => i.id);
    expect(ids).toContain("dashboard");
    expect(ids).not.toContain("training");
    expect(ids).not.toContain("admin");
  });

  it("keeps groups when at least one child is allowed", () => {
    const ev = createPermissionEvaluator({
      roleCodes: [],
      permissionCodes: [PERMISSIONS.TRAINING_CLASSES_VIEW],
    });
    const items = filterNavigation(NAVIGATION, ev);
    const training = items.find((i) => i.id === "training");
    expect(training).toBeTruthy();
    // Theo thiết kế, "buổi học" (sessions) và "lớp" (classes) dùng chung
    // TRAINING_CLASSES_VIEW — không có permission code riêng cho sessions
    // ở cả frontend PERMISSIONS lẫn backend BACKEND_PERMISSIONS, và route
    // /dao-tao/buoi-hoc (xem _authenticated.dao-tao.buoi-hoc.tsx +
    // ROUTE_PERMISSION_RULES) được gate bằng TRAINING_CLASSES_VIEW.
    expect(training!.children!.map((c) => c.id)).toEqual(["training.classes", "training.sessions"]);
  });

  it("SYSTEM_ADMIN sees every group", () => {
    const ev = createPermissionEvaluator({
      roleCodes: [ROLE_CODES.SYSTEM_ADMIN],
      permissionCodes: [],
    });
    const items = filterNavigation(NAVIGATION, ev);
    expect(items.length).toBe(NAVIGATION.length);
    expect(items.find((i) => i.id === "admin")).toBeTruthy();
  });

  it("does not mutate the source", () => {
    const before = JSON.stringify(NAVIGATION.map((n) => n.id));
    const ev = createPermissionEvaluator({ roleCodes: [], permissionCodes: [] });
    filterNavigation(NAVIGATION, ev);
    expect(JSON.stringify(NAVIGATION.map((n) => n.id))).toBe(before);
  });
});

describe("findRouteRule", () => {
  it("matches by longest prefix", () => {
    expect(findRouteRule("/dao-tao/lop")!.permission).toBe(PERMISSIONS.TRAINING_CLASSES_VIEW);
    expect(findRouteRule("/dao-tao/lop/123")!.permission).toBe(PERMISSIONS.TRAINING_CLASSES_VIEW);
  });
  it("returns null for unmatched paths", () => {
    expect(findRouteRule("/auth/login")).toBeNull();
    expect(findRouteRule("/unknown")).toBeNull();
  });
  it("returns rule with anyOf for /quan-tri", () => {
    const rule = findRouteRule("/quan-tri");
    expect(rule!.anyOf).toContain(PERMISSIONS.USERS_MANAGE);
  });
});
