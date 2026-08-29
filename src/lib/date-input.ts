import { format, isValid, parse, parseISO } from "date-fns";

export const DATE_DISPLAY = "dd/MM/yyyy";
export const DATETIME_DISPLAY = "dd/MM/yyyy HH:mm";
export const ISO_DATE = "yyyy-MM-dd";

/** Parse API / form value (yyyy-mm-dd, ISO datetime, or empty). */
export function parseDateValue(value?: string | null): Date | undefined {
  if (!value) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const d = parseISO(value);
    return isValid(d) ? d : undefined;
  }
  const d = new Date(value);
  return isValid(d) ? d : undefined;
}

export function toIsoDate(d: Date): string {
  return format(d, ISO_DATE);
}

export function toIsoDateTime(d: Date): string {
  return d.toISOString();
}

/** Local datetime string compatible with datetime-local / Date parsing. */
export function toLocalDateTimeInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDateDisplay(d: Date): string {
  return format(d, DATE_DISPLAY);
}

export function formatDateTimeDisplay(d: Date): string {
  return format(d, DATETIME_DISPLAY);
}

export function parseTypedDate(text: string): Date | undefined {
  const trimmed = text.trim();
  if (!trimmed) return undefined;
  const d = parse(trimmed, DATE_DISPLAY, new Date());
  return isValid(d) ? d : undefined;
}

export function parseTypedDateTime(text: string): Date | undefined {
  const trimmed = text.trim();
  if (!trimmed) return undefined;
  const d = parse(trimmed, DATETIME_DISPLAY, new Date());
  return isValid(d) ? d : undefined;
}

export function clampMinute(m: number): number {
  return Math.min(59, Math.max(0, m));
}

export function clampHour(h: number): number {
  return Math.min(23, Math.max(0, h));
}

export function setTimeOnDate(base: Date, hour: number, minute: number): Date {
  const d = new Date(base);
  d.setHours(clampHour(hour), clampMinute(minute), 0, 0);
  return d;
}

/** Compact calendar styling for date/time picker popovers. */
export const pickerCalendarClass =
  "p-1 pointer-events-auto [--cell-size:1.25rem] text-[11px] leading-none";

export const pickerCalendarClassNames = {
  week: "mt-0.5 flex w-full",
  weekday: "text-[0.65rem] flex-1 select-none rounded font-normal py-0.5",
  caption_label:
    "flex h-full min-w-0 flex-1 items-center justify-between gap-0.5 px-1.5 text-[11px] font-medium select-none pointer-events-none [&>svg]:text-muted-foreground [&>svg]:size-3 shrink-0",
  button_previous: "h-6 w-6",
  button_next: "h-6 w-6",
  month_caption: "flex h-7 w-full items-center justify-center px-0.5",
  dropdowns: "grid grid-cols-2 gap-1.5 w-full items-center",
  dropdown_root:
    "relative flex h-6 min-w-0 w-full items-center rounded-md border border-input bg-background shadow-xs has-focus:border-ring has-focus:ring-ring/50 has-focus:ring-[3px]",
  dropdown: "absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0",
  months_dropdown: "",
  years_dropdown: "",
};

/** Keep popover inside viewport / dialog. */
export const pickerPopoverContentClass = "w-[min(calc(100vw-2rem),260px)] p-0";

export const pickerPopoverContentProps = {
  align: "start" as const,
  side: "right" as const,
  sideOffset: 8,
  collisionPadding: 16,
  avoidCollisions: true,
  className: pickerPopoverContentClass,
};
