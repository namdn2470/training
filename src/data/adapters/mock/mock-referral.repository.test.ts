import { describe, it, expect } from "vitest";
import { createMockReferralRepository } from "@/data/adapters/mock/mock-referral.repository";

const T = "tenant-1";

describe("mock-referral units CRUD", () => {
  it("upsert without id creates a new unit; upsert with id updates in place", async () => {
    const repo = createMockReferralRepository();
    await repo.upsertUnit(T, { code: "U1", name: "Đơn vị 1", level: "PROVINCIAL" });
    const [u] = await repo.listUnits(T);
    expect(u.code).toBe("U1");
    expect(u.name).toBe("Đơn vị 1");
    await repo.upsertUnit(T, { id: u.id, code: "U1", name: "Đơn vị 1 - Đã sửa" });
    const after = await repo.listUnits(T);
    expect(after).toHaveLength(1);
    expect(after[0].name).toBe("Đơn vị 1 - Đã sửa");
  });

  it("deleteUnit removes only the target row and is tenant-scoped on list", async () => {
    const repo = createMockReferralRepository();
    await repo.upsertUnit(T, { code: "A", name: "A" });
    await repo.upsertUnit(T, { code: "B", name: "B" });
    await repo.upsertUnit("tenant-2", { code: "X", name: "X" });
    const rows = await repo.listUnits(T);
    expect(rows).toHaveLength(2);
    await repo.deleteUnit(rows[0].id);
    const afterT = await repo.listUnits(T);
    const afterOther = await repo.listUnits("tenant-2");
    expect(afterT).toHaveLength(1);
    expect(afterOther).toHaveLength(1);
  });
});

describe("mock-referral plans/activities/recommendations CRUD", () => {
  it("plan upsert creates then updates, delete removes", async () => {
    const repo = createMockReferralRepository();
    await repo.upsertPlan(T, { code: "P1", title: "Plan" });
    const [p] = await repo.listPlans(T);
    await repo.upsertPlan(T, { id: p.id, title: "Plan v2" });
    const after = await repo.listPlans(T);
    expect(after[0].title).toBe("Plan v2");
    await repo.deletePlan(p.id);
    expect(await repo.listPlans(T)).toHaveLength(0);
  });

  it("activity upsert + delete", async () => {
    const repo = createMockReferralRepository();
    await repo.upsertActivity(T, { title: "Giám sát", activity_type: "SUPERVISION" });
    const [a] = await repo.listActivities(T);
    expect(a.activity_type).toBe("SUPERVISION");
    await repo.upsertActivity(T, { id: a.id, title: "Giám sát v2" });
    expect((await repo.listActivities(T))[0].title).toBe("Giám sát v2");
    await repo.deleteActivity(a.id);
    expect(await repo.listActivities(T)).toHaveLength(0);
  });

  it("recommendation upsert defaults and delete", async () => {
    const repo = createMockReferralRepository();
    await repo.upsertRecommendation(T, { code: "R1", title: "Rec" });
    const [r] = await repo.listRecommendations(T);
    expect(r.priority).toBe("MEDIUM");
    expect(r.status).toBe("PENDING");
    await repo.deleteRecommendation(r.id);
    expect(await repo.listRecommendations(T)).toHaveLength(0);
  });
});

describe("mock-referral transitionStatus + status history", () => {
  it("transitionStatus appends a history row that listStatusHistory returns", async () => {
    const repo = createMockReferralRepository();
    await repo.upsertPlan(T, { code: "P1", title: "Plan" });
    const [p] = await repo.listPlans(T);
    await repo.transitionStatus({
      entityType: "plan",
      entityId: p.id,
      newStatus: "ONGOING",
      note: "kick-off",
    });
    const hist = await repo.listStatusHistory(T, "plan", p.id);
    expect(hist).toHaveLength(1);
    expect(hist[0].new_status).toBe("ONGOING");
    expect(hist[0].note).toBe("kick-off");
    expect(hist[0].entity_type).toBe("plan");
  });

  it("listStatusHistory filters by entity_type + entity_id", async () => {
    const repo = createMockReferralRepository();
    await repo.transitionStatus({ entityType: "plan", entityId: "p-1", newStatus: "ONGOING" });
    await repo.transitionStatus({
      entityType: "activity",
      entityId: "p-1",
      newStatus: "IN_PROGRESS",
    });
    const planHist = await repo.listStatusHistory(T, "plan", "p-1");
    const actHist = await repo.listStatusHistory(T, "activity", "p-1");
    expect(planHist).toHaveLength(1);
    expect(actHist).toHaveLength(1);
    expect(planHist[0].new_status).toBe("ONGOING");
    expect(actHist[0].new_status).toBe("IN_PROGRESS");
  });
});
