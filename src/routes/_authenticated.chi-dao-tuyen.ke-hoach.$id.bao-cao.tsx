import { createFileRoute, useParams } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import {
  useReferralPlan,
  useReferralPlanGoals,
  useActivitiesByPlan,
  usePlanChangeHistory,
  useReferralRecommendations,
  type ReferralPlanGoal,
} from "@/features/referral/use-referral";

const REC_STATUS_LABEL: Record<string, string> = {
  PENDING: "Chờ xử lý",
  IN_PROGRESS: "Đang xử lý",
  RESOLVED: "Đã giải quyết",
  OVERDUE: "Quá hạn",
  REJECTED: "Từ chối",
};
const REC_PRIORITY_LABEL: Record<string, string> = {
  LOW: "Thấp",
  MEDIUM: "Trung bình",
  HIGH: "Cao",
  URGENT: "Khẩn cấp",
};

export const Route = createFileRoute("/_authenticated/chi-dao-tuyen/ke-hoach/$id/bao-cao")({
  head: () => ({ meta: [{ title: "Báo cáo tiến độ kế hoạch" }] }),
  component: PlanReportPage,
});

const GOAL_STATUS_LABEL: Record<string, string> = {
  PENDING: "Chờ",
  IN_PROGRESS: "Đang làm",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã huỷ",
};
const ACTIVITY_STATUS_LABEL: Record<string, string> = {
  PLANNED: "Lên kế hoạch",
  IN_PROGRESS: "Đang thực hiện",
  DONE: "Đã xong",
  CANCELLED: "Đã huỷ",
};

function computeGoalAutoPercent(g: ReferralPlanGoal): number {
  const target = g.target_value ?? 0;
  const actual = g.actual_value ?? 0;
  if (target <= 0) return g.status === "COMPLETED" ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round((actual / target) * 100)));
}
function effectiveGoalPercent(g: ReferralPlanGoal): number {
  return g.progress_override_percent ?? computeGoalAutoPercent(g);
}

function PlanReportPage() {
  const { id } = useParams({ from: "/_authenticated/chi-dao-tuyen/ke-hoach/$id/bao-cao" });
  const { user } = useAuth();
  const org = useOrganizationContext(user?.id ?? null);
  const tenantId = org.data?.primaryTenantId ?? null;

  const planQ = useReferralPlan(tenantId, id);
  const goalsQ = useReferralPlanGoals(tenantId, id);
  const activitiesQ = useActivitiesByPlan(tenantId, id);
  const historyQ = usePlanChangeHistory(tenantId, id);
  const recsQ = useReferralRecommendations(tenantId);

  const plan = planQ.data;
  const goals = useMemo(() => goalsQ.data ?? [], [goalsQ.data]);
  const activities = useMemo(() => activitiesQ.data ?? [], [activitiesQ.data]);
  const history = historyQ.data ?? [];
  const recommendations = useMemo(
    () => (recsQ.data ?? []).filter((r) => r.plan_id === id),
    [recsQ.data, id],
  );

  const autoPlanProgress = useMemo(() => {
    if (goals.length === 0) return 0;
    const sum = goals.reduce((acc, g) => acc + effectiveGoalPercent(g), 0);
    return Math.round(sum / goals.length);
  }, [goals]);
  const effectivePlanProgress = plan?.progress_override_percent ?? autoPlanProgress;

  const ready =
    !planQ.isLoading &&
    !goalsQ.isLoading &&
    !activitiesQ.isLoading &&
    !historyQ.isLoading &&
    !recsQ.isLoading &&
    !!plan;

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [ready]);

  if (!plan) {
    return <div className="p-8 text-sm">Đang tải báo cáo…</div>;
  }

  const now = new Date().toLocaleString("vi-VN");

  return (
    <div className="report-root">
      <style>{`
        @page { size: A4; margin: 18mm 16mm; }
        @media print {
          html, body { background: #fff !important; }
          .no-print { display: none !important; }
        }
        .report-root {
          font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
          color: #111827;
          background: #fff;
          max-width: 800px;
          margin: 0 auto;
          padding: 24px;
          font-size: 12px;
          line-height: 1.5;
        }
        .report-root h1 { font-size: 20px; margin: 0 0 4px; font-weight: 600; }
        .report-root h2 { font-size: 14px; margin: 20px 0 8px; font-weight: 600; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
        .report-root .muted { color: #6b7280; font-size: 11px; }
        .report-root .kpi { display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; border: 1px solid #e5e7eb; border-radius: 6px; margin: 12px 0; }
        .report-root .kpi .big { font-size: 24px; font-weight: 600; }
        .report-root table { width: 100%; border-collapse: collapse; margin: 6px 0 12px; }
        .report-root th, .report-root td { border: 1px solid #e5e7eb; padding: 6px 8px; text-align: left; vertical-align: top; font-size: 11px; }
        .report-root th { background: #f9fafb; font-weight: 600; }
        .report-root .bar { position: relative; height: 6px; background: #e5e7eb; border-radius: 3px; overflow: hidden; min-width: 60px; }
        .report-root .bar > span { position: absolute; left: 0; top: 0; bottom: 0; background: #1f2937; }
        .report-root .badge { display: inline-block; padding: 1px 6px; border-radius: 3px; font-size: 10px; border: 1px solid #d1d5db; background: #f9fafb; }
        .report-root .toolbar { position: sticky; top: 0; background: #fff; padding: 8px 0 16px; display: flex; gap: 8px; justify-content: flex-end; }
        .report-root .toolbar button { padding: 6px 12px; font-size: 12px; border: 1px solid #d1d5db; background: #fff; border-radius: 4px; cursor: pointer; }
        .report-root .toolbar button:hover { background: #f3f4f6; }
        .report-root .signatures { display: flex; justify-content: space-around; margin-top: 40px; page-break-inside: avoid; }
        .report-root .sig { text-align: center; width: 40%; }
        .report-root .sig .role { font-weight: 600; margin-bottom: 60px; }
        .report-root .sig .name { border-top: 1px solid #9ca3af; padding-top: 4px; }
      `}</style>

      <div className="toolbar no-print">
        <button type="button" onClick={() => window.print()}>
          In / Lưu PDF
        </button>
        <button type="button" onClick={() => window.close()}>
          Đóng
        </button>
      </div>

      <div style={{ textAlign: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 1 }}>
          Báo cáo tiến độ kế hoạch chỉ đạo tuyến
        </div>
        <h1>{plan.title}</h1>
        <div className="muted">
          Mã: {plan.code} · Xuất lúc {now}
        </div>
      </div>

      <h2>Thông tin chung</h2>
      <table>
        <tbody>
          <tr>
            <th style={{ width: "30%" }}>Mã kế hoạch</th>
            <td>{plan.code}</td>
          </tr>
          <tr>
            <th>Tên kế hoạch</th>
            <td>{plan.title}</td>
          </tr>
          <tr>
            <th>Thời gian</th>
            <td>
              {plan.start_date ?? "—"} → {plan.end_date ?? "—"}
            </td>
          </tr>
          <tr>
            <th>Trạng thái</th>
            <td>{plan.status}</td>
          </tr>
          {plan.description && (
            <tr>
              <th>Mô tả</th>
              <td style={{ whiteSpace: "pre-wrap" }}>{plan.description}</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="kpi">
        <div>
          <div className="muted">Tiến độ tổng thể</div>
          <div className="big">{effectivePlanProgress}%</div>
          <div className="muted">
            Tự động: {autoPlanProgress}%
            {plan.progress_override_percent !== null && (
              <> · Ghi đè: {plan.progress_override_percent}%</>
            )}
          </div>
        </div>
        <div style={{ flex: 1, marginLeft: 24 }}>
          <div className="bar" style={{ height: 10 }}>
            <span style={{ width: `${effectivePlanProgress}%` }} />
          </div>
        </div>
      </div>

      <h2>Mục tiêu ({goals.length})</h2>
      {goals.length === 0 ? (
        <div className="muted">Chưa có mục tiêu nào.</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th style={{ width: 24 }}>#</th>
              <th>Mục tiêu</th>
              <th style={{ width: 80 }}>Chỉ tiêu</th>
              <th style={{ width: 80 }}>Thực hiện</th>
              <th style={{ width: 90 }}>Trạng thái</th>
              <th style={{ width: 120 }}>Tiến độ</th>
            </tr>
          </thead>
          <tbody>
            {goals.map((g, i) => {
              const pct = effectiveGoalPercent(g);
              return (
                <tr key={g.id}>
                  <td>{i + 1}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{g.title}</div>
                    {g.description && <div className="muted">{g.description}</div>}
                  </td>
                  <td>
                    {g.target_value ?? "—"}
                    {g.unit_of_measure ? ` ${g.unit_of_measure}` : ""}
                  </td>
                  <td>
                    {g.actual_value ?? "—"}
                    {g.unit_of_measure ? ` ${g.unit_of_measure}` : ""}
                  </td>
                  <td>
                    <span className="badge">{GOAL_STATUS_LABEL[g.status] ?? g.status}</span>
                  </td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <div className="bar" style={{ flex: 1 }}>
                        <span style={{ width: `${pct}%` }} />
                      </div>
                      <span style={{ minWidth: 32, textAlign: "right" }}>{pct}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <h2>Hoạt động ({activities.length})</h2>
      {activities.length === 0 ? (
        <div className="muted">Chưa có hoạt động nào.</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th style={{ width: 24 }}>#</th>
              <th>Hoạt động</th>
              <th style={{ width: 90 }}>Thời gian</th>
              <th style={{ width: 120 }}>Mục tiêu liên quan</th>
              <th style={{ width: 90 }}>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((a, i) => {
              const ids = a.goal_ids?.length ? a.goal_ids : a.goal_id ? [a.goal_id] : [];
              const linkedTitles = ids
                .map((gid) => goals.find((g) => g.id === gid)?.title)
                .filter(Boolean) as string[];
              return (
                <tr key={a.id}>
                  <td>{i + 1}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{a.title}</div>
                    {a.description && <div className="muted">{a.description}</div>}
                  </td>
                  <td>
                    {a.activity_date ? new Date(a.activity_date).toLocaleDateString("vi-VN") : "—"}
                  </td>
                  <td>{linkedTitles.length ? linkedTitles.join("; ") : "—"}</td>
                  <td>
                    <span className="badge">{ACTIVITY_STATUS_LABEL[a.status] ?? a.status}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {history.length > 0 && (
        <>
          <h2>Lịch sử thay đổi gần đây</h2>
          <table>
            <thead>
              <tr>
                <th style={{ width: 110 }}>Thời gian</th>
                <th style={{ width: 70 }}>Loại</th>
                <th>Đối tượng</th>
                <th>Thay đổi</th>
                <th style={{ width: 100 }}>Người thực hiện</th>
              </tr>
            </thead>
            <tbody>
              {history.slice(0, 30).map((e) => (
                <tr key={`${e.kind}-${e.id}`}>
                  <td>{new Date(e.changed_at).toLocaleString("vi-VN")}</td>
                  <td>{e.kind === "STATUS" ? "Trạng thái" : "Tiến độ"}</td>
                  <td>{e.entity_label}</td>
                  <td>
                    {e.previous_value ?? "—"}
                    {e.kind === "PROGRESS" ? "%" : ""} → {e.new_value ?? "—"}
                    {e.kind === "PROGRESS" ? "%" : ""}
                  </td>
                  <td>{e.actor_name ?? (e.actor_id ? "—" : "Hệ thống")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h2>Kiến nghị ({recommendations.length})</h2>
      {recommendations.length === 0 ? (
        <div className="muted">Chưa có kiến nghị nào.</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th style={{ width: 24 }}>#</th>
              <th style={{ width: 80 }}>Mã</th>
              <th>Kiến nghị</th>
              <th style={{ width: 80 }}>Ưu tiên</th>
              <th style={{ width: 90 }}>Ngày phát hành</th>
              <th style={{ width: 80 }}>Hạn</th>
              <th style={{ width: 100 }}>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {recommendations.map((r, i) => (
              <tr key={r.id}>
                <td>{i + 1}</td>
                <td>{r.code}</td>
                <td>
                  <div style={{ fontWeight: 500 }}>{r.title}</div>
                  {r.description && <div className="muted">{r.description}</div>}
                  {r.resolution_note && <div className="muted">Ghi chú: {r.resolution_note}</div>}
                </td>
                <td>
                  <span className="badge">{REC_PRIORITY_LABEL[r.priority] ?? r.priority}</span>
                </td>
                <td>{r.issued_at ? new Date(r.issued_at).toLocaleDateString("vi-VN") : "—"}</td>
                <td>{r.due_at ? new Date(r.due_at).toLocaleDateString("vi-VN") : "—"}</td>
                <td>
                  <span className="badge">{REC_STATUS_LABEL[r.status] ?? r.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="signatures">
        <div className="sig">
          <div className="role">Người lập báo cáo</div>
          <div className="name">(Ký, ghi rõ họ tên)</div>
        </div>
        <div className="sig">
          <div className="role">Phụ trách đơn vị</div>
          <div className="name">(Ký, ghi rõ họ tên)</div>
        </div>
      </div>
    </div>
  );
}
