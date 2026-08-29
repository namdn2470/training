import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

const MAP: Record<string, { key: string; cls: string }> = {
  upcoming: { key: "status.upcoming", cls: "bg-info/10 text-info border-info/20" },
  ongoing: {
    key: "status.ongoing",
    cls: "bg-warning/15 text-warning-foreground border-warning/30 [color:oklch(0.45_0.14_75)]",
  },
  completed: { key: "status.completed", cls: "bg-success/10 text-success border-success/20" },
  cancelled: { key: "status.cancelled", cls: "bg-muted text-muted-foreground border-border" },
  active: { key: "status.ongoing", cls: "bg-success/10 text-success border-success/20" },
  graduated: { key: "status.completed", cls: "bg-info/10 text-info border-info/20" },
  paused: { key: "status.cancelled", cls: "bg-muted text-muted-foreground border-border" },
  processing: { key: "status.ongoing", cls: "bg-info/10 text-info border-info/20" },
  overdue: {
    key: "status.cancelled",
    cls: "bg-destructive/10 text-destructive border-destructive/20",
  },
  resolved: { key: "status.completed", cls: "bg-success/10 text-success border-success/20" },
  valid: { key: "status.completed", cls: "bg-success/10 text-success border-success/20" },
  expiring: {
    key: "status.ongoing",
    cls: "bg-warning/20 border-warning/30 [color:oklch(0.45_0.14_75)]",
  },
  expired: {
    key: "status.cancelled",
    cls: "bg-destructive/10 text-destructive border-destructive/20",
  },
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const { t } = useTranslation();
  const s = MAP[status] ?? { key: status, cls: "bg-muted text-muted-foreground border-border" };
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-medium",
        s.cls,
      )}
    >
      {label ?? t(s.key)}
    </span>
  );
}
