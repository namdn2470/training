import { describe, it, expect } from "vitest";
import { createMockOrganizationRepository } from "./mock-organization.repository";

describe("mock organization repository", () => {
  const repo = createMockOrganizationRepository();

  it("lists tenants", async () => {
    const r = await repo.listTenants();
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.length).toBeGreaterThan(0);
  });

  it("filters facilities by tenant", async () => {
    const r = await repo.listFacilities({ tenantId: "t-prov-01" });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.every((f) => f.tenantId === "t-prov-01")).toBe(true);
  });

  it("filters departments by (tenant, facility)", async () => {
    const r = await repo.listDepartments({ tenantId: "t-prov-01", facilityId: "f-main" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.length).toBeGreaterThan(0);
      expect(r.value.every((d) => d.tenantId === "t-prov-01" && d.facilityId === "f-main")).toBe(
        true,
      );
    }
  });

  it("returns null for unknown ids", async () => {
    const t = await repo.getTenantById("nope");
    const f = await repo.getFacilityById("nope");
    const d = await repo.getDepartmentById("nope");
    if (t.ok) expect(t.value).toBeNull();
    if (f.ok) expect(f.value).toBeNull();
    if (d.ok) expect(d.value).toBeNull();
  });
});
