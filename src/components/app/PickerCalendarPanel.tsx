import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  pickerCalendarClass,
  pickerCalendarClassNames,
} from "@/lib/date-input";

type PickerCalendarPanelProps = {
  selected?: Date;
  onSelect: (date: Date) => void;
  /** Close popover after picking a day (default true). */
  closeOnSelect?: boolean;
  onClose?: () => void;
};

/** Compact calendar panel — shared by DatePicker and DateTimePicker popovers. */
export function PickerCalendarPanel({
  selected,
  onSelect,
  closeOnSelect = true,
  onClose,
}: PickerCalendarPanelProps) {
  const { t } = useTranslation();

  return (
    <>
      <Calendar
        mode="single"
        captionLayout="dropdown"
        hideNavigation
        showOutsideDays={false}
        selected={selected}
        onSelect={(d) => {
          if (d) {
            onSelect(d);
            if (closeOnSelect) onClose?.();
          }
        }}
        initialFocus
        className={pickerCalendarClass}
        classNames={pickerCalendarClassNames}
      />
      <div className="flex border-t p-1 gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1 h-7 text-xs"
          onClick={() => {
            const today = new Date();
            onSelect(today);
            if (closeOnSelect) onClose?.();
          }}
        >
          {t("datePicker.today", { defaultValue: "Hôm nay" })}
        </Button>
      </div>
    </>
  );
}
