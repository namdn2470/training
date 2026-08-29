import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  Ban,
  ShieldCheck,
  FileText,
  ExternalLink,
  Printer,
  History,
  AlertTriangle,
  CalendarClock,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import {
  useCertificates,
  useRevokeCertificate,
  type CertRow,
} from "@/features/training/use-training";
import { CertificateTemplateDialog } from "@/features/training/CertificateTemplateDialog";
import { BulkCertificatePrintDialog } from "@/features/training/BulkCertificatePrintDialog";
import { CertificateHistoryDialog } from "@/features/training/CertificateHistoryDialog";
import { usePermission } from "@/features/authorization/use-permission";
import { PERMISSIONS } from "@/features/authorization/permissions";

export const Route = createFileRoute("/_authenticated/dao-tao/chung-nhan")({
  head: () => ({ meta: [{ title: "Chứng nhận đào tạo" }] }),
  component: Page,
});

const STATUS_LABEL: Record<string, string> = {
  ISSUED: "Đã cấp",
  REVOKED: "Đã thu hồi",
  EXPIRED: "Hết hạn",
};
const STATUS_COLOR: Record<string, string> = {
  ISSUED: "bg-success/10 text-success",
  REVOKED: "bg-destructive/10 text-destructive",
  EXPIRED: "bg-muted text-muted-foreground",
};

function Page() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;
  const q = useCertificates(tenantId);
  const revoke = useRevokeCertificate(tenantId);
  const [search, setSearch] = useState("");
  const [threshold, setThreshold] = useState<number>(30);
  const [onlyExpiring, setOnlyExpiring] = useState(false);
  const [revokeRow, setRevokeRow] = useState<CertRow | null>(null);
  const [viewRow, setViewRow] = useState<CertRow | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [historyRow, setHistoryRow] = useState<CertRow | null>(null);
  const [reason, setReason] = useState("");
  const tenantName = orgCtx.data?.tenants.find((t) => t.id === tenantId)?.name;
  const canViewHistory = usePermission(PERMISSIONS.CERTIFICATE_HISTORY_READ);

  const now = Date.now();
  const daysUntil = useMemo(() => {
    return (iso: string | null) => {
      if (!iso) return null;
      const d = new Date(iso).getTime();
      return Math.ceil((d - now) / 86_400_000);
    };
  }, [now]);
  const expiryState = useMemo(() => {
    return (r: CertRow): "expired" | "soon" | "ok" | "none" => {
      if (r.status !== "ISSUED") return "none";
      const d = daysUntil(r.expire_at);
      if (d === null) return "none";
      if (d < 0) return "expired";
      if (d <= threshold) return "soon";
      return "ok";
    };
  }, [daysUntil, threshold]);

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase();
    let data = q.data ?? [];
    if (s)
      data = data.filter((r) =>
        [r.code, r.student_name, r.student_code, r.class_code, r.class_name].some((v) =>
          v.toLowerCase().includes(s),
        ),
      );
    if (onlyExpiring)
      data = data.filter((r) => {
        const st = expiryState(r);
        return st === "soon" || st === "expired";
      });
    return data;
  }, [q.data, search, onlyExpiring, expiryState]);

  const stats = useMemo(() => {
    const s = { ISSUED: 0, REVOKED: 0, EXPIRED: 0 } as Record<string, number>;
    for (const r of q.data ?? []) s[r.status] = (s[r.status] ?? 0) + 1;
    return s;
  }, [q.data]);

  const expiring = useMemo(() => {
    const list = (q.data ?? []).filter((r) => expiryState(r) === "soon");
    list.sort((a, b) => (daysUntil(a.expire_at) ?? 0) - (daysUntil(b.expire_at) ?? 0));
    return list;
  }, [q.data, expiryState, daysUntil]);

  const overdue = useMemo(
    () => (q.data ?? []).filter((r) => expiryState(r) === "expired"),
    [q.data, expiryState],
  );

  const submitRevoke = async () => {
    if (!revokeRow) return;
    try {
      await revoke.mutateAsync({ id: revokeRow.id, reason });
      toast.success("Đã thu hồi chứng nhận");
      setRevokeRow(null);
      setReason("");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("nav.certificates", "Chứng nhận")}
        crumbs={[{ label: t("nav.training") }, { label: t("nav.certificates", "Chứng nhận") }]}
      />
      <div className="flex flex-wrap gap-2 items-center">
        <Badge variant="outline" className={STATUS_COLOR.ISSUED}>
          Đã cấp: {stats.ISSUED ?? 0}
        </Badge>
        <Badge variant="outline" className={STATUS_COLOR.REVOKED}>
          Đã thu hồi: {stats.REVOKED ?? 0}
        </Badge>
        <Badge variant="outline" className={STATUS_COLOR.EXPIRED}>
          Hết hạn: {stats.EXPIRED ?? 0}
        </Badge>
        <Badge variant="outline" className="bg-warning/10 text-warning border-warning/40">
          <CalendarClock className="size-3 mr-1" /> Sắp hết hạn: {expiring.length}
        </Badge>
        {overdue.length > 0 && (
          <Badge
            variant="outline"
            className="bg-destructive/10 text-destructive border-destructive/40"
          >
            <AlertTriangle className="size-3 mr-1" /> Quá hạn chưa cập nhật: {overdue.length}
          </Badge>
        )}
      </div>

      {(expiring.length > 0 || overdue.length > 0) && (
        <Card className="border-warning/40 bg-warning/5">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="size-5 text-warning shrink-0 mt-0.5" />
              <div className="flex-1 space-y-1">
                <div className="font-semibold text-sm">Cảnh báo chứng nhận sắp hết hạn</div>
                <div className="text-xs text-muted-foreground">
                  Có <b className="text-warning">{expiring.length}</b> chứng nhận sẽ hết hạn trong
                  vòng <b>{threshold}</b> ngày
                  {overdue.length > 0 ? (
                    <>
                      {" "}
                      và <b className="text-destructive">{overdue.length}</b> chứng nhận đã quá hạn
                      nhưng chưa được đánh dấu.
                    </>
                  ) : (
                    "."
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Label className="text-xs text-muted-foreground whitespace-nowrap">Ngưỡng</Label>
                <Select value={String(threshold)} onValueChange={(v) => setThreshold(Number(v))}>
                  <SelectTrigger className="h-8 w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">7 ngày</SelectItem>
                    <SelectItem value="14">14 ngày</SelectItem>
                    <SelectItem value="30">30 ngày</SelectItem>
                    <SelectItem value="60">60 ngày</SelectItem>
                    <SelectItem value="90">90 ngày</SelectItem>
                    <SelectItem value="180">180 ngày</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  variant={onlyExpiring ? "default" : "outline"}
                  onClick={() => setOnlyExpiring((v) => !v)}
                >
                  {onlyExpiring ? "Đang lọc" : "Chỉ hiện sắp hết hạn"}
                </Button>
              </div>
            </div>
            {expiring.length > 0 && (
              <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3 pt-1">
                {expiring.slice(0, 6).map((r) => {
                  const d = daysUntil(r.expire_at) ?? 0;
                  return (
                    <button
                      key={r.id}
                      onClick={() => setViewRow(r)}
                      className="text-left rounded-md border border-warning/30 bg-background hover:bg-muted/50 px-3 py-2 text-xs transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold">{r.code}</span>
                        <Badge
                          variant="outline"
                          className="bg-warning/10 text-warning border-warning/40 shrink-0"
                        >
                          còn {d} ngày
                        </Badge>
                      </div>
                      <div className="truncate text-muted-foreground mt-0.5">
                        {r.student_name} · {r.class_name}
                      </div>
                    </button>
                  );
                })}
                {expiring.length > 6 && (
                  <div className="text-xs text-muted-foreground self-center px-3">
                    …và {expiring.length - 6} chứng nhận khác. Bấm “Chỉ hiện sắp hết hạn” để xem đầy
                    đủ.
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo mã, học viên, lớp..."
              className="max-w-sm"
            />
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => setBulkOpen(true)}>
                <Printer className="size-4 mr-1" /> In hàng loạt theo lớp
              </Button>
              <Badge variant="secondary">{rows.length}</Badge>
            </div>
          </div>
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-2.5">Mã chứng nhận</th>
                  <th className="text-left px-4 py-2.5">Học viên</th>
                  <th className="text-left px-4 py-2.5">Lớp</th>
                  <th className="text-left px-4 py-2.5">Cấp ngày</th>
                  <th className="text-left px-4 py-2.5">Hết hạn</th>
                  <th className="text-left px-4 py-2.5">Trạng thái</th>
                  <th className="text-right px-4 py-2.5 w-32">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-border">
                    <td className="px-4 py-2.5">
                      <div className="font-mono text-xs font-semibold">{r.code}</div>
                      <div
                        className="font-mono text-[10px] text-muted-foreground truncate max-w-[240px]"
                        title={r.verification_hash}
                      >
                        <ShieldCheck className="inline size-3 mr-1" />
                        {r.verification_hash.slice(0, 16)}…
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-mono text-xs">{r.student_code}</span> · {r.student_name}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-mono text-xs">{r.class_code}</span> · {r.class_name}
                    </td>
                    <td className="px-4 py-2.5">
                      {new Date(r.issued_at).toLocaleDateString("vi-VN")}
                    </td>
                    <td className="px-4 py-2.5">
                      {r.expire_at
                        ? (() => {
                            const st = expiryState(r);
                            const d = daysUntil(r.expire_at) ?? 0;
                            const cls =
                              st === "expired"
                                ? "bg-destructive/10 text-destructive border-destructive/40"
                                : st === "soon"
                                  ? "bg-warning/10 text-warning border-warning/40"
                                  : "";
                            return (
                              <div className="flex items-center gap-2">
                                <span>{new Date(r.expire_at).toLocaleDateString("vi-VN")}</span>
                                {(st === "soon" || st === "expired") && (
                                  <Badge variant="outline" className={cls}>
                                    {st === "expired" ? `quá hạn ${-d} ngày` : `còn ${d} ngày`}
                                  </Badge>
                                )}
                              </div>
                            );
                          })()
                        : "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="outline" className={STATUS_COLOR[r.status] ?? ""}>
                        {STATUS_LABEL[r.status] ?? r.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex gap-1 justify-end">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setViewRow(r)}
                          title="Xem mẫu / In"
                        >
                          <FileText className="size-4" />
                        </Button>
                        {canViewHistory && (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setHistoryRow(r)}
                            title="Lịch sử"
                          >
                            <History className="size-4" />
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          asChild
                          title="Trang xác thực công khai"
                        >
                          <a
                            href={`/certificate/verify/${r.code}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <ExternalLink className="size-4" />
                          </a>
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={r.status !== "ISSUED"}
                          onClick={() => {
                            setRevokeRow(r);
                            setReason("");
                          }}
                          title="Thu hồi"
                        >
                          <Ban className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                      {q.isLoading ? "Đang tải..." : "Chưa có chứng nhận"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground pt-2">
            Chứng nhận được cấp từ trang <b>Kết quả</b> khi học viên đã chốt kết quả và đạt yêu cầu.
          </p>
        </CardContent>
      </Card>

      <Dialog open={!!revokeRow} onOpenChange={(v) => !v && setRevokeRow(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thu hồi chứng nhận</DialogTitle>
            <DialogDescription>
              {revokeRow?.code} — {revokeRow?.student_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Lý do thu hồi</Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập lý do..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeRow(null)}>
              Huỷ
            </Button>
            <Button variant="destructive" onClick={submitRevoke} disabled={revoke.isPending}>
              Thu hồi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CertificateTemplateDialog
        row={viewRow}
        open={!!viewRow}
        onOpenChange={(v) => !v && setViewRow(null)}
        tenantName={tenantName}
        tenantId={tenantId}
      />

      <BulkCertificatePrintDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        rows={q.data ?? []}
        tenantName={tenantName}
        tenantId={tenantId}
      />

      <CertificateHistoryDialog
        row={historyRow}
        open={!!historyRow}
        onOpenChange={(v) => !v && setHistoryRow(null)}
      />
    </div>
  );
}
