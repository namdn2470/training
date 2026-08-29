import { describe, it, expect } from "vitest";
import { createMockAuditAdminRepository } from "@/data/adapters/mock/mock-audit-admin.repository";

describe("mock-audit-admin retentionPolicyUpsert", () => {
  const base = {
    tenantId: "t1",
    eventCategory: "AUTH" as const,
    minRetentionDays: 365,
    legalHold: false,
    status: "ACTIVE" as const,
    description: "d",
  };

  it("p_id=null → creates a new policy row", async () => {
    const repo = createMockAuditAdminRepository();
    await repo.retentionPolicyUpsert({ id: null, ...base });
    await repo.retentionPolicyUpsert({ id: null, ...base, description: "d2" });
    const rows = await repo.listRetentionPolicies();
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.id)).toEqual(expect.arrayContaining(["pol_1", "pol_2"]));
    // Guardrail: passing "" or undefined would previously produce a row with id="" or undefined.
    expect(rows.every((r) => typeof r.id === "string" && r.id.length > 0)).toBe(true);
  });

  it("p_id=<uuid> → updates existing policy in place, no new row", async () => {
    const repo = createMockAuditAdminRepository();
    await repo.retentionPolicyUpsert({ id: null, ...base });
    const [existing] = await repo.listRetentionPolicies();
    await repo.retentionPolicyUpsert({
      id: existing.id,
      ...base,
      minRetentionDays: 999,
      description: "updated",
    });
    const rows = await repo.listRetentionPolicies();
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(existing.id);
    expect(rows[0].min_retention_days).toBe(999);
    expect(rows[0].description).toBe("updated");
  });
});
