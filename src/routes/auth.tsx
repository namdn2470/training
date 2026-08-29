import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { HeartPulse } from "lucide-react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { safeRedirect } from "@/features/auth/safe-redirect";

const authSearchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/auth")({
  validateSearch: authSearchSchema,
  ssr: false,
  beforeLoad: async ({ search }) => {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      const target = search.redirect ? safeRedirect(search.redirect) : "/dashboard";
      throw redirect({ to: target as "/dashboard" });
    }
  },
  component: AuthLayout,
});

function AuthLayout() {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-6 justify-center">
          <div className="size-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <HeartPulse className="size-6" />
          </div>
          <div>
            <div className="text-base font-semibold">{t("app.name")}</div>
            <div className="text-xs text-muted-foreground">{t("app.tagline")}</div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
