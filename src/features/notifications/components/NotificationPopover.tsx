import { useTranslation } from "react-i18next";
import { CheckCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useNotifications, useMarkAllRead, useUnreadCount } from "../use-notifications";
import { NotificationListItem } from "./NotificationListItem";
import { NotificationEmptyState } from "./NotificationEmptyState";
import { NotificationErrorState } from "./NotificationErrorState";

export interface NotificationPopoverProps {
  readonly tenantId?: string | null;
  readonly onClose?: () => void;
}

export function NotificationPopover({ tenantId = null, onClose }: NotificationPopoverProps) {
  const { t } = useTranslation();
  const list = useNotifications({ tenantId: tenantId ?? null, limit: 20, includeArchived: false });
  const unread = useUnreadCount(tenantId);
  const markAllRead = useMarkAllRead();

  const items = list.data?.items ?? [];
  const hasUnread = (unread.data?.count ?? 0) > 0;

  const handleMarkAll = () => {
    markAllRead.mutate({ tenantId: tenantId ?? null });
  };

  return (
    <div className="flex flex-col" role="region" aria-label={t("notification.popover.regionLabel")}>
      <div className="flex items-center justify-between px-3 py-2">
        <div>
          <h2 className="text-sm font-semibold">{t("notification.popover.title")}</h2>
          <p className="text-xs text-muted-foreground">
            {t("notification.popover.unreadSummary", { count: unread.data?.count ?? 0 })}
          </p>
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={handleMarkAll}
          disabled={!hasUnread || markAllRead.isPending}
          aria-label={t("notification.actions.markAllRead")}
        >
          {markAllRead.isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <CheckCheck className="size-4" aria-hidden="true" />
          )}
          <span className="ml-1">{t("notification.actions.markAllRead")}</span>
        </Button>
      </div>
      <Separator />
      <div aria-live="polite" aria-busy={list.isLoading} className="min-h-40 max-h-[28rem]">
        {list.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>{t("notification.states.loading")}</span>
          </div>
        ) : list.isError ? (
          <NotificationErrorState onRetry={() => list.refetch()} />
        ) : items.length === 0 ? (
          <NotificationEmptyState />
        ) : (
          <ScrollArea className="max-h-[28rem]">
            <ul className="divide-y" aria-label={t("notification.popover.listLabel")}>
              {items.map((n) => (
                <li key={n.notificationId}>
                  <NotificationListItem item={n} onNavigate={onClose} />
                </li>
              ))}
            </ul>
          </ScrollArea>
        )}
      </div>
    </div>
  );
}
