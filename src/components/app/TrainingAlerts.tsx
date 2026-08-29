import { Link } from "@tanstack/react-router";
import { AlertTriangle, AlertCircle, ChevronRight, Percent, UserCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getTrainingAlerts, type TrainingAlert } from "@/lib/alerts";

interface Props {
  title?: string;
  limit?: number;
  emptyMessage?: string;
}

function severityStyles(sev: TrainingAlert["severity"]) {
  if (sev === "critical") {
    return {
      wrap: "border-destructive/40 bg-destructive/5",
      icon: "text-destructive bg-destructive/10",
      label: "Nghiêm trọng",
      variant: "destructive" as const,
    };
  }
  return {
    wrap: "border-warning/40 bg-warning/5",
    icon: "text-warning bg-warning/10",
    label: "Cảnh báo",
    variant: "secondary" as const,
  };
}

export function TrainingAlerts({
  title = "Cảnh báo đào tạo",
  limit,
  emptyMessage = "Không có cảnh báo. Các chỉ số đang trong ngưỡng cho phép.",
}: Props) {
  const all = getTrainingAlerts();
  const items = typeof limit === "number" ? all.slice(0, limit) : all;
  const critical = all.filter((a) => a.severity === "critical").length;
  const warning = all.filter((a) => a.severity === "warning").length;

  return (
    <Card>
      <CardHeader className="pb-2 flex-row items-center justify-between space-y-0">
        <div className="space-y-0.5">
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="size-4 text-warning" />
            {title}
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            {all.length === 0
              ? "Tất cả lớp đang đạt chỉ tiêu"
              : `${critical} nghiêm trọng · ${warning} cảnh báo`}
          </p>
        </div>
        {all.length > 0 && (
          <Badge variant={critical > 0 ? "destructive" : "secondary"}>{all.length}</Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-2">
        {items.length === 0 ? (
          <div className="text-sm text-muted-foreground py-6 text-center">{emptyMessage}</div>
        ) : (
          items.map((a) => {
            const s = severityStyles(a.severity);
            const Icon = a.kind === "completion" ? Percent : UserCheck;
            const to = a.kind === "completion" ? "/dao-tao/ket-qua" : "/dao-tao/diem-danh";
            return (
              <Link
                key={a.id}
                to={to}
                className={`flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50 ${s.wrap}`}
              >
                <div
                  className={`size-9 rounded-md flex items-center justify-center shrink-0 ${s.icon}`}
                >
                  <Icon className="size-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-semibold">{a.classCode}</span>
                    <Badge variant={s.variant} className="h-5 text-[10px]">
                      {s.label}
                    </Badge>
                  </div>
                  <div className="text-sm font-medium truncate mt-0.5">{a.className}</div>
                  <div className="text-xs text-muted-foreground">{a.message}</div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`text-lg font-bold tabular-nums ${a.severity === "critical" ? "text-destructive" : "text-warning"}`}
                  >
                    {a.value}%
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground ml-auto" />
                </div>
              </Link>
            );
          })
        )}
        {typeof limit === "number" && all.length > limit && (
          <div className="text-xs text-muted-foreground text-center pt-1">
            <AlertCircle className="size-3 inline mr-1" />
            Còn {all.length - limit} cảnh báo khác
          </div>
        )}
      </CardContent>
    </Card>
  );
}
