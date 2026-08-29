import { supabaseClient } from "@/data/client/supabase-client";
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

const isoDay = (d: string) => `${d}T00:00:00Z`;
const isoEnd = (d: string) => `${d}T23:59:59Z`;

export function createSupabaseReportsRepository(): ReportsRepository {
  return {
    async getSummary(tenantId, range): Promise<ReportSummary> {
      const { from, to } = range;
      const [classes, students, certs, enrollments] = await Promise.all([
        supabaseClient
          .from("training_classes")
          .select("id,status,start_date,end_date", { count: "exact" })
          .eq("tenant_id", tenantId)
          .gte("start_date", from)
          .lte("start_date", to),
        supabaseClient
          .from("training_enrollments")
          .select("id,status", { count: "exact", head: true })
          .eq("tenant_id", tenantId),
        supabaseClient
          .from("training_certificates")
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenantId)
          .eq("status", "ISSUED")
          .gte("issued_at", isoDay(from))
          .lte("issued_at", isoEnd(to)),
        supabaseClient
          .from("training_enrollments")
          .select("status", { count: "exact" })
          .eq("tenant_id", tenantId)
          .eq("status", "ENROLLED"),
      ]);
      const clsRows = classes.data ?? [];
      const totalClasses = classes.count ?? clsRows.length;
      const completed = clsRows.filter((c) => c.status === "COMPLETED").length;
      const today = new Date().toISOString().slice(0, 10);
      const overdue = clsRows.filter(
        (c) =>
          c.end_date && c.end_date < today && c.status !== "COMPLETED" && c.status !== "CANCELLED",
      ).length;
      return {
        classes: totalClasses,
        studentsCount: students.count ?? 0,
        completed,
        certsIssued: certs.count ?? 0,
        plansCount: enrollments.count ?? 0,
        overdue,
      };
    },

    async getMonthlySeries(tenantId, year): Promise<MonthlyBucket[]> {
      const from = `${year}-01-01`;
      const to = `${year}-12-31`;
      const [cls, enr] = await Promise.all([
        supabaseClient
          .from("training_classes")
          .select("id,start_date")
          .eq("tenant_id", tenantId)
          .gte("start_date", from)
          .lte("start_date", to),
        supabaseClient
          .from("training_enrollments")
          .select("enrolled_at")
          .eq("tenant_id", tenantId)
          .gte("enrolled_at", isoDay(from))
          .lte("enrolled_at", isoEnd(to)),
      ]);
      const buckets: MonthlyBucket[] = Array.from({ length: 12 }, (_, i) => ({
        m: `T${i + 1}`,
        month: i + 1,
        classes: 0,
        students: 0,
      }));
      for (const row of cls.data ?? []) {
        if (!row.start_date) continue;
        const m = Number(row.start_date.slice(5, 7));
        if (m >= 1 && m <= 12) buckets[m - 1].classes++;
      }
      for (const row of enr.data ?? []) {
        if (!row.enrolled_at) continue;
        const m = Number(row.enrolled_at.slice(5, 7));
        if (m >= 1 && m <= 12) buckets[m - 1].students++;
      }
      return buckets;
    },

    async getFacilityDistribution(tenantId, range): Promise<FacilityDistribution> {
      const { from, to } = range;
      const [facilities, enrollments] = await Promise.all([
        supabaseClient.from("facilities").select("id,name,short_name").eq("tenant_id", tenantId),
        supabaseClient
          .from("training_enrollments")
          .select("id, training_classes!inner(facility_id, start_date)")
          .eq("tenant_id", tenantId)
          .gte("training_classes.start_date", from)
          .lte("training_classes.start_date", to),
      ]);
      const nameOf = new Map<string, string>();
      for (const f of facilities.data ?? []) nameOf.set(f.id, f.short_name ?? f.name ?? "—");
      const counts = new Map<string, number>();
      for (const row of (enrollments.data ?? []) as Array<{
        training_classes: { facility_id: string | null } | null;
      }>) {
        const fid = row.training_classes?.facility_id;
        if (!fid) continue;
        counts.set(fid, (counts.get(fid) ?? 0) + 1);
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
      const { data } = await supabaseClient
        .from("training_classes")
        .select(
          "id,code,name,start_date,status,training_class_lecturers(training_lecturers(full_name))",
        )
        .eq("tenant_id", tenantId)
        .gte("start_date", today)
        .in("status", ["OPEN", "DRAFT", "IN_PROGRESS"])
        .order("start_date", { ascending: true })
        .limit(limit);
      return (data ?? []).map((c) => {
        const rel = (
          c as unknown as {
            training_class_lecturers?: Array<{
              training_lecturers?: { full_name?: string } | null;
            }>;
          }
        ).training_class_lecturers;
        const lecturer = rel?.[0]?.training_lecturers?.full_name ?? "—";
        return {
          code: c.code,
          name: c.name,
          date: c.start_date ?? "—",
          lecturer,
          status: (c.status ?? "").toLowerCase(),
        };
      });
    },

    async getRecentEnrollments(tenantId, limit): Promise<RecentEnrollmentRow[]> {
      const { data } = await supabaseClient
        .from("training_enrollments")
        .select(
          "enrolled_at, training_students(full_name, facilities(short_name,name)), training_classes(name)",
        )
        .eq("tenant_id", tenantId)
        .order("enrolled_at", { ascending: false })
        .limit(limit);
      type Row = {
        enrolled_at: string | null;
        training_students: {
          full_name?: string;
          facilities?: { short_name?: string; name?: string } | null;
        } | null;
        training_classes: { name?: string } | null;
      };
      return ((data ?? []) as unknown as Row[]).map((r) => ({
        time: r.enrolled_at ?? "",
        content: r.training_classes?.name ?? "—",
        unit:
          r.training_students?.facilities?.short_name ??
          r.training_students?.facilities?.name ??
          "—",
        performer: r.training_students?.full_name ?? "—",
      }));
    },

    async getUnitStats(tenantId, range): Promise<UnitStatRow[]> {
      const { from, to } = range;
      const [facilities, classes, enrollments] = await Promise.all([
        supabaseClient
          .from("facilities")
          .select("id,code,name,short_name,facility_type")
          .eq("tenant_id", tenantId),
        supabaseClient
          .from("training_classes")
          .select("id,facility_id,status")
          .eq("tenant_id", tenantId)
          .gte("start_date", from)
          .lte("start_date", to),
        supabaseClient
          .from("training_enrollments")
          .select("id,status,training_classes!inner(facility_id,start_date)")
          .eq("tenant_id", tenantId)
          .gte("training_classes.start_date", from)
          .lte("training_classes.start_date", to),
      ]);
      const classesByFac = new Map<string, number>();
      const completedByFac = new Map<string, number>();
      for (const c of classes.data ?? []) {
        if (!c.facility_id) continue;
        classesByFac.set(c.facility_id, (classesByFac.get(c.facility_id) ?? 0) + 1);
      }
      for (const e of (enrollments.data ?? []) as Array<{
        status: string;
        training_classes: { facility_id: string | null } | null;
      }>) {
        const fid = e.training_classes?.facility_id;
        if (!fid) continue;
        if (e.status === "COMPLETED") completedByFac.set(fid, (completedByFac.get(fid) ?? 0) + 1);
      }
      return (facilities.data ?? []).map((f) => ({
        code: f.code,
        name: f.short_name ?? f.name,
        level: f.facility_type ?? "—",
        plans: classesByFac.get(f.id) ?? 0,
        recs: completedByFac.get(f.id) ?? 0,
      }));
    },
  };
}
