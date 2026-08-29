import { describe, it, expect } from "vitest";
import { buildDepartmentTree, isMembershipValid, type Department } from "@/domain";

const base = {
  tenantId: "t",
  facilityId: "f",
  code: "X",
  name: "X",
  shortName: null,
  departmentType: "CLINICAL" as const,
  status: "ACTIVE" as const,
  path: "x",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  rowVersion: 1,
};

describe("buildDepartmentTree", () => {
  it("builds nested tree deterministically", () => {
    const items: Department[] = [
      { ...base, id: "b", parentDepartmentId: "a", depth: 1, sortOrder: 1, code: "B" },
      { ...base, id: "a", parentDepartmentId: null, depth: 0, sortOrder: 0, code: "A" },
      { ...base, id: "c", parentDepartmentId: "a", depth: 1, sortOrder: 0, code: "C" },
    ];
    const tree = buildDepartmentTree(items);
    expect(tree.map((n) => n.id)).toEqual(["a"]);
    expect(tree[0].children.map((n) => n.id)).toEqual(["c", "b"]); // sortOrder asc
  });

  it("treats orphans as roots", () => {
    const items: Department[] = [
      { ...base, id: "b", parentDepartmentId: "missing", depth: 1, sortOrder: 0, code: "B" },
    ];
    const tree = buildDepartmentTree(items);
    expect(tree.map((n) => n.id)).toEqual(["b"]);
  });
});

describe("isMembershipValid", () => {
  const now = new Date("2026-08-01T00:00:00.000Z");
  it("returns false when status is not ACTIVE", () => {
    expect(isMembershipValid({ status: "SUSPENDED", validFrom: null, validTo: null, now })).toBe(
      false,
    );
  });
  it("respects validity window", () => {
    expect(
      isMembershipValid({
        status: "ACTIVE",
        validFrom: "2026-01-01T00:00:00.000Z",
        validTo: "2026-12-31T00:00:00.000Z",
        now,
      }),
    ).toBe(true);
    expect(
      isMembershipValid({
        status: "ACTIVE",
        validFrom: "2027-01-01T00:00:00.000Z",
        validTo: null,
        now,
      }),
    ).toBe(false);
    expect(
      isMembershipValid({
        status: "ACTIVE",
        validFrom: null,
        validTo: "2025-12-31T00:00:00.000Z",
        now,
      }),
    ).toBe(false);
  });
});
