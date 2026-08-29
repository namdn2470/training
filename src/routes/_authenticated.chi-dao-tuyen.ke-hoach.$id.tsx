import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Pencil,
  FileDown,
  ChevronLeft,
  ChevronRight,
  List,
  CalendarDays,
  History as HistoryIcon,
  AlertTriangle,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { DatePicker } from "@/components/app/DatePicker";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isWithinInterval,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { vi } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import type { CheckedState } from "@radix-ui/react-checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import {
  useReferralPlan,
  useReferralPlanGoals,
  useSaveReferralPlanGoal,
  useDeleteReferralPlanGoal,
  useActivitiesByPlan,
  useSaveReferralActivity,
  useDeleteReferralActivity,
  useSaveReferralPlan,
  useProgressOverrideHistory,
  useLogProgressOverride,
  usePlanChangeHistory,
  useLogStatusChange,
  useActivityHistory,
  useReferralUnits,
  useReferralRecommendations,
  type ReferralPlanGoal,
  type ReferralActivity,
  type ReferralRecommendation,
  type PlanGoalStatus,
  type ActivityStatus,
  type ActivityType,
} from "@/features/referral/use-referral";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

export const Route = createFileRoute("/_authenticated/chi-dao-tuyen/ke-hoach/$id")({
  head: () => ({ meta: [{ title: "Chi tiết kế hoạch" }] }),
  component: PlanDetailPage,
});

const GOAL_STATUSES: { value: PlanGoalStatus; label: string; className: string }[] = [
  { value: "PENDING", label: "Chờ", className: "bg-muted text-muted-foreground" },
  { value: "IN_PROGRESS", label: "Đang làm", className: "bg-info/10 text-info" },
  { value: "COMPLETED", label: "Hoàn thành", className: "bg-success/10 text-success" },
  { value: "CANCELLED", label: "Đã huỷ", className: "bg-destructive/10 text-destructive" },
];

function computeGoalAutoPercent(g: ReferralPlanGoal): number {
  if (g.status === "COMPLETED") return 100;
  if (g.status === "CANCELLED") return 0;
  if (g.target_value && g.target_value > 0) {
    return Math.max(0, Math.min(100, ((g.actual_value ?? 0) / g.target_value) * 100));
  }
  return g.status === "IN_PROGRESS" ? 50 : 0;
}

function goalEffectivePercent(g: ReferralPlanGoal): number {
  return g.progress_override_percent ?? computeGoalAutoPercent(g);
}

function PlanDetailPage() {
  const { id } = useParams({ from: "/_authenticated/chi-dao-tuyen/ke-hoach/$id" });
  const { t: _t } = useTranslation();
  const { user } = useAuth();
  const ctx = useOrganizationContext(user?.id ?? null);
  const tenantId = ctx.data?.primaryTenantId ?? null;

  const planQ = useReferralPlan(tenantId, id);
  const goalsQ = useReferralPlanGoals(tenantId, id);
  const activitiesQ = useActivitiesByPlan(tenantId, id);
  const saveGoal = useSaveReferralPlanGoal(tenantId, id);
  const delGoal = useDeleteReferralPlanGoal(tenantId, id);
  const saveActivity = useSaveReferralActivity(tenantId);
  const delActivity = useDeleteReferralActivity(tenantId);
  const savePlan = useSaveReferralPlan(tenantId);
  const overridesQ = useProgressOverrideHistory(tenantId, id);
  const logOverride = useLogProgressOverride(tenantId, id);
  const historyQ = usePlanChangeHistory(tenantId, id);
  const logStatus = useLogStatusChange(tenantId, id);
  const unitsQ = useReferralUnits(tenantId);
  const recsQ = useReferralRecommendations(tenantId);

  const [goalDialog, setGoalDialog] = useState<{
    open: boolean;
    editing: ReferralPlanGoal | null;
  }>({ open: false, editing: null });
  const [actDialog, setActDialog] = useState<{
    open: boolean;
    editing: ReferralActivity | null;
  }>({ open: false, editing: null });
  const [activityView, setActivityView] = useState<"list" | "calendar">("list");
  const [calendarCursor, setCalendarCursor] = useState<Date>(() => new Date());
  const [historyActivity, setHistoryActivity] = useState<ReferralActivity | null>(null);

  const plan = planQ.data;
  const goals = useMemo(() => goalsQ.data ?? [], [goalsQ.data]);
  const activities = useMemo(() => activitiesQ.data ?? [], [activitiesQ.data]);
  const overrides = useMemo(() => overridesQ.data ?? [], [overridesQ.data]);
  const units = useMemo(() => unitsQ.data ?? [], [unitsQ.data]);
  const unit = plan?.unit_id ? (units.find((u) => u.id === plan.unit_id) ?? null) : null;
  const recs = useMemo(() => (recsQ.data ?? []).filter((r) => r.plan_id === id), [recsQ.data, id]);

  const { conflictMap, conflictGroups } = useMemo(() => {
    const groups = new Map<string, ReferralActivity[]>();
    for (const a of activities) {
      const perf = (a.performer ?? "").trim().toLowerCase();
      if (!perf || !a.activity_date) continue;
      const key = `${perf}__${a.activity_date}`;
      const arr = groups.get(key) ?? [];
      arr.push(a);
      groups.set(key, arr);
    }
    const map = new Map<string, ReferralActivity[]>();
    const list: { performer: string; date: string; items: ReferralActivity[] }[] = [];
    for (const items of groups.values()) {
      if (items.length < 2) continue;
      list.push({
        performer: items[0].performer ?? "",
        date: items[0].activity_date ?? "",
        items,
      });
      for (const it of items) {
        map.set(
          it.id,
          items.filter((x) => x.id !== it.id),
        );
      }
    }
    list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    return { conflictMap: map, conflictGroups: list };
  }, [activities]);

  const autoPlanProgress = useMemo(() => {
    if (goals.length === 0) return 0;
    const sum = goals.reduce((acc, g) => acc + goalEffectivePercent(g), 0);
    return Math.round(sum / goals.length);
  }, [goals]);
  const effectivePlanProgress = plan?.progress_override_percent ?? autoPlanProgress;

  if (planQ.isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (!plan) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <p className="text-muted-foreground">Không tìm thấy kế hoạch.</p>
        <Link to="/chi-dao-tuyen/ke-hoach" className="text-primary hover:underline">
          ← Quay lại danh sách
        </Link>
      </div>
    );
  }

  const handleSetOverride = async (value: number | null) => {
    const prev = plan.progress_override_percent;
    await savePlan.mutateAsync({ id: plan.id, progress_override_percent: value });
    try {
      await logOverride.mutateAsync({
        scope: "PLAN",
        previous_value: prev,
        new_value: value,
        auto_value: autoPlanProgress,
      });
    } catch (err) {
      console.warn("logProgressOverride failed", err);
    }
    toast.success(value === null ? "Đã bỏ ghi đè" : `Đã ghi đè: ${value}%`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/chi-dao-tuyen/ke-hoach"
            className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Danh sách kế hoạch
          </Link>
          <Link
            to="/chi-dao-tuyen/ke-hoach/$id/bao-cao"
            params={{ id: plan.id }}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button size="sm" variant="outline">
              <FileDown className="mr-1 h-4 w-4" /> Xuất PDF
            </Button>
          </Link>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="font-mono text-xs text-muted-foreground">{plan.code}</div>
            <h1 className="text-2xl font-semibold tracking-tight">{plan.title}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span>
                Từ {plan.start_date ?? "—"} đến {plan.end_date ?? "—"}
              </span>
              <Badge variant="outline">{plan.status}</Badge>
              {unit && (
                <span className="inline-flex items-center gap-1">
                  <span className="text-muted-foreground/70">Đơn vị:</span>
                  <span className="font-medium text-foreground">{unit.name}</span>
                  <Badge variant="outline" className="text-[10px]">
                    {unit.level}
                  </Badge>
                </span>
              )}
            </div>
          </div>
          <Card className="w-full max-w-sm">
            <CardContent className="space-y-3 p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">Tiến độ tổng thể</span>
                <span className="text-2xl font-semibold">{effectivePlanProgress}%</span>
              </div>
              <Progress value={effectivePlanProgress} />
              <div className="text-xs text-muted-foreground">
                Tự động: {autoPlanProgress}%
                {plan.progress_override_percent !== null && (
                  <> · Ghi đè: {plan.progress_override_percent}%</>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Ghi đè %"
                  className="h-8 w-24"
                  defaultValue={plan.progress_override_percent ?? ""}
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    if (v === "") return;
                    const n = Math.max(0, Math.min(100, Number(v)));
                    if (!Number.isNaN(n) && n !== plan.progress_override_percent) {
                      handleSetOverride(n);
                    }
                  }}
                />
                {plan.progress_override_percent !== null && (
                  <Button size="sm" variant="outline" onClick={() => handleSetOverride(null)}>
                    Dùng tự động
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {plan.description && (
        <Card>
          <CardContent className="p-4 text-sm text-muted-foreground">
            {plan.description}
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="goals" className="space-y-4">
        <TabsList>
          <TabsTrigger value="goals">Mục tiêu ({goals.length})</TabsTrigger>
          <TabsTrigger value="activities">Hoạt động ({activities.length})</TabsTrigger>
          <TabsTrigger value="recommendations">Kiến nghị ({recs.length})</TabsTrigger>
          <TabsTrigger value="progress">Tiến độ</TabsTrigger>
          <TabsTrigger value="history">Lịch sử</TabsTrigger>
        </TabsList>

        <TabsContent value="goals">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Phân công mục tiêu</CardTitle>
              <Button size="sm" onClick={() => setGoalDialog({ open: true, editing: null })}>
                <Plus className="mr-1 h-4 w-4" /> Thêm mục tiêu
              </Button>
            </CardHeader>
            <CardContent>
              {goalsQ.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : goals.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  Chưa có mục tiêu nào. Nhấn "Thêm mục tiêu" để bắt đầu.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mục tiêu</TableHead>
                      <TableHead>Người phụ trách</TableHead>
                      <TableHead>Chỉ tiêu</TableHead>
                      <TableHead>Hạn</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead>Tiến độ</TableHead>
                      <TableHead className="w-20"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {goals.map((g) => {
                      const pct = Math.round(goalEffectivePercent(g));
                      const s = GOAL_STATUSES.find((x) => x.value === g.status);
                      return (
                        <TableRow key={g.id}>
                          <TableCell>
                            <div className="font-medium">{g.title}</div>
                            {g.description && (
                              <div className="text-xs text-muted-foreground">{g.description}</div>
                            )}
                          </TableCell>
                          <TableCell className="text-sm">{g.assignee ?? "—"}</TableCell>
                          <TableCell className="text-sm">
                            {g.target_value !== null
                              ? `${g.actual_value ?? 0}/${g.target_value} ${g.unit_of_measure ?? ""}`
                              : "—"}
                          </TableCell>
                          <TableCell className="text-sm">{g.deadline ?? "—"}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={s?.className}>
                              {s?.label ?? g.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="w-40">
                            <div className="flex items-center gap-2">
                              <Progress value={pct} className="h-2 flex-1" />
                              <span className="w-10 text-right text-xs tabular-nums">{pct}%</span>
                            </div>
                            {g.progress_override_percent !== null && (
                              <div className="mt-0.5 text-[10px] text-muted-foreground">
                                đã ghi đè
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Sửa mục tiêu"
                                onClick={() => setGoalDialog({ open: true, editing: g })}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Xoá mục tiêu"
                                onClick={async () => {
                                  if (!confirm(`Xoá mục tiêu "${g.title}"?`)) return;
                                  await delGoal.mutateAsync(g.id);
                                  toast.success("Đã xoá");
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activities">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Lịch hoạt động</CardTitle>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-md border p-0.5">
                  <Button
                    size="sm"
                    variant={activityView === "list" ? "secondary" : "ghost"}
                    className="h-7 px-2"
                    onClick={() => setActivityView("list")}
                    aria-label="Xem danh sách"
                  >
                    <List className="mr-1 h-4 w-4" /> Danh sách
                  </Button>
                  <Button
                    size="sm"
                    variant={activityView === "calendar" ? "secondary" : "ghost"}
                    className="h-7 px-2"
                    onClick={() => setActivityView("calendar")}
                    aria-label="Xem lịch"
                  >
                    <CalendarDays className="mr-1 h-4 w-4" /> Lịch
                  </Button>
                </div>
                <Button size="sm" onClick={() => setActDialog({ open: true, editing: null })}>
                  <Plus className="mr-1 h-4 w-4" /> Thêm hoạt động
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {conflictGroups.length > 0 && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Phát hiện {conflictGroups.length} xung đột lịch phân công</AlertTitle>
                  <AlertDescription>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
                      {conflictGroups.slice(0, 5).map((g) => (
                        <li key={`${g.performer}-${g.date}`}>
                          <span className="font-medium">{g.performer}</span> bị phân công{" "}
                          {g.items.length} hoạt động cùng ngày{" "}
                          <span className="font-medium">{g.date}</span>:{" "}
                          {g.items.map((x) => x.title).join(" • ")}
                        </li>
                      ))}
                      {conflictGroups.length > 5 && (
                        <li className="text-muted-foreground">
                          …và {conflictGroups.length - 5} xung đột khác
                        </li>
                      )}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}
              {activitiesQ.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : activityView === "calendar" ? (
                <ActivityCalendar
                  cursor={calendarCursor}
                  onCursorChange={setCalendarCursor}
                  planStart={plan.start_date ?? null}
                  planEnd={plan.end_date ?? null}
                  activities={activities}
                  goals={goals}
                  onSelectActivity={(a) => setActDialog({ open: true, editing: a })}
                />
              ) : activities.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  Chưa có hoạt động nào. Nhấn "Thêm hoạt động" để xếp lịch.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ngày</TableHead>
                      <TableHead>Hoạt động</TableHead>
                      <TableHead>Loại</TableHead>
                      <TableHead>Mục tiêu</TableHead>
                      <TableHead>Địa điểm</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead className="w-20"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activities.map((a) => {
                      const linkedGoals = (a.goal_ids ?? []).length
                        ? goals.filter((g) => a.goal_ids.includes(g.id))
                        : a.goal_id
                          ? goals.filter((g) => g.id === a.goal_id)
                          : [];
                      return (
                        <TableRow key={a.id}>
                          <TableCell className="text-sm">{a.activity_date ?? "—"}</TableCell>
                          <TableCell>
                            <div className="font-medium">{a.title}</div>
                            {a.description && (
                              <div className="text-xs text-muted-foreground">{a.description}</div>
                            )}
                          </TableCell>
                          <TableCell className="text-sm">{a.activity_type}</TableCell>
                          <TableCell className="text-sm">
                            {linkedGoals.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {linkedGoals.map((g) => (
                                  <Badge
                                    key={g.id}
                                    variant="secondary"
                                    className="max-w-40 truncate"
                                  >
                                    {g.title}
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-sm">{a.location ?? "—"}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Badge variant="outline">{a.status}</Badge>
                              {conflictMap.has(a.id) && (
                                <TooltipProvider delayDuration={100}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <span
                                        className="inline-flex items-center text-destructive"
                                        aria-label="Xung đột phân công"
                                      >
                                        <AlertTriangle className="h-4 w-4" />
                                      </span>
                                    </TooltipTrigger>
                                    <TooltipContent side="left" className="max-w-xs">
                                      <div className="text-xs font-medium">
                                        Xung đột với {conflictMap.get(a.id)?.length} hoạt động khác
                                        của <span className="font-semibold">{a.performer}</span>{" "}
                                        ngày {a.activity_date}:
                                      </div>
                                      <ul className="mt-1 list-disc pl-4 text-xs">
                                        {conflictMap.get(a.id)?.map((c) => (
                                          <li key={c.id}>{c.title}</li>
                                        ))}
                                      </ul>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Lịch sử thay đổi"
                                onClick={() => setHistoryActivity(a)}
                              >
                                <HistoryIcon className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Sửa hoạt động"
                                onClick={() => setActDialog({ open: true, editing: a })}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Xoá hoạt động"
                                onClick={async () => {
                                  if (!confirm(`Xoá hoạt động "${a.title}"?`)) return;
                                  await delActivity.mutateAsync(a.id);
                                  toast.success("Đã xoá");
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="progress" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Biểu đồ tiến độ theo mốc thời gian</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="text-sm font-medium">Tổng kế hoạch</span>
                  <span className="text-sm tabular-nums">{effectivePlanProgress}%</span>
                </div>
                <Progress value={effectivePlanProgress} />
                <div className="mt-1 text-xs text-muted-foreground">
                  Trung bình cộng tiến độ hiệu dụng của {goals.length} mục tiêu
                  {plan.progress_override_percent !== null && " (đã ghi đè)"}
                </div>
              </div>

              <ProgressTimelineChart
                plan={plan}
                autoPlanProgress={autoPlanProgress}
                effectivePlanProgress={effectivePlanProgress}
                overrides={overrides.filter((o) => o.scope === "PLAN")}
              />

              {goals.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="text-sm font-medium">Tiến độ từng mục tiêu</div>
                  {goals.map((g) => {
                    const pct = Math.round(goalEffectivePercent(g));
                    return (
                      <div key={g.id}>
                        <div className="mb-1 flex items-baseline justify-between text-sm">
                          <span className="truncate">{g.title}</span>
                          <span className="tabular-nums text-muted-foreground">{pct}%</span>
                        </div>
                        <Progress value={pct} className="h-1.5" />
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Lịch sử ghi đè ({overrides.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {overrides.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Chưa có lần ghi đè nào. Mọi thay đổi ghi đè tiến độ (kế hoạch hoặc mục tiêu) sẽ
                  được lưu tại đây.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Thời gian</TableHead>
                      <TableHead>Phạm vi</TableHead>
                      <TableHead>Mục tiêu</TableHead>
                      <TableHead className="text-right">Giá trị cũ</TableHead>
                      <TableHead className="text-right">Giá trị mới</TableHead>
                      <TableHead className="text-right">Tự động</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...overrides]
                      .sort(
                        (a, b) =>
                          new Date(b.changed_at).getTime() - new Date(a.changed_at).getTime(),
                      )
                      .map((o) => {
                        const goal = o.goal_id ? goals.find((g) => g.id === o.goal_id) : null;
                        return (
                          <TableRow key={o.id}>
                            <TableCell className="whitespace-nowrap text-sm">
                              {new Date(o.changed_at).toLocaleString("vi-VN")}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {o.scope === "PLAN" ? "Kế hoạch" : "Mục tiêu"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm">
                              {o.scope === "PLAN" ? "—" : (goal?.title ?? o.note ?? "(đã xoá)")}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {o.previous_value ?? "—"}
                            </TableCell>
                            <TableCell className="text-right tabular-nums font-medium">
                              {o.new_value ?? "—"}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-muted-foreground">
                              {o.auto_value ?? "—"}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recommendations">
          <RecommendationsTab items={recs} loading={recsQ.isLoading} />
        </TabsContent>

        <TabsContent value="history">
          <ChangeHistoryTab entries={historyQ.data ?? []} loading={historyQ.isLoading} />
        </TabsContent>
      </Tabs>

      <GoalDialog
        open={goalDialog.open}
        editing={goalDialog.editing}
        onOpenChange={(open) => setGoalDialog({ open, editing: open ? goalDialog.editing : null })}
        onSubmit={async (values) => {
          const editing = goalDialog.editing;
          const prevOverride = editing?.progress_override_percent ?? null;
          const nextOverride = values.progress_override_percent ?? null;
          const prevStatus = editing?.status ?? null;
          const nextStatus = values.status ?? "PENDING";
          await saveGoal.mutateAsync(values);
          if (prevOverride !== nextOverride) {
            try {
              await logOverride.mutateAsync({
                scope: "GOAL",
                goal_id: editing?.id ?? null,
                previous_value: prevOverride,
                new_value: nextOverride,
                auto_value: editing ? computeGoalAutoPercent(editing) : null,
                note: values.title ?? null,
              });
            } catch (err) {
              console.warn("logProgressOverride failed", err);
            }
          }
          if (editing && prevStatus !== nextStatus) {
            try {
              await logStatus.mutateAsync({
                entity_type: "goal",
                entity_id: editing.id,
                previous_status: prevStatus,
                new_status: nextStatus,
                note: values.title ?? null,
                actor_id: user?.id ?? null,
              });
            } catch (err) {
              console.warn("logStatusChange failed", err);
            }
          }
          toast.success(editing ? "Đã cập nhật" : "Đã thêm mục tiêu");
          setGoalDialog({ open: false, editing: null });
        }}
      />

      <ActivityDialog
        open={actDialog.open}
        editing={actDialog.editing}
        goals={goals}
        activities={activities}
        onOpenChange={(open) => setActDialog({ open, editing: open ? actDialog.editing : null })}
        onSubmit={async (values) => {
          const editing = actDialog.editing;
          const prevStatus = editing?.status ?? null;
          const nextStatus = values.status ?? "PLANNED";
          await saveActivity.mutateAsync({ ...values, plan_id: plan.id });
          if (editing && prevStatus !== nextStatus) {
            try {
              await logStatus.mutateAsync({
                entity_type: "activity",
                entity_id: editing.id,
                previous_status: prevStatus,
                new_status: nextStatus,
                note: values.title ?? null,
                actor_id: user?.id ?? null,
              });
            } catch (err) {
              console.warn("logStatusChange failed", err);
            }
          }
          toast.success(editing ? "Đã cập nhật" : "Đã thêm hoạt động");
          setActDialog({ open: false, editing: null });
        }}
      />

      <ActivityHistoryDialog
        tenantId={tenantId}
        activity={historyActivity}
        goals={goals}
        onOpenChange={(open) => {
          if (!open) setHistoryActivity(null);
        }}
      />
    </div>
  );
}

function GoalDialog({
  open,
  editing,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  editing: ReferralPlanGoal | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: Partial<ReferralPlanGoal> & { id?: string }) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignee, setAssignee] = useState("");
  const [target, setTarget] = useState("");
  const [actual, setActual] = useState("");
  const [unit, setUnit] = useState("");
  const [deadline, setDeadline] = useState("");
  const [status, setStatus] = useState<PlanGoalStatus>("PENDING");
  const [override, setOverride] = useState("");

  // Reset form when opening
  useMemo(() => {
    if (open) {
      setTitle(editing?.title ?? "");
      setDescription(editing?.description ?? "");
      setAssignee(editing?.assignee ?? "");
      setTarget(editing?.target_value?.toString() ?? "");
      setActual(editing?.actual_value?.toString() ?? "");
      setUnit(editing?.unit_of_measure ?? "");
      setDeadline(editing?.deadline ?? "");
      setStatus(editing?.status ?? "PENDING");
      setOverride(editing?.progress_override_percent?.toString() ?? "");
    }
  }, [open, editing]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Sửa mục tiêu" : "Thêm mục tiêu"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 space-y-1">
            <Label htmlFor="goal-title">Tiêu đề *</Label>
            <Input
              id="goal-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Đào tạo 100 lượt CBYT tuyến dưới"
            />
          </div>
          <div className="col-span-2 space-y-1">
            <Label htmlFor="goal-desc">Mô tả</Label>
            <Textarea
              id="goal-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="goal-assignee">Người/đơn vị phụ trách</Label>
            <Input
              id="goal-assignee"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="goal-deadline">Hạn</Label>
            <DatePicker id="goal-deadline" value={deadline} onChange={setDeadline} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="goal-target">Chỉ tiêu</Label>
            <Input
              id="goal-target"
              type="number"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="goal-actual">Thực hiện</Label>
            <Input
              id="goal-actual"
              type="number"
              value={actual}
              onChange={(e) => setActual(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="goal-unit">Đơn vị đo</Label>
            <Input
              id="goal-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="lượt, ca, %"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="goal-status">Trạng thái</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as PlanGoalStatus)}>
              <SelectTrigger id="goal-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GOAL_STATUSES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 space-y-1">
            <Label htmlFor="goal-override">Ghi đè tiến độ (%) — để trống dùng tự động</Label>
            <Input
              id="goal-override"
              type="number"
              min={0}
              max={100}
              value={override}
              onChange={(e) => setOverride(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button
            onClick={async () => {
              if (!title.trim()) {
                toast.error("Vui lòng nhập tiêu đề");
                return;
              }
              const payload: Partial<ReferralPlanGoal> & { id?: string } = {
                id: editing?.id,
                title: title.trim(),
                description: description.trim() || null,
                assignee: assignee.trim() || null,
                target_value: target === "" ? null : Number(target),
                actual_value: actual === "" ? null : Number(actual),
                unit_of_measure: unit.trim() || null,
                deadline: deadline || null,
                status,
                progress_override_percent:
                  override === "" ? null : Math.max(0, Math.min(100, Number(override))),
              };
              await onSubmit(payload);
            }}
          >
            {editing ? "Cập nhật" : "Thêm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const ACTIVITY_TYPES: { value: ActivityType; label: string }[] = [
  { value: "SUPERVISION", label: "Giám sát" },
  { value: "TRAINING", label: "Đào tạo" },
  { value: "CONSULTATION", label: "Hội chẩn" },
  { value: "TRANSFER", label: "Chuyển tuyến" },
  { value: "MEETING", label: "Họp" },
  { value: "OTHER", label: "Khác" },
];

const ACTIVITY_STATUSES: { value: ActivityStatus; label: string }[] = [
  { value: "PLANNED", label: "Đã lên lịch" },
  { value: "IN_PROGRESS", label: "Đang thực hiện" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "CANCELLED", label: "Đã huỷ" },
];

function ActivityDialog({
  open,
  editing,
  goals,
  activities,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  editing: ReferralActivity | null;
  goals: readonly ReferralPlanGoal[];
  activities: readonly ReferralActivity[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: Partial<ReferralActivity> & { id?: string }) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [activityType, setActivityType] = useState<ActivityType>("SUPERVISION");
  const [activityDate, setActivityDate] = useState("");
  const [location, setLocation] = useState("");
  const [performer, setPerformer] = useState("");
  const [status, setStatus] = useState<ActivityStatus>("PLANNED");
  const [goalIds, setGoalIds] = useState<string[]>([]);

  useMemo(() => {
    if (open) {
      setTitle(editing?.title ?? "");
      setDescription(editing?.description ?? "");
      setActivityType(editing?.activity_type ?? "SUPERVISION");
      setActivityDate(editing?.activity_date ?? "");
      setLocation(editing?.location ?? "");
      setPerformer(editing?.performer ?? "");
      setStatus(editing?.status ?? "PLANNED");
      setGoalIds(
        editing?.goal_ids && editing.goal_ids.length > 0
          ? [...editing.goal_ids]
          : editing?.goal_id
            ? [editing.goal_id]
            : [],
      );
    }
  }, [open, editing]);

  const conflicts = useMemo(() => {
    const perf = performer.trim().toLowerCase();
    if (!perf || !activityDate) return [];
    return activities.filter(
      (a) =>
        a.id !== editing?.id &&
        a.activity_date === activityDate &&
        (a.performer ?? "").trim().toLowerCase() === perf,
    );
  }, [activities, activityDate, performer, editing?.id]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Sửa hoạt động" : "Thêm hoạt động"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 space-y-1">
            <Label htmlFor="act-title">Tiêu đề *</Label>
            <Input
              id="act-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Giám sát tuyến huyện tháng 8"
            />
          </div>
          <div className="col-span-2 space-y-1">
            <Label htmlFor="act-desc">Mô tả</Label>
            <Textarea
              id="act-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="act-date">Ngày thực hiện</Label>
            <DatePicker id="act-date" value={activityDate} onChange={setActivityDate} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="act-type">Loại hoạt động</Label>
            <Select value={activityType} onValueChange={(v) => setActivityType(v as ActivityType)}>
              <SelectTrigger id="act-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ACTIVITY_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="act-location">Địa điểm</Label>
            <Input
              id="act-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="act-performer">Người/đơn vị thực hiện</Label>
            <Input
              id="act-performer"
              value={performer}
              onChange={(e) => setPerformer(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="act-status">Trạng thái</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as ActivityStatus)}>
              <SelectTrigger id="act-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ACTIVITY_STATUSES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 space-y-1">
            <Label>Mục tiêu liên quan</Label>
            {goals.length === 0 ? (
              <div className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                Kế hoạch chưa có mục tiêu. Tạo mục tiêu trước để gắn với hoạt động.
              </div>
            ) : (
              <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-md border p-2">
                {goals.map((g) => {
                  const checked = goalIds.includes(g.id);
                  return (
                    <label
                      key={g.id}
                      className="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1 text-sm hover:bg-muted/60"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v: CheckedState) => {
                          setGoalIds((prev) =>
                            v === true
                              ? Array.from(new Set([...prev, g.id]))
                              : prev.filter((id) => id !== g.id),
                          );
                        }}
                        aria-label={`Gắn mục tiêu ${g.title}`}
                      />
                      <span className="leading-tight">{g.title}</span>
                    </label>
                  );
                })}
              </div>
            )}
            <div className="text-xs text-muted-foreground">
              Có thể chọn nhiều mục tiêu cùng lúc.
            </div>
          </div>
        </div>
        {conflicts.length > 0 && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Xung đột lịch phân công</AlertTitle>
            <AlertDescription>
              <span className="font-medium">{performer.trim()}</span> đã có {conflicts.length} hoạt
              động khác vào ngày <span className="font-medium">{activityDate}</span>:
              <ul className="mt-1 list-disc pl-5 text-sm">
                {conflicts.map((c) => (
                  <li key={c.id}>{c.title}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button
            onClick={async () => {
              if (!title.trim()) {
                toast.error("Vui lòng nhập tiêu đề");
                return;
              }
              const payload: Partial<ReferralActivity> & { id?: string } = {
                id: editing?.id,
                title: title.trim(),
                description: description.trim() || null,
                activity_type: activityType,
                activity_date: activityDate || null,
                location: location.trim() || null,
                performer: performer.trim() || null,
                status,
                goal_ids: goalIds,
              };
              await onSubmit(payload);
            }}
          >
            {editing ? "Cập nhật" : "Thêm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ProgressTimelineChart({
  plan,
  autoPlanProgress,
  effectivePlanProgress,
  overrides,
}: {
  plan: {
    start_date: string | null;
    end_date: string | null;
    progress_override_percent: number | null;
  };
  autoPlanProgress: number;
  effectivePlanProgress: number;
  overrides: readonly {
    id: string;
    changed_at: string;
    new_value: number | null;
    auto_value: number | null;
  }[];
}) {
  const data = useMemo(() => {
    const points: { t: number; label: string; auto: number | null; effective: number | null }[] =
      [];
    if (plan.start_date) {
      points.push({
        t: new Date(plan.start_date).getTime(),
        label: new Date(plan.start_date).toLocaleDateString("vi-VN"),
        auto: 0,
        effective: 0,
      });
    }
    let lastAuto = 0;
    let lastEff = 0;
    for (const o of [...overrides].sort(
      (a, b) => new Date(a.changed_at).getTime() - new Date(b.changed_at).getTime(),
    )) {
      lastAuto = o.auto_value ?? lastAuto;
      lastEff = o.new_value ?? lastAuto;
      points.push({
        t: new Date(o.changed_at).getTime(),
        label: new Date(o.changed_at).toLocaleDateString("vi-VN"),
        auto: lastAuto,
        effective: lastEff,
      });
    }
    const now = Date.now();
    points.push({
      t: now,
      label: "Hiện tại",
      auto: autoPlanProgress,
      effective: effectivePlanProgress,
    });
    if (plan.end_date) {
      const end = new Date(plan.end_date).getTime();
      if (end > now) {
        points.push({
          t: end,
          label: new Date(plan.end_date).toLocaleDateString("vi-VN"),
          auto: null,
          effective: null,
        });
      }
    }
    return points;
  }, [plan, overrides, autoPlanProgress, effectivePlanProgress]);

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: -8 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} className="fill-muted-foreground" />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11 }}
            unit="%"
            className="fill-muted-foreground"
          />
          <RechartsTooltip
            contentStyle={{ fontSize: 12 }}
            formatter={(v) => (v == null ? "—" : `${Math.round(Number(v))}%`)}
          />
          <ReferenceLine
            y={100}
            stroke="currentColor"
            strokeDasharray="4 4"
            className="stroke-muted"
          />
          <Line
            type="monotone"
            dataKey="auto"
            name="Tự động"
            stroke="hsl(var(--muted-foreground))"
            strokeDasharray="4 4"
            dot={{ r: 3 }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="effective"
            name="Hiệu dụng"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={{ r: 4 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
      <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-0.5 w-4 bg-primary" /> Hiệu dụng
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-px w-4 border-t border-dashed border-muted-foreground" />{" "}
          Tự động
        </span>
      </div>
    </div>
  );
}

function statusLabel(entityType: "plan" | "goal" | "activity", raw: string | null): string {
  if (!raw) return "—";
  if (entityType === "goal") {
    return GOAL_STATUSES.find((s) => s.value === raw)?.label ?? raw;
  }
  if (entityType === "activity") {
    return ACTIVITY_STATUSES.find((s) => s.value === raw)?.label ?? raw;
  }
  return raw;
}

function ChangeHistoryTab({
  entries,
  loading,
}: {
  entries: readonly import("@/features/referral/use-referral").PlanChangeHistoryEntry[];
  loading: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Lịch sử thay đổi ({entries.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-32 w-full" />
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Chưa có thay đổi nào được ghi nhận. Mọi thay đổi trạng thái mục tiêu / hoạt động và ghi
            đè tiến độ sẽ xuất hiện tại đây.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-40">Thời gian</TableHead>
                <TableHead className="w-24">Loại</TableHead>
                <TableHead>Đối tượng</TableHead>
                <TableHead>Thay đổi</TableHead>
                <TableHead>Người thực hiện</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((e) => (
                <TableRow key={`${e.kind}-${e.id}`}>
                  <TableCell className="whitespace-nowrap text-sm">
                    {new Date(e.changed_at).toLocaleString("vi-VN")}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {e.kind === "STATUS" ? "Trạng thái" : "Tiến độ"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-[10px]">
                        {e.entity_type === "plan"
                          ? "Kế hoạch"
                          : e.entity_type === "goal"
                            ? "Mục tiêu"
                            : "Hoạt động"}
                      </Badge>
                      <span className="truncate">{e.entity_label}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {e.kind === "STATUS" ? (
                      <span>
                        <span className="text-muted-foreground">
                          {statusLabel(e.entity_type, e.previous_value)}
                        </span>
                        <span className="mx-1">→</span>
                        <span className="font-medium">
                          {statusLabel(e.entity_type, e.new_value)}
                        </span>
                      </span>
                    ) : (
                      <span>
                        <span className="text-muted-foreground">{e.previous_value ?? "—"}%</span>
                        <span className="mx-1">→</span>
                        <span className="font-medium">{e.new_value ?? "—"}%</span>
                        {e.auto_value != null && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            (tự động {Math.round(e.auto_value)}%)
                          </span>
                        )}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">
                    {e.actor_name ?? (e.actor_id ? "—" : "Hệ thống")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------- Activity Calendar ----------------

type ActivityCalendarProps = {
  cursor: Date;
  onCursorChange: (d: Date) => void;
  planStart: string | null;
  planEnd: string | null;
  activities: ReferralActivity[];
  goals: ReferralPlanGoal[];
  onSelectActivity: (a: ReferralActivity) => void;
};

function ActivityCalendar({
  cursor,
  onCursorChange,
  planStart,
  planEnd,
  activities,
  goals,
  onSelectActivity,
}: ActivityCalendarProps) {
  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const planInterval =
    planStart && planEnd ? { start: parseISO(planStart), end: parseISO(planEnd) } : null;

  const days: Date[] = [];
  for (let d = gridStart; d <= gridEnd; d = new Date(d.getTime() + 24 * 3600 * 1000)) {
    days.push(d);
  }

  const byDate = new Map<string, ReferralActivity[]>();
  for (const a of activities) {
    if (!a.activity_date) continue;
    const key = a.activity_date;
    const list = byDate.get(key) ?? [];
    list.push(a);
    byDate.set(key, list);
  }

  const goalTitle = (id: string | null | undefined) =>
    id ? (goals.find((g) => g.id === id)?.title ?? null) : null;

  const outOfRangeCount = planInterval
    ? activities.filter(
        (a) => a.activity_date && !isWithinInterval(parseISO(a.activity_date), planInterval),
      ).length
    : 0;

  const weekdays = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            size="icon"
            variant="outline"
            className="h-8 w-8"
            onClick={() => onCursorChange(addMonths(cursor, -1))}
            aria-label="Tháng trước"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-40 text-center text-sm font-medium capitalize">
            {format(cursor, "MMMM yyyy", { locale: vi })}
          </div>
          <Button
            size="icon"
            variant="outline"
            className="h-8 w-8"
            onClick={() => onCursorChange(addMonths(cursor, 1))}
            aria-label="Tháng sau"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-8"
            onClick={() => onCursorChange(new Date())}
          >
            Hôm nay
          </Button>
        </div>
        <div className="text-xs text-muted-foreground">
          {planStart && planEnd ? (
            <>
              Kế hoạch: {planStart} → {planEnd}
              {outOfRangeCount > 0 && (
                <span className="ml-2 text-amber-600">
                  ({outOfRangeCount} hoạt động ngoài khoảng)
                </span>
              )}
            </>
          ) : (
            <>Chưa đặt khoảng thời gian kế hoạch</>
          )}
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-md border bg-border text-xs">
        {weekdays.map((w) => (
          <div key={w} className="bg-muted px-2 py-1 text-center font-medium text-muted-foreground">
            {w}
          </div>
        ))}
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const items = byDate.get(key) ?? [];
          const inMonth = isSameMonth(day, cursor);
          const inPlan = planInterval ? isWithinInterval(day, planInterval) : true;
          return (
            <div
              key={key}
              className={
                "min-h-24 bg-background p-1.5 " +
                (inMonth ? "" : "opacity-40 ") +
                (!inPlan ? "bg-muted/40 " : "")
              }
            >
              <div className="mb-1 text-right text-[11px] font-medium text-muted-foreground">
                {format(day, "d")}
              </div>
              <div className="space-y-1">
                {items.slice(0, 3).map((a) => {
                  const ids = a.goal_ids?.length ? a.goal_ids : a.goal_id ? [a.goal_id] : [];
                  const gs = ids.map((id) => goalTitle(id)).filter((t): t is string => Boolean(t));
                  const goalSuffix = gs.length ? ` · ${gs.join(", ")}` : "";
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => onSelectActivity(a)}
                      className="block w-full truncate rounded bg-primary/10 px-1.5 py-0.5 text-left text-[11px] font-medium text-primary hover:bg-primary/20"
                      title={`${a.title}${goalSuffix}${a.location ? ` · ${a.location}` : ""}`}
                    >
                      {a.title}
                    </button>
                  );
                })}
                {items.length > 3 && (
                  <div className="text-[10px] text-muted-foreground">+{items.length - 3} khác</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const ACTIVITY_FIELD_LABELS: Record<string, string> = {
  title: "Tiêu đề",
  description: "Mô tả",
  activity_type: "Loại hoạt động",
  activity_date: "Ngày thực hiện",
  location: "Địa điểm",
  performer: "Người thực hiện",
  status: "Trạng thái",
  plan_id: "Kế hoạch",
  goal_id: "Mục tiêu (cũ)",
  unit_id: "Đơn vị",
  goal_link: "Mục tiêu liên quan",
};

function formatChangeValue(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

function ActivityHistoryDialog({
  tenantId,
  activity,
  goals,
  onOpenChange,
}: {
  tenantId: string | null;
  activity: ReferralActivity | null;
  goals: readonly ReferralPlanGoal[];
  onOpenChange: (open: boolean) => void;
}) {
  const q = useActivityHistory(tenantId, activity?.id ?? null);
  const goalLabel = (id: unknown): string => {
    if (typeof id !== "string" || !id) return "—";
    const g = goals.find((x) => x.id === id);
    return g ? g.title : id.slice(0, 8);
  };

  return (
    <Dialog open={!!activity} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Lịch sử thay đổi</DialogTitle>
          {activity && <p className="text-sm text-muted-foreground">{activity.title}</p>}
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto">
          {q.isLoading ? (
            <div className="space-y-2 p-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : !q.data || q.data.length === 0 ? (
            <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
              Chưa có bản ghi thay đổi.
            </div>
          ) : (
            <ol className="relative space-y-3 border-l pl-4">
              {q.data.map((h) => {
                const changes = (h.changes ?? {}) as Record<string, unknown>;
                const changeEntries = Object.entries(changes);
                return (
                  <li key={h.id} className="relative">
                    <span className="absolute -left-[21px] top-1.5 flex h-3 w-3 items-center justify-center rounded-full bg-primary" />
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          h.action === "CREATE"
                            ? "default"
                            : h.action === "DELETE"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {h.action === "CREATE" ? "Tạo" : h.action === "UPDATE" ? "Cập nhật" : "Xoá"}
                      </Badge>
                      <span className="text-sm font-medium">
                        {h.actor_name ?? (h.actor_id ? h.actor_id.slice(0, 8) : "Hệ thống")}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {format(parseISO(h.changed_at), "dd/MM/yyyy HH:mm", { locale: vi })}
                      </span>
                    </div>
                    {h.action === "UPDATE" && changeEntries.length > 0 && (
                      <div className="mt-2 space-y-1 text-sm">
                        {changeEntries.map(([field, val]) => {
                          const label = ACTIVITY_FIELD_LABELS[field] ?? field;
                          if (field === "goal_link" && val && typeof val === "object") {
                            const link = val as { added?: unknown; removed?: unknown };
                            return (
                              <div key={field} className="rounded bg-muted/50 px-2 py-1">
                                <span className="font-medium">{label}: </span>
                                {"added" in link && (
                                  <span className="text-success">+ {goalLabel(link.added)}</span>
                                )}
                                {"removed" in link && (
                                  <span className="text-destructive">
                                    − {goalLabel(link.removed)}
                                  </span>
                                )}
                              </div>
                            );
                          }
                          const diff = val as { from?: unknown; to?: unknown };
                          return (
                            <div key={field} className="rounded bg-muted/50 px-2 py-1">
                              <span className="font-medium">{label}: </span>
                              <span className="text-muted-foreground line-through">
                                {formatChangeValue(diff?.from)}
                              </span>
                              <span className="mx-1">→</span>
                              <span>{formatChangeValue(diff?.to)}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {h.action === "CREATE" && (
                      <p className="mt-1 text-xs text-muted-foreground">Hoạt động được tạo.</p>
                    )}
                    {h.action === "DELETE" && (
                      <p className="mt-1 text-xs text-muted-foreground">Hoạt động đã bị xoá.</p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const REC_STATUS: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Chờ xử lý", className: "bg-muted text-muted-foreground" },
  PROCESSING: { label: "Đang xử lý", className: "bg-info/10 text-info" },
  RESOLVED: { label: "Đã xử lý", className: "bg-success/10 text-success" },
  OVERDUE: { label: "Quá hạn", className: "bg-destructive/10 text-destructive" },
  REJECTED: { label: "Từ chối", className: "bg-destructive/10 text-destructive" },
};

const REC_PRIORITY: Record<string, { label: string; className: string }> = {
  LOW: { label: "Thấp", className: "bg-muted text-muted-foreground" },
  MEDIUM: { label: "Trung bình", className: "bg-info/10 text-info" },
  HIGH: { label: "Cao", className: "bg-warning/15 text-warning-foreground" },
  URGENT: { label: "Khẩn", className: "bg-destructive/10 text-destructive" },
};

function RecommendationsTab({
  items,
  loading,
}: {
  items: ReferralRecommendation[];
  loading: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Kiến nghị</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-32 w-full" />
        ) : items.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            Chưa có kiến nghị nào cho kế hoạch này.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã</TableHead>
                <TableHead>Tiêu đề</TableHead>
                <TableHead>Ưu tiên</TableHead>
                <TableHead>Ngày phát hành</TableHead>
                <TableHead>Hạn</TableHead>
                <TableHead>Trạng thái</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((r) => {
                const s = REC_STATUS[r.status] ?? { label: r.status, className: "" };
                const p = REC_PRIORITY[r.priority] ?? { label: r.priority, className: "" };
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.code}</TableCell>
                    <TableCell>
                      <div className="font-medium">{r.title}</div>
                      {r.description && (
                        <div className="text-xs text-muted-foreground">{r.description}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={p.className}>
                        {p.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{r.issued_at?.slice(0, 10) ?? "—"}</TableCell>
                    <TableCell className="text-sm">{r.due_at?.slice(0, 10) ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={s.className}>
                        {s.label}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
