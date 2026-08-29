import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/features/auth/use-auth";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/_authenticated/tai-khoan/doi-mat-khau")({
  component: ChangePasswordPage,
});

function ChangePasswordPage() {
  const { t } = useTranslation();
  const { updatePassword } = useAuth();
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
    const res = await updatePassword(password);
    setLoading(false);
    if (!res.ok) return toast.error(t(res.error.i18nKey));
    toast.success(t("auth.passwordUpdated"));
    setPassword("");
    setConfirm("");
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t("auth.changePassword")} />
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>{t("auth.changePassword")}</CardTitle>
          <CardDescription>{t("auth.changePasswordDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cp-new">{t("auth.newPassword")}</Label>
              <Input
                id="cp-new"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cp-confirm">{t("auth.confirmPassword")}</Label>
              <Input
                id="cp-confirm"
                type="password"
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={loading}>
                {t("auth.updatePassword")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
