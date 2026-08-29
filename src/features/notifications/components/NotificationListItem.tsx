import { useTranslation } from "react-i18next";
import { Archive, Circle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useArchive, useMarkRead } from "../use-notifications";
import type { NotificationInboxItem } from "@/domain/entities/notification-inbox";
import { cn } from "@/lib/utils";

export interface NotificationListItemProps {
  readonly item: NotificationInboxItem;
  readonly onNavigate?: () => void;
}

function formatWhen(iso: string, lang: string): string {
  try {
    return new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-US", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function NotificationListItem({ item, onNavigate }: NotificationListItemProps) {
  const { t, i18n } = useTranslation();
  const markRead = useMarkRead();
  const archive = useArchive();

  const handleActivate = () => {
    if (!item.isRead) markRead.mutate(item.notificationId);
    if (item.renderedActionUrl) {
      // Same-origin navigation only; URLs are validated server-side against tenant policy.
      window.location.assign(item.renderedActionUrl);
      onNavigate?.();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleActivate();
    }
  };

  const severityToken =
    item.severity === "CRITICAL" || item.severity === "HIGH"
      ? "text-destructive"
      : item.severity === "WARNING"
        ? "text-amber-600 dark:text-amber-400"
        : "text-primary";

  return (
    <div
      className={cn(
        "group flex items-start gap-3 px-3 py-3 hover:bg-accent/50 focus-within:bg-accent/50",
        !item.isRead && "bg-accent/20",
      )}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={handleActivate}
        onKeyDown={handleKeyDown}
        className="flex-1 min-w-0 cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={
          item.isRead
            ? t("notification.item.readLabel", {
                title: item.renderedTitle ?? item.notificationKey,
              })
            : t("notification.item.unreadLabel", {
                title: item.renderedTitle ?? item.notificationKey,
              })
        }
      >
        <div className="flex items-center gap-2">
          {!item.isRead && (
            <Circle
              className={cn("size-2 fill-current shrink-0", severityToken)}
              aria-hidden="true"
            />
          )}
          <p className={cn("text-sm truncate", !item.isRead && "font-semibold")}>
            {item.renderedTitle ?? item.notificationKey}
          </p>
        </div>
        {item.renderedShortBody && (
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
            {item.renderedShortBody}
          </p>
        )}
        <div className="flex items-center gap-2 mt-1">
          <time className="text-[11px] text-muted-foreground" dateTime={item.createdAt}>
            {formatWhen(item.createdAt, i18n.language)}
          </time>
          {item.renderedActionUrl && (
            <span className="inline-flex items-center gap-1 text-[11px] text-primary">
              <ExternalLink className="size-3" aria-hidden="true" />
              {item.renderedActionLabel ?? t("notification.item.openAction")}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="min-h-8 min-w-8 size-8"
          aria-label={t("notification.actions.archive")}
          disabled={archive.isPending}
          onClick={(e) => {
            e.stopPropagation();
            archive.mutate(item.notificationId);
          }}
        >
          <Archive className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
