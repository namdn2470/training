import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { vi } from "date-fns/locale";
import {
  ChevronLeft,
  ChevronRight,
  PlayCircle,
  Flag,
  Activity,
  FileText,
  AlertTriangle,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import {
  useReferralPlans,
  useReferralActivities,
  useReferralRecommendations,
  useReferralUnits,
} from "@/features/referral/use-referral";

export const Route = createFileRoute("/_authenticated/chi-dao-tuyen/lich")({
  head: () => ({ meta: [{ title: "Lịch mốc thời gian chỉ đạo tuyến" }] }),
  component: Page,
});

type MilestoneKind = "plan_start" | "plan_end" | "activity" | "rec_issued" | "rec_due";

type Milestone = {
  kind: MilestoneKind;
  date: string; // yyyy-MM-dd
  title: string;
  status?: string | null;
  unitId?: string | null;
  href: string;
};

const KIND_META: Record<
  MilestoneKind,
  { label: string; description: string; className: string; dot: string; icon: LucideIcon }
> = {
  plan_start: {
    label: "Bắt đầu KH",
    description: "Ngày bắt đầu của kế hoạch chỉ đạo tuyến",
    className: "bg-info/10 text-info border-info/30",
    dot: "bg-info",
    icon: PlayCircle,
  },
  plan_end: {
    label: "Kết thúc KH",
    description: "Ngày kết thúc dự kiến của kế hoạch",
    className: "bg-primary/10 text-primary border-primary/30",
    dot: "bg-primary",
    icon: Flag,
  },
  activity: {
    label: "Hoạt động",
    description: "Ngày thực hiện hoạt động theo kế hoạch",
    className: "bg-warning/15 text-warning-foreground border-warning/30",
    dot: "bg-warning",
    icon: Activity,
  },
  rec_issued: {
    label: "Kiến nghị (phát hành)",
    description: "Ngày phát hành kiến nghị",
    className: "bg-muted text-muted-foreground border-border",
    dot: "bg-muted-foreground",
    icon: FileText,
  },
  rec_due: {
    label: "Kiến nghị (hạn)",
    description: "Hạn xử lý kiến nghị",
    className: "bg-destructive/10 text-destructive border-destructive/30",
    dot: "bg-destructive",
    icon: AlertTriangle,
  },
};

const ALL_KINDS: MilestoneKind[] = ["plan_start", "plan_end", "activity", "rec_issued", "rec_due"];

function Page() {
  const { user } = useAuth();
  const ctx = useOrganizationContext(user?.id ?? null);
  const tenantId = ctx.data?.primaryTenantId ?? null;

  const plansQ = useReferralPlans(tenantId);
  const activitiesQ = useReferralActivities(tenantId);
  const recsQ = useReferralRecommendations(tenantId);
  const unitsQ = useReferralUnits(tenantId);

  const [cursor, setCursor] = useState(new Date());
  const [enabledKinds, setEnabledKinds] = useState<Set<MilestoneKind>>(new Set(ALL_KINDS));
  const [unitFilter, setUnitFilter] = useState<string>("all");
  const [selected, setSelected] = useState<Milestone | null>(null);

  const unitMap = useMemo(
    () => new Map((unitsQ.data ?? []).map((u) => [u.id, u.name])),
    [unitsQ.data],
  );

  const milestones = useMemo<Milestone[]>(() => {
    const list: Milestone[] = [];
    for (const p of plansQ.data ?? []) {
      if (p.start_date) {
        list.push({
          kind: "plan_start",
          date: p.start_date,
          title: `${p.code} — ${p.title}`,
          status: p.status,
          unitId: p.unit_id,
          href: `/chi-dao-tuyen/ke-hoach/${p.id}`,
        });
      }
      if (p.end_date) {
        list.push({
          kind: "plan_end",
          date: p.end_date,
          title: `${p.code} — ${p.title}`,
          status: p.status,
          unitId: p.unit_id,
          href: `/chi-dao-tuyen/ke-hoach/${p.id}`,
        });
      }
    }
    for (const a of activitiesQ.data ?? []) {
      if (!a.activity_date) continue;
      list.push({
        kind: "activity",
        date: a.activity_date,
        title: a.title,
        status: a.status,
        unitId: a.unit_id,
        href: a.plan_id ? `/chi-dao-tuyen/ke-hoach/${a.plan_id}` : "/chi-dao-tuyen/hoat-dong",
      });
    }
    for (const r of recsQ.data ?? []) {
      if (r.issued_at) {
        list.push({
          kind: "rec_issued",
          date: r.issued_at.slice(0, 10),
          title: `${r.code} — ${r.title}`,
          status: r.status,
          unitId: r.unit_id,
          href: "/chi-dao-tuyen/kien-nghi",
        });
      }
      if (r.due_at) {
        list.push({
          kind: "rec_due",
          date: r.due_at.slice(0, 10),
          title: `${r.code} — ${r.title}`,
          status: r.status,
          unitId: r.unit_id,
          href: "/chi-dao-tuyen/kien-nghi",
        });
      }
    }
    return list;
  }, [plansQ.data, activitiesQ.data, recsQ.data]);

  const filtered = useMemo(
    () =>
      milestones.filter(
        (m) => enabledKinds.has(m.kind) && (unitFilter === "all" || m.unitId === unitFilter),
      ),
    [milestones, enabledKinds, unitFilter],
  );

  const byDate = useMemo(() => {
    const map = new Map<string, Milestone[]>();
    for (const m of filtered) {
      const list = map.get(m.date) ?? [];
      list.push(m);
      map.set(m.date, list);
    }
    return map;
  }, [filtered]);

  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days: Date[] = [];
  for (let d = gridStart; d <= gridEnd; d = new Date(d.getTime() + 24 * 3600 * 1000)) {
    days.push(d);
  }
  const weekdays = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  const today = new Date();
  const monthItems = filtered
    .filter((m) => {
      const d = parseISO(m.date);
      return d >= monthStart && d <= monthEnd;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const toggleKind = (k: MilestoneKind) => {
    setEnabledKinds((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  };

  const unitOptions = unitsQ.data ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Lịch mốc thời gian chỉ đạo tuyến"
        crumbs={[{ label: "Chỉ đạo tuyến" }, { label: "Lịch mốc thời gian" }]}
      />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Chú giải mốc thời gian
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {ALL_KINDS.map((k) => {
              const meta = KIND_META[k];
              const Icon = meta.icon;
              return (
                <div
                  key={k}
                  className={`flex items-start gap-2 rounded-md border px-2.5 py-2 ${meta.className}`}
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium">{meta.label}</div>
                    <div className="text-[11px] opacity-80">{meta.description}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="outline"
              className="h-8 w-8"
              onClick={() => setCursor(addMonths(cursor, -1))}
              aria-label="Tháng trước"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="min-w-40 text-center text-base capitalize">
              {format(cursor, "MMMM yyyy", { locale: vi })}
            </CardTitle>
            <Button
              size="icon"
              variant="outline"
              className="h-8 w-8"
              onClick={() => setCursor(addMonths(cursor, 1))}
              aria-label="Tháng sau"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="ghost" className="h-8" onClick={() => setCursor(new Date())}>
              Hôm nay
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Select value={unitFilter} onValueChange={setUnitFilter}>
              <SelectTrigger className="h-8 w-56">
                <SelectValue placeholder="Tất cả đơn vị" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả đơn vị</SelectItem>
                {unitOptions.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex flex-wrap items-center gap-3">
              {ALL_KINDS.map((k) => {
                const Icon = KIND_META[k].icon;
                return (
                  <label
                    key={k}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground"
                  >
                    <Checkbox checked={enabledKinds.has(k)} onCheckedChange={() => toggleKind(k)} />
                    <Icon className={`h-3.5 w-3.5 ${KIND_META[k].dot.replace("bg-", "text-")}`} />
                    {KIND_META[k].label}
                  </label>
                );
              })}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-md border bg-border text-xs">
            {weekdays.map((w) => (
              <div
                key={w}
                className="bg-muted px-2 py-1 text-center font-medium text-muted-foreground"
              >
                {w}
              </div>
            ))}
            {days.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const items = byDate.get(key) ?? [];
              const inMonth = isSameMonth(day, cursor);
              const isToday = isSameDay(day, today);
              return (
                <div
                  key={key}
                  className={`min-h-24 bg-background p-1.5 ${
                    inMonth ? "" : "bg-muted/30 text-muted-foreground"
                  }`}
                >
                  <div
                    className={`mb-1 flex items-center justify-between text-[11px] ${
                      isToday ? "font-semibold text-primary" : ""
                    }`}
                  >
                    <span>{format(day, "d")}</span>
                    {items.length > 0 && (
                      <span className="text-muted-foreground">{items.length}</span>
                    )}
                  </div>
                  <div className="space-y-1">
                    {items.slice(0, 3).map((m, i) => {
                      const Icon = KIND_META[m.kind].icon;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setSelected(m)}
                          className={`flex w-full items-center gap-1 truncate rounded border px-1.5 py-0.5 text-left text-[10.5px] leading-tight hover:brightness-95 ${KIND_META[m.kind].className}`}
                          title={`${KIND_META[m.kind].label}: ${m.title}`}
                        >
                          <Icon className="h-3 w-3 shrink-0" />
                          <span className="truncate">{m.title}</span>
                        </button>
                      );
                    })}
                    {items.length > 3 && (
                      <div className="text-[10px] text-muted-foreground">
                        +{items.length - 3} mục khác
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Danh sách mốc trong tháng ({monthItems.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {monthItems.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Không có mốc thời gian nào trong tháng này.
            </div>
          ) : (
            <ul className="divide-y">
              {monthItems.map((m, i) => {
                const Icon = KIND_META[m.kind].icon;
                return (
                  <li key={i} className="flex items-center gap-3 py-2 text-sm">
                    <span className="w-24 font-mono text-xs text-muted-foreground">{m.date}</span>
                    <Badge variant="outline" className={`gap-1 ${KIND_META[m.kind].className}`}>
                      <Icon className="h-3 w-3" />
                      {KIND_META[m.kind].label}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => setSelected(m)}
                      className="flex-1 truncate text-left font-medium hover:underline"
                    >
                      {m.title}
                    </button>
                    {m.unitId && (
                      <span className="text-xs text-muted-foreground">
                        {unitMap.get(m.unitId) ?? "—"}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={selected !== null} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="sm:max-w-md">
          {selected &&
            (() => {
              const meta = KIND_META[selected.kind];
              const Icon = meta.icon;
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-base">
                      <Icon className="h-4 w-4" />
                      {selected.title}
                    </DialogTitle>
                    <DialogDescription>{meta.description}</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="w-24 text-muted-foreground">Loại mốc</span>
                      <Badge variant="outline" className={`gap-1 ${meta.className}`}>
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-24 text-muted-foreground">Ngày</span>
                      <span className="font-mono">{selected.date}</span>
                    </div>
                    {selected.status && (
                      <div className="flex items-center gap-2">
                        <span className="w-24 text-muted-foreground">Trạng thái</span>
                        <Badge variant="secondary">{selected.status}</Badge>
                      </div>
                    )}
                    {selected.unitId && (
                      <div className="flex items-center gap-2">
                        <span className="w-24 text-muted-foreground">Đơn vị</span>
                        <span>{unitMap.get(selected.unitId) ?? "—"}</span>
                      </div>
                    )}
                  </div>
                  <DialogFooter className="gap-2 sm:gap-2">
                    <Button variant="outline" onClick={() => setSelected(null)}>
                      Đóng
                    </Button>
                    <Button asChild>
                      <Link to={selected.href}>Mở trang chi tiết</Link>
                    </Button>
                  </DialogFooter>
                </>
              );
            })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
