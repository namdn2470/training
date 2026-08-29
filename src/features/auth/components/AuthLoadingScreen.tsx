import { HeartPulse, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";

export function AuthLoadingScreen() {
  const { t } = useTranslation();
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-background px-4"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="size-14 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
          <HeartPulse className="size-7" />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          <span>{t("auth.loading")}</span>
        </div>
      </div>
    </div>
  );
}
