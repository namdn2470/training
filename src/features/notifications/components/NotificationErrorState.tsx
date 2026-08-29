import { useTranslation } from "react-i18next";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface NotificationErrorStateProps {
  readonly onRetry?: () => void;
}

export function NotificationErrorState({ onRetry }: NotificationErrorStateProps) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <AlertTriangle className="size-8 text-destructive" aria-hidden="true" />
      <p className="text-sm font-medium">{t("notification.error.title")}</p>
      <p className="text-xs text-muted-foreground max-w-[260px]">
        {t("notification.error.description")}
      </p>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          {t("notification.error.retry")}
        </Button>
      )}
    </div>
  );
}
