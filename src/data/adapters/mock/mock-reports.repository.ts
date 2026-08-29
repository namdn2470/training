import type {
  FacilityDistribution,
  MonthlyBucket,
  RecentEnrollmentRow,
  ReportDateRange,
  ReportsRepository,
  ReportSummary,
  UnitStatRow,
  UpcomingClassRow,
} from "../../contracts/reports-repository";

type ClassRow = {
  id: string;
  tenant_id: string;
  facility_id: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
  code?: string;
  name?: string;
  lecturer?: string;
};

type EnrollRow = {
  id: string;
  tenant_id: string;
  status: string;
  enrolled_at: string | null;
  class_id: string;
  facility_id?: string | null;
  student_name?: string;
  class_name?: string;
  facility_short?: string;
};

type FacilityRow = {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  short_name: string | null;
  facility_type: string | null;
};

type CertRow = {
  id: string;
  tenant_id: string;
  status: string;
  issued_at: string;
};

export interface MockReportsSeed {
  classes?: ClassRow[];
  enrollments?: EnrollRow[];
  facilities?: FacilityRow[];
  certificates?: CertRow[];
}

const inRange = (v: string | null, from: string, to: string) => !!v && v >= from && v <= to;
const inRangeIso = (v: string | null, from: string, to: string) =>
  !!v && v >= `${from}T00:00:00Z` && v <= `${to}T23:59:59Z`;

export function createMockReportsRepository(seed: MockReportsSeed = {}): ReportsRepository {
  const classes = [...(seed.classes ?? [])];
  const enrollments = [...(seed.enrollments ?? [])];
  const facilities = [...(seed.facilities ?? [])];
  const certificates = [...(seed.certificates ?? [])];

  return {
    async getSummary(tenantId, range): Promise<ReportSummary> {
      const { from, to } = range;
      const cls = classes.filter(
        (c) => c.tenant_id === tenantId && inRange(c.start_date, from, to),
      );
      const today = new Date().toISOString().slice(0, 10);
      return {
        classes: cls.length,
        studentsCount: enrollments.filter((e) => e.tenant_id === tenantId).length,
        completed: cls.filter((c) => c.status === "COMPLETED").length,
        certsIssued: certificates.filter(
          (c) =>
            c.tenant_id === tenantId && c.status === "ISSUED" && inRangeIso(c.issued_at, from, to),
        ).length,
        plansCount: enrollments.filter((e) => e.tenant_id === tenantId && e.status === "ENROLLED")
          .length,
        overdue: cls.filter(
          (c) =>
            c.end_date &&
            c.end_date < today &&
            c.status !== "COMPLETED" &&
            c.status !== "CANCELLED",
        ).length,
      };
    },

    async getMonthlySeries(tenantId, year): Promise<MonthlyBucket[]> {
      const from = `${year}-01-01`;
      const to = `${year}-12-31`;
      const buckets: MonthlyBucket[] = Array.from({ length: 12 }, (_, i) => ({
        m: `T${i + 1}`,
        month: i + 1,
        classes: 0,
        students: 0,
      }));
      for (const c of classes) {
        if (c.tenant_id !== tenantId || !inRange(c.start_date, from, to)) continue;
        const m = Number((c.start_date ?? "").slice(5, 7));
        if (m >= 1 && m <= 12) buckets[m - 1].classes++;
      }
      for (const e of enrollments) {
        if (e.tenant_id !== tenantId || !inRangeIso(e.enrolled_at, from, to)) continue;
        const m = Number((e.enrolled_at ?? "").slice(5, 7));
        if (m >= 1 && m <= 12) buckets[m - 1].students++;
      }
      return buckets;
    },

    async getFacilityDistribution(tenantId, range): Promise<FacilityDistribution> {
      const { from, to } = range;
      const classMap = new Map(classes.map((c) => [c.id, c]));
      const nameOf = new Map<string, string>();
      for (const f of facilities.filter((f) => f.tenant_id === tenantId)) {
        nameOf.set(f.id, f.short_name ?? f.name ?? "—");
      }
      const counts = new Map<string, number>();
      for (const e of enrollments) {
        if (e.tenant_id !== tenantId) continue;
        const cls = classMap.get(e.class_id);
        if (!cls || !inRange(cls.start_date, from, to) || !cls.facility_id) continue;
        counts.set(cls.facility_id, (counts.get(cls.facility_id) ?? 0) + 1);
      }
      const total = Array.from(counts.values()).reduce((a, b) => a + b, 0);
      const items = Array.from(counts.entries())
        .map(([id, value]) => ({
          id,
          name: nameOf.get(id) ?? "—",
          value,
          pct: total ? Math.round((value / total) * 100) : 0,
        }))
        .sort((a, b) => b.value - a.value);
      return { items, total };
    },

    async getUpcomingClasses(tenantId, limit): Promise<UpcomingClassRow[]> {
      const today = new Date().toISOString().slice(0, 10);
      return classes
        .filter(
          (c) =>
            c.tenant_id === tenantId &&
            (c.start_date ?? "") >= today &&
            ["OPEN", "DRAFT", "IN_PROGRESS"].includes(c.status),
        )
        .sort((a, b) => (a.start_date ?? "").localeCompare(b.start_date ?? ""))
        .slice(0, limit)
        .map((c) => ({
          code: c.code ?? "",
          name: c.name ?? "",
          date: c.start_date ?? "—",
          lecturer: c.lecturer ?? "—",
          status: c.status.toLowerCase(),
        }));
    },

    async getRecentEnrollments(tenantId, limit): Promise<RecentEnrollmentRow[]> {
      return enrollments
        .filter((e) => e.tenant_id === tenantId)
        .sort((a, b) => (b.enrolled_at ?? "").localeCompare(a.enrolled_at ?? ""))
        .slice(0, limit)
        .map((e) => ({
          time: e.enrolled_at ?? "",
          content: e.class_name ?? "—",
          unit: e.facility_short ?? "—",
          performer: e.student_name ?? "—",
        }));
    },

    async getUnitStats(tenantId, range): Promise<UnitStatRow[]> {
      const { from, to } = range;
      const classesByFac = new Map<string, number>();
      const completedByFac = new Map<string, number>();
      const classMap = new Map(classes.map((c) => [c.id, c]));
      for (const c of classes) {
        if (c.tenant_id !== tenantId || !inRange(c.start_date, from, to) || !c.facility_id)
          continue;
        classesByFac.set(c.facility_id, (classesByFac.get(c.facility_id) ?? 0) + 1);
      }
      for (const e of enrollments) {
        if (e.tenant_id !== tenantId || e.status !== "COMPLETED") continue;
        const cls = classMap.get(e.class_id);
        if (!cls || !inRange(cls.start_date, from, to) || !cls.facility_id) continue;
        completedByFac.set(cls.facility_id, (completedByFac.get(cls.facility_id) ?? 0) + 1);
      }
      return facilities
        .filter((f) => f.tenant_id === tenantId)
        .map((f) => ({
          code: f.code,
          name: f.short_name ?? f.name,
          level: f.facility_type ?? "—",
          plans: classesByFac.get(f.id) ?? 0,
          recs: completedByFac.get(f.id) ?? 0,
        }));
    },
  };
}
