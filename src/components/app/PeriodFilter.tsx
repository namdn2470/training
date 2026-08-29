import { useTranslation } from "react-i18next";
import { DatePicker } from "@/components/app/DatePicker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CalendarRange } from "lucide-react";

export type PeriodMode = "week" | "month" | "quarter" | "half" | "year" | "custom" | "all";

export type PeriodValue = {
  mode: PeriodMode;
  year: number;
  month: number; // 1-12
  quarter: number; // 1-4
  half: number; // 1-2
  week: number; // ISO week 1-53
  from?: string; // ISO date yyyy-mm-dd (custom)
  to?: string; // ISO date yyyy-mm-dd (custom)
};

const now = new Date();
const CURRENT_YEAR = now.getFullYear();

function isoWeek(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}
function iso(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const defaultPeriod: PeriodValue = {
  mode: "year",
  year: CURRENT_YEAR,
  month: now.getMonth() + 1,
  quarter: Math.floor(now.getMonth() / 3) + 1,
  half: now.getMonth() < 6 ? 1 : 2,
  week: isoWeek(now),
};

export function dateRangeOfPeriod(p: PeriodValue): { from: Date; to: Date } {
  const y = p.year;
  switch (p.mode) {
    case "month":
      return { from: new Date(y, p.month - 1, 1), to: new Date(y, p.month, 0) };
    case "quarter": {
      const s = (p.quarter - 1) * 3;
      return { from: new Date(y, s, 1), to: new Date(y, s + 3, 0) };
    }
    case "half": {
      const s = p.half === 1 ? 0 : 6;
      return { from: new Date(y, s, 1), to: new Date(y, s + 6, 0) };
    }
    case "year":
      return { from: new Date(y, 0, 1), to: new Date(y, 11, 31) };
    case "week": {
      // ISO week start (Mon)
      const jan4 = new Date(y, 0, 4);
      const jan4Day = jan4.getDay() || 7;
      const week1Mon = new Date(y, 0, 4 - (jan4Day - 1));
      const from = new Date(week1Mon);
      from.setDate(week1Mon.getDate() + (p.week - 1) * 7);
      const to = new Date(from);
      to.setDate(from.getDate() + 6);
      return { from, to };
    }
    case "custom": {
      const f = p.from ? new Date(p.from) : new Date(y, 0, 1);
      const t = p.to ? new Date(p.to) : new Date(y, 11, 31);
      return { from: f, to: t };
    }
    case "all":
    default:
      return { from: new Date(2000, 0, 1), to: new Date(2100, 11, 31) };
  }
}

export function monthsInPeriod(p: PeriodValue): number[] {
  if (p.mode === "all") return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const { from, to } = dateRangeOfPeriod(p);
  const set = new Set<number>();
  const cur = new Date(from.getFullYear(), from.getMonth(), 1);
  while (cur <= to) {
    if (cur.getFullYear() === p.year || p.mode === "custom") {
      set.add(cur.getMonth() + 1);
    }
    cur.setMonth(cur.getMonth() + 1);
  }
  if (set.size === 0) set.add(p.month);
  return Array.from(set).sort((a, b) => a - b);
}

export function periodLabel(p: PeriodValue, t: (k: string) => string): string {
  switch (p.mode) {
    case "week":
      return `${t("period.week")} ${p.week}/${p.year}`;
    case "month":
      return `${t("period.month")} ${p.month}/${p.year}`;
    case "quarter":
      return `${t("period.quarter")} ${p.quarter}/${p.year}`;
    case "half":
      return `${p.half === 1 ? t("period.h1") : t("period.h2")} ${p.year}`;
    case "custom":
      return `${p.from ?? ""} → ${p.to ?? ""}`;
    case "all":
      return t("period.all");
    case "year":
    default:
      return `${t("period.year")} ${p.year}`;
  }
}

interface Props {
  value: PeriodValue;
  onChange: (v: PeriodValue) => void;
  years?: number[];
}

export function PeriodFilter({ value, onChange, years }: Props) {
  const { t } = useTranslation();
  const yearOpts = years ?? Array.from({ length: 5 }, (_, i) => CURRENT_YEAR - i);

  const applyPreset = (key: string) => {
    const d = new Date();
    const y = d.getFullYear();
    switch (key) {
      case "thisWeek":
        onChange({ ...value, mode: "week", year: y, week: isoWeek(d) });
        break;
      case "thisMonth":
        onChange({ ...value, mode: "month", year: y, month: d.getMonth() + 1 });
        break;
      case "thisQuarter":
        onChange({
          ...value,
          mode: "quarter",
          year: y,
          quarter: Math.floor(d.getMonth() / 3) + 1,
        });
        break;
      case "thisYear":
        onChange({ ...value, mode: "year", year: y });
        break;
      case "ytd":
        onChange({
          ...value,
          mode: "custom",
          from: iso(new Date(y, 0, 1)),
          to: iso(d),
        });
        break;
      case "last7":
      case "last30":
      case "last90": {
        const days = key === "last7" ? 7 : key === "last30" ? 30 : 90;
        const from = new Date(d);
        from.setDate(d.getDate() - days + 1);
        onChange({ ...value, mode: "custom", from: iso(from), to: iso(d) });
        break;
      }
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={value.mode}
        onValueChange={(v) => onChange({ ...value, mode: v as PeriodMode })}
      >
        <SelectTrigger className="w-full sm:w-[150px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="week">{t("period.byWeek")}</SelectItem>
          <SelectItem value="month">{t("period.byMonth")}</SelectItem>
          <SelectItem value="quarter">{t("period.byQuarter")}</SelectItem>
          <SelectItem value="half">{t("period.byHalf")}</SelectItem>
          <SelectItem value="year">{t("period.byYear")}</SelectItem>
          <SelectItem value="custom">{t("period.byCustom")}</SelectItem>
          <SelectItem value="all">{t("period.all")}</SelectItem>
        </SelectContent>
      </Select>

      {value.mode === "week" && (
        <Select
          value={String(value.week)}
          onValueChange={(v) => onChange({ ...value, week: Number(v) })}
        >
          <SelectTrigger className="w-full sm:w-[120px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {Array.from({ length: 53 }, (_, i) => i + 1).map((w) => (
              <SelectItem key={w} value={String(w)}>
                {t("period.week")} {w}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {value.mode === "month" && (
        <Select
          value={String(value.month)}
          onValueChange={(v) => onChange({ ...value, month: Number(v) })}
        >
          <SelectTrigger className="w-full sm:w-[120px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <SelectItem key={m} value={String(m)}>
                {t("period.month")} {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {value.mode === "quarter" && (
        <Select
          value={String(value.quarter)}
          onValueChange={(v) => onChange({ ...value, quarter: Number(v) })}
        >
          <SelectTrigger className="w-full sm:w-[120px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[1, 2, 3, 4].map((q) => (
              <SelectItem key={q} value={String(q)}>
                {t("period.quarter")} {q}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {value.mode === "half" && (
        <Select
          value={String(value.half)}
          onValueChange={(v) => onChange({ ...value, half: Number(v) })}
        >
          <SelectTrigger className="w-full sm:w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">{t("period.h1")}</SelectItem>
            <SelectItem value="2">{t("period.h2")}</SelectItem>
          </SelectContent>
        </Select>
      )}

      {value.mode !== "custom" && value.mode !== "all" && (
        <Select
          value={String(value.year)}
          onValueChange={(v) => onChange({ ...value, year: Number(v) })}
        >
          <SelectTrigger className="w-full sm:w-[110px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {yearOpts.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {value.mode === "custom" && (
        <>
          <DatePicker
            className="w-full sm:w-[150px]"
            value={value.from}
            onChange={(v) => onChange({ ...value, from: v || undefined })}
            placeholder={t("period.from")}
          />
          <span className="text-muted-foreground text-sm">→</span>
          <DatePicker
            className="w-full sm:w-[150px]"
            value={value.to}
            onChange={(v) => onChange({ ...value, to: v || undefined })}
            placeholder={t("period.to")}
          />
        </>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="h-11 sm:h-9 gap-1.5">
            <CalendarRange className="h-4 w-4" />
            {t("period.preset")}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => applyPreset("thisWeek")}>
            {t("period.thisWeek")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => applyPreset("thisMonth")}>
            {t("period.thisMonth")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => applyPreset("thisQuarter")}>
            {t("period.thisQuarter")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => applyPreset("thisYear")}>
            {t("period.thisYear")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => applyPreset("last7")}>
            {t("period.last7")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => applyPreset("last30")}>
            {t("period.last30")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => applyPreset("last90")}>
            {t("period.last90")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => applyPreset("ytd")}>{t("period.ytd")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
