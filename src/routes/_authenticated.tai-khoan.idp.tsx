import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { CheckCircle2, Circle, Clock, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/features/auth/use-auth";
import { getRepositories } from "@/data/repository-provider";
import type {
  IdpAssignmentWithTemplate,
  IdpAssignmentItemRecord,
  IdpTemplateItemRecord,
  IdpItemStatus,
} from "@/data/contracts";

export const Route = createFileRoute("/_authenticated/tai-khoan/idp")({
  component: MyIdpPage,
});

function statusBadge(s: string) {
  const map: Record<string, { label: string; className: string }> = {
    PENDING_APPROVAL: { label: "Chờ duyệt", className: "bg-amber-100 text-amber-800" },
    IN_PROGRESS: { label: "Đang thực hiện", className: "bg-blue-100 text-blue-700" },
    COMPLETED: { label: "Đã hoàn thành", className: "bg-green-100 text-green-700" },
    OVERDUE: { label: "Quá hạn", className: "bg-red-100 text-red-700" },
    CANCELLED: { label: "Đã huỷ", className: "bg-gray-100 text-gray-700" },
    REJECTED: { label: "Bị từ chối", className: "bg-red-100 text-red-700" },
    PENDING: { label: "Chờ", className: "bg-gray-100 text-gray-700" },
  };
  const info = map[s] ?? { label: s, className: "bg-gray-100 text-gray-700" };
  return <Badge className={info.className}>{info.label}</Badge>;
}

function itemIcon(s: IdpItemStatus) {
  if (s === "COMPLETED") return <CheckCircle2 className="size-4 text-green-600" />;
  if (s === "IN_PROGRESS") return <Clock className="size-4 text-blue-600" />;
  if (s === "OVERDUE") return <AlertTriangle className="size-4 text-red-600" />;
  return <Circle className="size-4 text-gray-400" />;
}

function MyIdpPage() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<IdpAssignmentWithTemplate[]>([]);
  const [itemsByAssignment, setItemsByAssignment] = useState<
    Record<string, { items: IdpAssignmentItemRecord[]; templateItems: IdpTemplateItemRecord[] }>
  >({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const repo = getRepositories().idp;
      const list = await repo.listAssignmentsForUser(user.id);
      setAssignments(list);
      const map: Record<
        string,
        { items: IdpAssignmentItemRecord[]; templateItems: IdpTemplateItemRecord[] }
      > = {};
      for (const a of list) {
        const [items, templateItems] = await Promise.all([
          repo.listAssignmentItems(a.id),
          repo.listTemplateItems(a.template_id),
        ]);
        map[a.id] = { items, templateItems };
      }
      setItemsByAssignment(map);
    } catch (e) {
      toast.error((e as Error).message || "Không tải được IDP");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function markItem(itemId: string, status: IdpItemStatus) {
    try {
      await getRepositories().idp.updateItemStatus(itemId, status);
      toast.success("Đã cập nhật");
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Kế hoạch phát triển cá nhân" />
      <p className="text-sm text-muted-foreground">
        Lộ trình đào tạo bắt buộc theo chuyên khoa và vị trí công tác của bạn.
      </p>

      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">Đang tải…</CardContent>
        </Card>
      ) : assignments.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Bạn chưa được phân công lộ trình phát triển nào.
          </CardContent>
        </Card>
      ) : (
        assignments.map((a) => {
          const bucket = itemsByAssignment[a.id];
          const templateItemById = new Map((bucket?.templateItems ?? []).map((t) => [t.id, t]));
          return (
            <Card key={a.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2">
                    {a.template?.name ?? "Lộ trình"}
                    {statusBadge(a.status)}
                  </CardTitle>
                  <div className="text-sm text-muted-foreground">
                    {a.template?.specialty && <span>Chuyên khoa: {a.template.specialty} · </span>}
                    {a.template?.position && <span>Vị trí: {a.template.position} · </span>}
                    <span>Bắt đầu {a.start_date}</span>
                    {a.due_date && <span> · Hạn {a.due_date}</span>}
                  </div>
                </div>
                <div className="w-40">
                  <div className="text-xs text-right text-muted-foreground mb-1">
                    Tiến độ {a.progress_pct}%
                  </div>
                  <Progress value={a.progress_pct} />
                </div>
              </CardHeader>
              <CardContent>
                {a.status === "PENDING_APPROVAL" && (
                  <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    Lộ trình đang chờ quản trị viên phê duyệt. Bạn có thể xem trước các mục nhưng
                    chưa thể cập nhật tiến độ.
                  </div>
                )}
                {a.status === "REJECTED" && (
                  <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                    Lộ trình đã bị từ chối{a.rejection_reason ? `: ${a.rejection_reason}` : "."}
                  </div>
                )}
                <ul className="divide-y">
                  {(bucket?.items ?? []).map((it) => {
                    const tpl = templateItemById.get(it.template_item_id);
                    return (
                      <li key={it.id} className="py-3 flex items-center gap-3">
                        {itemIcon(it.status)}
                        <div className="flex-1">
                          <div className="text-sm font-medium">{tpl?.ref_label ?? "—"}</div>
                          <div className="text-xs text-muted-foreground">
                            {tpl?.ref_kind === "COURSE"
                              ? "Khoá học"
                              : tpl?.ref_kind === "CERTIFICATE"
                                ? "Chứng chỉ"
                                : "Danh mục"}
                            {tpl?.required ? " · Bắt buộc" : ""}
                            {it.due_date ? ` · Hạn ${it.due_date}` : ""}
                          </div>
                        </div>
                        {statusBadge(it.status)}
                        {it.status !== "COMPLETED" && a.status === "IN_PROGRESS" && (
                          <div className="flex gap-1">
                            {it.status === "PENDING" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => markItem(it.id, "IN_PROGRESS")}
                              >
                                Bắt đầu
                              </Button>
                            )}
                            <Button size="sm" onClick={() => markItem(it.id, "COMPLETED")}>
                              Hoàn thành
                            </Button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
