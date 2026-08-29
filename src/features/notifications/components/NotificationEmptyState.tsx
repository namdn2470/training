import { useTranslation } from "react-i18next";
import { Inbox } from "lucide-react";

export function NotificationEmptyState() {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-2 py-10 text-center"
    >
      <Inbox className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium">{t("notification.empty.title")}</p>
      <p className="text-xs text-muted-foreground max-w-[240px]">
        {t("notification.empty.description")}
      </p>
    </div>
  );
}
