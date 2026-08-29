import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  clampHour,
  clampMinute,
  formatDateTimeDisplay,
  parseDateValue,
  parseTypedDateTime,
  pickerCalendarClass,
  pickerCalendarClassNames,
  pickerPopoverContentProps,
  setTimeOnDate,
  toIsoDateTime,
  toLocalDateTimeInput,
} from "@/lib/date-input";
import { cn } from "@/lib/utils";

export type DateTimePickerProps = {
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  clearable?: boolean;
  id?: string;
  /** ISO string (default) or local yyyy-mm-ddTHH:mm for legacy forms. */
  outputFormat?: "iso" | "local";
};

function emitValue(d: Date, outputFormat: "iso" | "local"): string {
  return outputFormat === "local" ? toLocalDateTimeInput(d) : toIsoDateTime(d);
}

export function DateTimePicker({
  value,
  onChange,
  placeholder,
  disabled,
  className,
  clearable = true,
  id,
  outputFormat = "iso",
}: DateTimePickerProps) {
  const { t } = useTranslation();
  const date = parseDateValue(value);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(date ? formatDateTimeDisplay(date) : "");
  const [hour, setHour] = useState(date ? date.getHours() : 0);
  const [minute, setMinute] = useState(date ? date.getMinutes() : 0);
  const [calendarDay, setCalendarDay] = useState<Date | undefined>(date);

  const hourOptions = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);
  const minuteOptions = useMemo(() => Array.from({ length: 60 }, (_, i) => i), []);

  useEffect(() => {
    const d = parseDateValue(value);
    setText(d ? formatDateTimeDisplay(d) : "");
    if (d) {
      setHour(d.getHours());
      setMinute(d.getMinutes());
      setCalendarDay(d);
    }
  }, [value]);

  const applyDateTime = (base: Date, h: number, m: number, close = false) => {
    const next = setTimeOnDate(base, h, m);
    onChange(emitValue(next, outputFormat));
    setText(formatDateTimeDisplay(next));
    setHour(next.getHours());
    setMinute(next.getMinutes());
    setCalendarDay(next);
    if (close) setOpen(false);
  };

  const applyText = () => {
    if (!text.trim()) {
      onChange("");
      return;
    }
    const parsed = parseTypedDateTime(text);
    if (parsed) {
      onChange(emitValue(parsed, outputFormat));
      setHour(parsed.getHours());
      setMinute(parsed.getMinutes());
      setCalendarDay(parsed);
    } else {
      const d = parseDateValue(value);
      setText(d ? formatDateTimeDisplay(d) : "");
    }
  };

  const ph =
    placeholder ?? t("datePicker.datetimePlaceholder", { defaultValue: "dd/mm/yyyy hh:mm" });

  const baseForTime = calendarDay ?? new Date();

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <div className={cn("relative flex w-full min-w-0", className)}>
        <Input
          id={id}
          value={text}
          disabled={disabled}
          placeholder={ph}
          className="pr-16"
          onChange={(e) => setText(e.target.value)}
          onBlur={applyText}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              applyText();
              setOpen(false);
            }
          }}
        />
        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {clearable && value && !disabled ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => {
                onChange("");
                setText("");
                setCalendarDay(undefined);
              }}
              aria-label={t("datePicker.clear", { defaultValue: "Xóa" })}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          ) : null}
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              disabled={disabled}
              aria-label={t("datePicker.openCalendar", { defaultValue: "Chọn ngày giờ" })}
            >
              <CalendarIcon className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
        </div>
      </div>
      <PopoverContent {...pickerPopoverContentProps}>
        <Calendar
          mode="single"
          captionLayout="dropdown"
          hideNavigation
          showOutsideDays={false}
          selected={calendarDay}
          onSelect={(d) => {
            if (d) {
              setCalendarDay(d);
              applyDateTime(d, hour, minute);
            }
          }}
          initialFocus
          className={pickerCalendarClass}
          classNames={pickerCalendarClassNames}
        />
        <div className="border-t px-1.5 py-1 flex items-center gap-1.5">
          <Label className="text-[10px] text-muted-foreground shrink-0">
            {t("datePicker.time", { defaultValue: "Giờ" })}
          </Label>
          <div className="flex items-center gap-1 flex-1 min-w-0">
            <Select
              value={String(hour)}
              onValueChange={(v) => {
                const h = clampHour(Number(v));
                setHour(h);
                applyDateTime(baseForTime, h, minute);
              }}
            >
              <SelectTrigger className="h-7 w-14 text-xs px-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-40">
                {hourOptions.map((h) => (
                  <SelectItem key={h} value={String(h)}>
                    {String(h).padStart(2, "0")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-muted-foreground text-xs">:</span>
            <Select
              value={String(minute)}
              onValueChange={(v) => {
                const m = clampMinute(Number(v));
                setMinute(m);
                applyDateTime(baseForTime, hour, m);
              }}
            >
              <SelectTrigger className="h-7 w-14 text-xs px-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-40">
                {minuteOptions.map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {String(m).padStart(2, "0")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex border-t p-1 gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex-1 h-7 text-xs"
            onClick={() => {
              const now = new Date();
              applyDateTime(now, now.getHours(), now.getMinutes(), true);
            }}
          >
            {t("datePicker.now", { defaultValue: "Bây giờ" })}
          </Button>
          <Button
            type="button"
            size="sm"
            className="flex-1 h-7 text-xs"
            onClick={() => setOpen(false)}
          >
            {t("common.done", { defaultValue: "Xong" })}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
