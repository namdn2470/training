import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Loader2, Upload, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/features/auth/use-auth";
import { PageHeader } from "@/components/app/PageHeader";
import { getRepositories } from "@/data/repository-provider";

export const Route = createFileRoute("/_authenticated/tai-khoan/ho-so")({
  component: ProfilePage,
});

const PHONE_RE = /^[+\d][\d\s.\-()]{5,19}$/;
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];

function ProfilePage() {
  const { t } = useTranslation();
  const { user, updateProfile } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDisplayName(user?.displayName ?? "");
    setEmail(user?.email ?? "");
    setAvatarUrl(user?.avatarUrl ?? null);
  }, [user?.displayName, user?.email, user?.avatarUrl]);

  useEffect(() => {
    let cancelled = false;
    const userId = user?.id;
    if (!userId) return;
    setLoadingDetails(true);
    getRepositories()
      .profile.getProfileDetails(userId)
      .then((d) => {
        if (cancelled || !d) return;
        setPhone(d.phone ?? "");
        setDepartment(d.department ?? "");
        if (d.displayName) setDisplayName((prev) => prev || d.displayName!);
        if (d.avatarUrl) setAvatarUrl((prev) => prev ?? d.avatarUrl!);
      })
      .catch(() => {
        /* silent — form still usable */
      })
      .finally(() => {
        if (!cancelled) setLoadingDetails(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const initials = (displayName || email || "")
    .split(/\s+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(-2)
    .join("")
    .toUpperCase();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = displayName.trim();
    const trimmedPhone = phone.trim();
    const trimmedDept = department.trim();
    if (!trimmedName) return toast.error(t("auth.displayName"));
    if (trimmedPhone && !PHONE_RE.test(trimmedPhone)) {
      return toast.error(t("auth.phoneInvalid"));
    }

    setLoading(true);
    try {
      const authPayload: { displayName?: string; email?: string } = { displayName: trimmedName };
      if (email && email !== user?.email) authPayload.email = email;
      const res = await updateProfile(authPayload);
      if (!res.ok) {
        toast.error(t(res.error.i18nKey));
        return;
      }

      if (user?.id) {
        await getRepositories().profile.upsertProfileDetails(user.id, {
          displayName: trimmedName,
          phone: trimmedPhone || null,
          department: trimmedDept || null,
        });
      }
      toast.success(t("auth.profileUpdated"));
    } catch {
      toast.error(t("auth.profileUpdateFailed"));
    } finally {
      setLoading(false);
    }
  };

  const onAvatarFile = async (file: File) => {
    if (!user?.id) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error(t("auth.avatarInvalidType"));
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error(t("auth.avatarTooLarge"));
      return;
    }
    setUploadingAvatar(true);
    try {
      const repo = getRepositories().profile;
      const ext = (file.name.split(".").pop() || file.type.split("/")[1] || "png").toLowerCase();
      const url = await repo.uploadAvatar(user.id, {
        file,
        contentType: file.type,
        fileExtension: ext,
      });
      await repo.upsertProfileDetails(user.id, { avatarUrl: url });
      const res = await updateProfile({ avatarUrl: url });
      if (!res.ok) {
        toast.error(t(res.error.i18nKey));
        return;
      }
      setAvatarUrl(url);
      toast.success(t("auth.avatarUpdated"));
    } catch {
      toast.error(t("auth.avatarUpdateFailed"));
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const onRemoveAvatar = async () => {
    if (!user?.id) return;
    setUploadingAvatar(true);
    try {
      const repo = getRepositories().profile;
      await repo.removeAvatar(user.id);
      await repo.upsertProfileDetails(user.id, { avatarUrl: null });
      const res = await updateProfile({ avatarUrl: null });
      if (!res.ok) {
        toast.error(t(res.error.i18nKey));
        return;
      }
      setAvatarUrl(null);
      toast.success(t("auth.avatarUpdated"));
    } catch {
      toast.error(t("auth.avatarUpdateFailed"));
    } finally {
      setUploadingAvatar(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t("auth.profile")} />
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>{t("auth.profile")}</CardTitle>
          <CardDescription>{t("auth.profileDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-6 flex items-center gap-4">
            <Avatar className="size-20">
              {avatarUrl ? <AvatarImage src={avatarUrl} alt={displayName} /> : null}
              <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">
                {initials || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-2">
              <div className="text-sm font-medium">{t("auth.avatar")}</div>
              <div className="text-xs text-muted-foreground">{t("auth.avatarHint")}</div>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ALLOWED_TYPES.join(",")}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void onAvatarFile(f);
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={uploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadingAvatar ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <Upload className="mr-2 size-4" />
                  )}
                  {avatarUrl ? t("auth.avatarChange") : t("auth.avatarUpload")}
                </Button>
                {avatarUrl ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={uploadingAvatar}
                    onClick={onRemoveAvatar}
                  >
                    <Trash2 className="mr-2 size-4" />
                    {t("auth.avatarRemove")}
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="pf-name">{t("auth.displayName")}</Label>
              <Input
                id="pf-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={120}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pf-email">{t("auth.email")}</Label>
              <Input
                id="pf-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pf-phone">{t("auth.phone")}</Label>
              <Input
                id="pf-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={20}
                placeholder="+84 ..."
                disabled={loadingDetails}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pf-dept">{t("auth.department")}</Label>
              <Input
                id="pf-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                maxLength={160}
                disabled={loadingDetails}
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={loading || loadingDetails}>
                {t("auth.save")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
