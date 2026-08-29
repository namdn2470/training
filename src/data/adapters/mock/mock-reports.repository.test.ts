import { describe, expect, it } from "vitest";
import { createMockReportsRepository } from "./mock-reports.repository";

const TENANT = "t1";
const RANGE = { from: "2025-01-01", to: "2025-12-31" };

describe("mock-reports.repository", () => {
  it("aggregates summary and monthly series", async () => {
    const repo = createMockReportsRepository({
      classes: [
        {
          id: "c1",
          tenant_id: TENANT,
          facility_id: "f1",
          status: "COMPLETED",
          start_date: "2025-03-10",
          end_date: "2025-03-20",
        },
        {
          id: "c2",
          tenant_id: TENANT,
          facility_id: "f1",
          status: "OPEN",
          start_date: "2025-06-01",
          end_date: null,
        },
      ],
      enrollments: [
        {
          id: "e1",
          tenant_id: TENANT,
          class_id: "c1",
          status: "COMPLETED",
          enrolled_at: "2025-03-01T00:00:00Z",
        },
        {
          id: "e2",
          tenant_id: TENANT,
          class_id: "c2",
          status: "ENROLLED",
          enrolled_at: "2025-06-01T00:00:00Z",
        },
      ],
      certificates: [
        { id: "cert1", tenant_id: TENANT, status: "ISSUED", issued_at: "2025-03-25T00:00:00Z" },
      ],
    });

    const s = await repo.getSummary(TENANT, RANGE);
    expect(s.classes).toBe(2);
    expect(s.completed).toBe(1);
    expect(s.certsIssued).toBe(1);
    expect(s.plansCount).toBe(1);
    expect(s.studentsCount).toBe(2);

    const buckets = await repo.getMonthlySeries(TENANT, 2025);
    expect(buckets[2].classes).toBe(1); // March
    expect(buckets[5].classes).toBe(1); // June
    expect(buckets[2].students).toBe(1);
  });

  it("computes facility distribution and unit stats", async () => {
    const repo = createMockReportsRepository({
      classes: [
        {
          id: "c1",
          tenant_id: TENANT,
          facility_id: "f1",
          status: "OPEN",
          start_date: "2025-04-01",
          end_date: null,
        },
      ],
      enrollments: [
        {
          id: "e1",
          tenant_id: TENANT,
          class_id: "c1",
          status: "COMPLETED",
          enrolled_at: "2025-04-02T00:00:00Z",
        },
        {
          id: "e2",
          tenant_id: TENANT,
          class_id: "c1",
          status: "ENROLLED",
          enrolled_at: "2025-04-03T00:00:00Z",
        },
      ],
      facilities: [
        {
          id: "f1",
          tenant_id: TENANT,
          code: "F1",
          name: "Bệnh viện A",
          short_name: "BV A",
          facility_type: "HOSPITAL",
        },
      ],
    });

    const dist = await repo.getFacilityDistribution(TENANT, RANGE);
    expect(dist.total).toBe(2);
    expect(dist.items[0]).toMatchObject({ id: "f1", value: 2, pct: 100 });

    const units = await repo.getUnitStats(TENANT, RANGE);
    expect(units[0]).toMatchObject({ code: "F1", plans: 1, recs: 1 });
  });

  it("filters upcoming and recent by tenant", async () => {
    const future = "2099-01-01";
    const repo = createMockReportsRepository({
      classes: [
        {
          id: "c1",
          tenant_id: TENANT,
          facility_id: null,
          status: "OPEN",
          start_date: future,
          end_date: null,
          code: "K1",
          name: "Lớp X",
          lecturer: "GV",
        },
        {
          id: "c2",
          tenant_id: "other",
          facility_id: null,
          status: "OPEN",
          start_date: future,
          end_date: null,
          code: "K2",
          name: "Lớp Y",
        },
      ],
      enrollments: [
        {
          id: "e1",
          tenant_id: TENANT,
          class_id: "c1",
          status: "ENROLLED",
          enrolled_at: "2025-05-01T00:00:00Z",
          student_name: "Nguyễn A",
          class_name: "Lớp X",
          facility_short: "BV A",
        },
      ],
    });

    const up = await repo.getUpcomingClasses(TENANT, 5);
    expect(up).toHaveLength(1);
    expect(up[0].code).toBe("K1");

    const recent = await repo.getRecentEnrollments(TENANT, 5);
    expect(recent[0].performer).toBe("Nguyễn A");
  });
});
