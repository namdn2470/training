import { ShieldAlert, ArrowLeft, LayoutDashboard } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function PermissionDenied() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const router = useRouter();

  const canGoBack = typeof window !== "undefined" && window.history && window.history.length > 1;

  return (
    <div
      role="alert"
      aria-live="polite"
      className="min-h-[60vh] flex items-center justify-center px-4"
    >
      <div className="max-w-md w-full rounded-xl border border-border bg-card shadow-sm p-8 text-center">
        <div className="mx-auto size-14 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
          <ShieldAlert className="size-7" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-semibold mb-2">{t("permissionDenied.title")}</h1>
        <p className="text-sm text-muted-foreground mb-6">{t("permissionDenied.description")}</p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <Button onClick={() => navigate({ to: "/dashboard" })} className="gap-2">
            <LayoutDashboard className="size-4" />
            {t("permissionDenied.goDashboard")}
          </Button>
          {canGoBack && (
            <Button variant="outline" onClick={() => router.history.back()} className="gap-2">
              <ArrowLeft className="size-4" />
              {t("permissionDenied.goBack")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
