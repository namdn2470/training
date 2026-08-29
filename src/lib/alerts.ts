import { classes } from "./mock-data";

export type AlertSeverity = "critical" | "warning";

export interface TrainingAlert {
  id: string;
  severity: AlertSeverity;
  kind: "completion" | "attendance";
  classCode: string;
  className: string;
  value: number; // %
  threshold: number;
  message: string;
}

// Thresholds
export const COMPLETION_WARN = 80;
export const COMPLETION_CRIT = 70;
export const ATTENDANCE_WARN = 85;
export const ATTENDANCE_CRIT = 75;

export function getTrainingAlerts(): TrainingAlert[] {
  const out: TrainingAlert[] = [];
  for (const c of classes) {
    if (c.status !== "completed" && c.status !== "ongoing") continue;

    if (c.passRate < COMPLETION_WARN) {
      out.push({
        id: `pass-${c.code}`,
        severity: c.passRate < COMPLETION_CRIT ? "critical" : "warning",
        kind: "completion",
        classCode: c.code,
        className: c.name,
        value: c.passRate,
        threshold: COMPLETION_WARN,
        message: `Tỷ lệ đạt ${c.passRate}% (ngưỡng ≥ ${COMPLETION_WARN}%)`,
      });
    }
    if (c.attendanceRate < ATTENDANCE_WARN) {
      out.push({
        id: `att-${c.code}`,
        severity: c.attendanceRate < ATTENDANCE_CRIT ? "critical" : "warning",
        kind: "attendance",
        classCode: c.code,
        className: c.name,
        value: c.attendanceRate,
        threshold: ATTENDANCE_WARN,
        message: `Tỷ lệ điểm danh ${c.attendanceRate}% (ngưỡng ≥ ${ATTENDANCE_WARN}%)`,
      });
    }
  }
  // Critical first
  out.sort((a, b) =>
    a.severity === b.severity ? a.value - b.value : a.severity === "critical" ? -1 : 1,
  );
  return out;
}
