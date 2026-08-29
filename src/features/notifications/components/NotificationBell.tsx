import { Bell } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useUnreadCount } from "../use-notifications";
import { NotificationPopover } from "./NotificationPopover";
import { useState } from "react";

export interface NotificationBellProps {
  readonly tenantId?: string | null;
}

/**
 * Accessible notification bell:
 *  - `<button>` element via shadcn Button ⇒ keyboard + focus-visible built in.
 *  - Numeric unread badge announced through `aria-label` (single accessible name)
 *    with `aria-live="polite"` for screen readers on count changes.
 *  - Badge dot marked `aria-hidden` (numerical value already in label).
 */
export function NotificationBell({ tenantId = null }: NotificationBellProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError } = useUnreadCount(tenantId);
  const count = data?.count ?? 0;

  const label = isError
    ? t("notification.bell.errorLabel")
    : isLoading
      ? t("notification.bell.loadingLabel")
      : count > 0
        ? t("notification.bell.unreadLabel", { count })
        : t("notification.bell.emptyLabel");

  const displayCount = count > 99 ? "99+" : String(count);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative min-h-11 min-w-11"
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={open}
        >
          <Bell className="size-5" aria-hidden="true" />
          {count > 0 && (
            <Badge
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 text-[10px] rounded-full bg-destructive"
            >
              {displayCount}
            </Badge>
          )}
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {label}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0" sideOffset={8}>
        <NotificationPopover tenantId={tenantId} onClose={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
