import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/features/auth/use-auth";

export const Route = createFileRoute("/auth/forgot-password")({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { t } = useTranslation();
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await auth.resetPasswordForEmail(email);
    setLoading(false);
    if (!res.ok) return toast.error(t(res.error.i18nKey));
    setSent(true);
    toast.success(t("auth.resetLinkSent"));
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">{t("auth.forgotPassword")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("auth.forgotPasswordDesc")}</p>
      </div>
      {sent ? (
        <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
          {t("auth.resetLinkSent")}
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="fp-email">{t("auth.email")}</Label>
            <Input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {t("auth.sendResetLink")}
          </Button>
        </form>
      )}
      <div className="text-center text-xs">
        <Link to="/auth/login" className="text-muted-foreground hover:text-foreground">
          {t("auth.backToLogin")}
        </Link>
      </div>
    </div>
  );
}
