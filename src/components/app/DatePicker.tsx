import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarIcon, X } from "lucide-react";
import { PickerCalendarPanel } from "@/components/app/PickerCalendarPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  formatDateDisplay,
  parseDateValue,
  parseTypedDate,
  pickerPopoverContentProps,
  toIsoDate,
} from "@/lib/date-input";
import { cn } from "@/lib/utils";

export type DatePickerProps = {
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  clearable?: boolean;
  id?: string;
};

export function DatePicker({
  value,
  onChange,
  placeholder,
  disabled,
  className,
  clearable = true,
  id,
}: DatePickerProps) {
  const { t } = useTranslation();
  const date = parseDateValue(value);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(date ? formatDateDisplay(date) : "");

  useEffect(() => {
    const d = parseDateValue(value);
    setText(d ? formatDateDisplay(d) : "");
  }, [value]);

  const applyText = () => {
    if (!text.trim()) {
      onChange("");
      return;
    }
    const parsed = parseTypedDate(text);
    if (parsed) {
      onChange(toIsoDate(parsed));
      setText(formatDateDisplay(parsed));
    } else {
      const d = parseDateValue(value);
      setText(d ? formatDateDisplay(d) : "");
    }
  };

  const ph = placeholder ?? t("datePicker.placeholder", { defaultValue: "dd/mm/yyyy" });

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
              aria-label={t("datePicker.openCalendar", { defaultValue: "Chọn ngày" })}
            >
              <CalendarIcon className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
        </div>
      </div>
      <PopoverContent {...pickerPopoverContentProps}>
        <PickerCalendarPanel
          selected={date}
          onSelect={(d) => {
            onChange(toIsoDate(d));
            setText(formatDateDisplay(d));
          }}
          onClose={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}
