import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Building2, Save } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAdminTenants,
  useUpsertTenant,
} from "@/features/organization/use-admin-organization";

export const Route = createFileRoute("/_authenticated/quan-tri/tenant")({
  head: () => ({
    meta: [
      { title: "Cài đặt tenant" },
      {
        name: "description",
        content: "Cập nhật mã, tên và cấu hình cơ bản (locale, timezone, trạng thái) cho tenant.",
      },
    ],
  }),
  component: Page,
});

const STATUSES = ["ACTIVE", "SUSPENDED", "ARCHIVED"] as const;
const LOCALES = [
  { value: "vi", label: "Tiếng Việt (vi)" },
  { value: "en", label: "English (en)" },
];
const TIMEZONES = [
  "Asia/Ho_Chi_Minh",
  "Asia/Bangkok",
  "Asia/Singapore",
  "Asia/Tokyo",
  "UTC",
];

function Page() {
  const tenants = useAdminTenants();
  const upsert = useUpsertTenant();
  const [tenantId, setTenantId] = useState<string | null>(null);

  const active = useMemo(
    () => (tenants.data ?? []).find((t) => t.id === tenantId) ?? null,
    [tenants.data, tenantId],
  );

  useEffect(() => {
    if (!tenantId && (tenants.data ?? []).length > 0) {
      setTenantId(tenants.data![0].id);
    }
  }, [tenantId, tenants.data]);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [status, setStatus] = useState<string>("ACTIVE");
  const [locale, setLocale] = useState<string>("vi");
  const [timezone, setTimezone] = useState<string>("Asia/Ho_Chi_Minh");

  useEffect(() => {
    if (!active) return;
    setCode(active.code);
    setName(active.name);
    setShortName(active.short_name ?? "");
    setStatus(active.status);
    setLocale(active.default_locale);
    setTimezone(active.timezone);
  }, [active]);

  const codeValid = /^[A-Z0-9][A-Z0-9_-]{1,31}$/.test(code);
  const nameValid = name.trim().length > 0;
  const canSave = !!active && codeValid && nameValid && !upsert.isPending;

  const submit = () => {
    if (!active || !canSave) return;
    upsert.mutate({
      id: active.id,
      code,
      name: name.trim(),
      short_name: shortName.trim() || null,
      status,
      default_locale: locale,
      timezone,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Cài đặt tenant" />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-6">
          <Label className="text-sm font-medium">Tenant</Label>
          <Select value={tenantId ?? ""} onValueChange={(v) => setTenantId(v || null)}>
            <SelectTrigger className="w-80">
              <SelectValue placeholder="Chọn tenant…" />
            </SelectTrigger>
            <SelectContent>
              {(tenants.data ?? []).map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name} <span className="text-muted-foreground">· {t.code}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {active && (
            <Badge variant="outline" className="font-mono text-[11px]">
              rev {active.row_version}
            </Badge>
          )}
        </CardContent>
      </Card>

      {!active ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Chọn tenant để chỉnh cấu hình.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="size-4" />
              Thông tin cơ bản
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Mã tenant *</Label>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="VD: DKTWCTO"
                  className="font-mono"
                />
                {!codeValid && code && (
                  <p className="text-xs text-destructive">
                    Chỉ dùng A–Z, 0–9, `_` hoặc `-` (2–32 ký tự, bắt đầu bằng chữ/số).
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Tên viết tắt</Label>
                <Input
                  value={shortName}
                  onChange={(e) => setShortName(e.target.value)}
                  placeholder="VD: BV ĐKTW Cần Thơ"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Tên đầy đủ *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Bệnh viện Đa khoa Trung ương Cần Thơ"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Trạng thái</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Ngôn ngữ mặc định</Label>
                <Select value={locale} onValueChange={setLocale}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCALES.map((l) => (
                      <SelectItem key={l.value} value={l.value}>
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Múi giờ</Label>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="ghost" onClick={() => setTenantId(active.id)} disabled={upsert.isPending}>
                Hoàn tác
              </Button>
              <Button onClick={submit} disabled={!canSave}>
                <Save className="size-4 mr-1" />
                {upsert.isPending ? "Đang lưu…" : "Lưu thay đổi"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
