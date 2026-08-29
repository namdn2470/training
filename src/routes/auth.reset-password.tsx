import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/features/auth/use-auth";

export const Route = createFileRoute("/auth/reset-password")({
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const auth = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error(t("auth.passwordsMismatch"));
      return;
    }
    setLoading(true);
    const res = await auth.updatePassword(password);
    setLoading(false);
    if (!res.ok) return toast.error(t(res.error.i18nKey));
    toast.success(t("auth.passwordUpdated"));
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">{t("auth.resetPassword")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("auth.resetPasswordDesc")}</p>
      </div>
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="rp-password">{t("auth.newPassword")}</Label>
          <Input
            id="rp-password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rp-confirm">{t("auth.confirmPassword")}</Label>
          <Input
            id="rp-confirm"
            type="password"
            required
            minLength={6}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {t("auth.updatePassword")}
        </Button>
      </form>
      <div className="text-center text-xs">
        <Link to="/auth/login" className="text-muted-foreground hover:text-foreground">
          {t("auth.backToLogin")}
        </Link>
      </div>
    </div>
  );
}
