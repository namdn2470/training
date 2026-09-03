import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Download, ExternalLink, Eye, Search, Sparkles, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { DataTable, type Column } from "@/components/app/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getRepositories } from "@/data/repository-provider";
import type {
  ApplicationRecord,
  ApplicationStatus,
} from "@/data/contracts/training-registration-repository";
import {
  APPLICANT_TYPE_SHORT,
  APPLICATION_STATUS_COLOR,
  APPLICATION_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
  formatCurrencyVnd,
  formatDateVn,
} from "@/features/registration/format";
import { LinkStudentDialog } from "@/features/registration/link-student-dialog";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import { usePermissionState } from "@/features/authorization/use-permission";
import { PERMISSIONS } from "@/features/authorization/permissions";
import { PermissionDenied } from "@/components/shared/states/PermissionDenied";
import { exportToCSV, exportToXLSX, type ExportColumn } from "@/lib/export-table";

export const Route = createFileRoute("/_authenticated/dao-tao/hoc-vien-dang-ky")({
  head: () => ({
    meta: [
      { title: "Học viên đăng ký online — Quản lý đào tạo MobiFone" },
      {
        name: "description",
        content:
          "Quản lý hồ sơ học viên đăng ký khóa học trực tuyến: tra cứu, trích xuất thông tin và đưa vào danh sách lớp.",
      },
      { property: "og:title", content: "Học viên đăng ký online" },
      {
        property: "og:description",
        content: "Trích xuất thông tin học viên đăng ký online và ghi danh vào lớp.",
      },
    ],
  }),
  component: Page,
});

const STATUS_FILTER: { value: string; label: string }[] = [
  { value: "ALL", label: "Tất cả trạng thái" },
  ...(Object.keys(APPLICATION_STATUS_LABEL) as ApplicationStatus[]).map((s) => ({
    value: s,
    label: APPLICATION_STATUS_LABEL[s],
  })),
];

type Row = ApplicationRecord & Record<string, unknown>;

const EXPORT_COLUMNS: ExportColumn<ApplicationRecord>[] = [
  { header: "Mã hồ sơ", value: (r) => r.code },
  { header: "Họ và tên", value: (r) => r.fullName },
  { header: "Ngày sinh", value: (r) => r.dateOfBirth ?? "" },
  { header: "Giới tính", value: (r) => r.gender ?? "" },
  { header: "CCCD/CMND", value: (r) => r.citizenId ?? "" },
  { header: "Điện thoại", value: (r) => r.phone ?? "" },
  { header: "Email", value: (r) => r.email ?? "" },
  { header: "Đơn vị công tác", value: (r) => r.organization ?? "" },
  { header: "Chức danh", value: (r) => r.jobTitle ?? "" },
  { header: "Địa chỉ", value: (r) => r.address ?? "" },
  { header: "Nhóm đối tượng", value: (r) => APPLICANT_TYPE_SHORT[r.applicantType] },
  { header: "Mã lớp", value: (r) => r.classCode ?? "" },
  { header: "Tên lớp", value: (r) => r.className ?? "" },
  { header: "Học phí", value: (r) => r.feeAmount },
  { header: "Thanh toán", value: (r) => (r.paymentStatus ? PAYMENT_STATUS_LABEL[r.paymentStatus] : "") },
  { header: "Trạng thái", value: (r) => APPLICATION_STATUS_LABEL[r.status] },
  { header: "Ngày nộp", value: (r) => formatDateVn(r.createdAt) },
];

function useApplications(enabled: boolean) {
  return useQuery({
    queryKey: ["training-applications"],
    enabled,
    queryFn: async () => {
      const res = await getRepositories().trainingRegistration.listApplications();
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });
}

function Page() {
  const { user } = useAuth();
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;
  const queryClient = useQueryClient();

  const { evaluator, isResolving } = usePermissionState();
  const canManage = evaluator.hasPermission(PERMISSIONS.ENROLLMENT_MANAGE);

  const query = useApplications(canManage);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [classCode, setClassCode] = useState("ALL");
  const [detail, setDetail] = useState<ApplicationRecord | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const confirmPaymentMutation = useMutation({
    mutationFn: async (applicationId: string) => {
      setConfirmingId(applicationId);
      const res = await getRepositories().trainingRegistration.confirmPayment(applicationId);
      if (!res.ok) throw new Error(res.error.code);
      return res;
    },
    onSuccess: () => {
      toast.success("Đã xác nhận thanh toán thành công! Hồ sơ chuyển sang Đã thanh toán.");
      queryClient.invalidateQueries({ queryKey: ["training-applications"] });
      setDetail(null);
    },
    onError: () => {
      toast.error("Không thể xác nhận thanh toán. Vui lòng thử lại.");
    },
    onSettled: () => {
      setConfirmingId(null);
    },
  });

  const confirmAllMutation = useMutation({
    mutationFn: async (apps: ApplicationRecord[]) => {
      const repo = getRepositories().trainingRegistration;
      for (const a of apps) {
        if (a.status === "PENDING_PAYMENT" || a.status === "SUBMITTED") {
          await repo.confirmPayment(a.id);
        }
      }
    },
    onSuccess: () => {
      toast.success("Đã xác nhận thanh toán tự động cho tất cả hồ sơ chờ đối soát!");
      queryClient.invalidateQueries({ queryKey: ["training-applications"] });
    },
    onError: () => {
      toast.error("Đã xảy ra lỗi khi duyệt thanh toán hàng loạt.");
    },
  });

  const all = useMemo(() => query.data ?? [], [query.data]);

  const classOptions = useMemo(() => {
    const map = new Map<string, string>();
    all.forEach((a) => {
      if (a.classCode) map.set(a.classCode, a.className ?? a.classCode);
    });
    return [
      { value: "ALL", label: "Tất cả lớp" },
      ...Array.from(map, ([value, label]) => ({ value, label })),
    ];
  }, [all]);

  const rows: Row[] = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((a) => {
      if (status !== "ALL" && a.status !== status) return false;
      if (classCode !== "ALL" && a.classCode !== classCode) return false;
      if (!q) return true;
      return [a.code, a.fullName, a.phone, a.email, a.citizenId, a.organization, a.className]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    }) as Row[];
  }, [all, search, status, classCode]);

  if (isResolving) {
    return <p className="text-sm text-muted-foreground">Đang kiểm tra quyền truy cập…</p>;
  }
  if (!canManage) return <PermissionDenied />;

  const cols: Column<Row>[] = [
    {
      key: "code",
      header: "Mã hồ sơ",
      cell: (r) => (
        <div className="min-w-0">
          <div className="font-mono text-xs font-semibold">{r.code}</div>
          <div className="text-xs text-muted-foreground">{formatDateVn(r.createdAt)}</div>
        </div>
      ),
    },
    {
      key: "applicant",
      header: "Học viên",
      cell: (r) => (
        <div className="min-w-0">
          <div className="font-medium">{r.fullName}</div>
          <div className="text-xs text-muted-foreground truncate">
            {[r.phone, r.email].filter(Boolean).join(" • ") || "—"}
          </div>
        </div>
      ),
    },
    {
      key: "class",
      header: "Lớp đăng ký",
      cell: (r) => (
        <div className="min-w-0 text-xs">
          <div className="font-medium">{r.className ?? "—"}</div>
          <div className="font-mono text-muted-foreground">{r.classCode ?? "—"}</div>
        </div>
      ),
    },
    {
      key: "fee",
      header: "Học phí",
      cell: (r) => (
        <div className="text-xs tabular-nums">
          <div className="font-medium">{formatCurrencyVnd(r.feeAmount)}</div>
          <div className="text-muted-foreground">
            {r.paymentStatus ? PAYMENT_STATUS_LABEL[r.paymentStatus] : "Chưa có giao dịch"}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) => (
        <Badge className={APPLICATION_STATUS_COLOR[r.status]}>
          {APPLICATION_STATUS_LABEL[r.status]}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      cell: (r) => {
        const isPending = r.status === "PENDING_PAYMENT" || (r.feeAmount > 0 && r.paymentStatus !== "PAID");
        const isPaid = r.status === "PAID" || r.paymentStatus === "PAID";
        const isEnrolled = r.status === "APPROVED";

        return (
          <div className="flex items-center justify-end gap-1.5">
            {isPending && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1 border-emerald-600/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 hover:text-emerald-800 dark:text-emerald-300 px-2 text-xs font-semibold"
                title="Xác nhận học viên đã chuyển khoản thành công"
                disabled={confirmingId === r.id || confirmPaymentMutation.isPending}
                onClick={() => confirmPaymentMutation.mutate(r.id)}
              >
                <CheckCircle2 className="size-3.5" />
                {confirmingId === r.id ? "Đang duyệt..." : "Duyệt đóng học phí"}
              </Button>
            )}

            {isPaid && !isEnrolled && (
              <LinkStudentDialog
                application={r}
                tenantId={tenantId}
                trigger={
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1 border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 px-2.5 text-xs font-semibold"
                    title="Duyệt hồ sơ và đưa học viên vào danh sách học viên chính thức"
                  >
                    <UserPlus className="size-3.5" />
                    Đưa vào DS học viên
                  </Button>
                }
              />
            )}

            {isEnrolled && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-3" /> Đã vào DS lớp
              </span>
            )}

            <Button variant="ghost" size="icon" title="Xem chi tiết" onClick={() => setDetail(r)}>
              <Eye className="size-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  const stat = (s: ApplicationStatus) => all.filter((a) => a.status === s).length;
  const pendingCount = stat("PENDING_PAYMENT");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Học viên đăng ký online"
        crumbs={[{ label: "Đào tạo" }, { label: "Học viên đăng ký online" }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {pendingCount > 0 && (
              <Button
                size="sm"
                className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs text-xs font-semibold"
                disabled={confirmAllMutation.isPending}
                onClick={() =>
                  confirmAllMutation.mutate(all.filter((a) => a.status === "PENDING_PAYMENT"))
                }
              >
                <Sparkles className="size-3.5" />
                {confirmAllMutation.isPending
                  ? "Đang duyệt tất cả..."
                  : `Duyệt thanh toán tất cả (${pendingCount})`}
              </Button>
            )}
            <Button variant="outline" size="sm" asChild>
              <Link to="/dao-tao/hoc-vien">
                <Users className="size-4" /> Danh sách học viên
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/dao-tao/lop">
                <ExternalLink className="size-4" /> Lớp học
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportToCSV(rows, EXPORT_COLUMNS, "hoc-vien-dang-ky-online")}
            >
              <Download className="size-4" /> CSV
            </Button>
            <Button
              size="sm"
              onClick={() =>
                exportToXLSX(rows, EXPORT_COLUMNS, "hoc-vien-dang-ky-online", "DangKyOnline")
              }
            >
              <Download className="size-4" /> Excel
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        {(
          [
            ["Tổng hồ sơ", all.length],
            ["Chờ thanh toán", stat("PENDING_PAYMENT")],
            ["Đã thanh toán", stat("PAID")],
            ["Đã ghi danh", stat("APPROVED")],
          ] as const
        ).map(([label, value]) => (
          <Card key={label}>
            <CardContent className="p-4">
              <div className="text-xs text-muted-foreground">{label}</div>
              <div className="text-2xl font-semibold tabular-nums">{value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Tìm theo mã hồ sơ, họ tên, SĐT, email, đơn vị…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="sm:w-[220px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTER.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={classCode} onValueChange={setClassCode}>
          <SelectTrigger className="sm:w-[240px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {classOptions.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {query.isLoading ? (
        <p className="text-sm text-muted-foreground">Đang tải hồ sơ đăng ký…</p>
      ) : (
        <DataTable<Row>
          columns={cols}
          rows={rows}
          empty="Chưa có hồ sơ đăng ký online nào"
          cardTitleKey="applicant"
        />
      )}

      <Dialog open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="max-w-2xl">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle>Hồ sơ {detail.code}</DialogTitle>
                <DialogDescription>
                  Nộp ngày {formatDateVn(detail.createdAt)} ·{" "}
                  {APPLICATION_STATUS_LABEL[detail.status]}
                </DialogDescription>
              </DialogHeader>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                {(
                  [
                    ["Họ và tên", detail.fullName],
                    ["Ngày sinh", detail.dateOfBirth ?? "—"],
                    ["Giới tính", detail.gender ?? "—"],
                    ["CCCD/CMND", detail.citizenId ?? "—"],
                    ["Điện thoại", detail.phone ?? "—"],
                    ["Email", detail.email ?? "—"],
                    ["Đơn vị công tác", detail.organization ?? "—"],
                    ["Chức danh", detail.jobTitle ?? "—"],
                    ["Địa chỉ", detail.address ?? "—"],
                    ["Nhóm đối tượng", APPLICANT_TYPE_SHORT[detail.applicantType]],
                    ["Lớp đăng ký", `${detail.classCode ?? "—"} · ${detail.className ?? "—"}`],
                    ["Học phí", formatCurrencyVnd(detail.feeAmount)],
                    [
                      "Thanh toán",
                      detail.paymentStatus
                        ? `${PAYMENT_STATUS_LABEL[detail.paymentStatus]}${detail.paidAt ? ` · ${formatDateVn(detail.paidAt)}` : ""}`
                        : "Chưa có giao dịch",
                    ],
                    ["Ghi chú", detail.note ?? "—"],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="break-words font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex items-center justify-end gap-2 border-t pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs h-9 px-4"
                  onClick={() => setDetail(null)}
                >
                  Đóng
                </Button>

                {detail.status === "PENDING_PAYMENT" && (
                  <Button
                    className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold h-9 px-4 shadow-xs"
                    size="sm"
                    disabled={confirmPaymentMutation.isPending}
                    onClick={() => confirmPaymentMutation.mutate(detail.id)}
                  >
                    <CheckCircle2 className="size-3.5" />
                    Xác nhận học viên đã đóng học phí
                  </Button>
                )}

                {detail.status === "APPROVED" ? (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3.5" /> Đã ghi danh vào danh sách lớp
                  </span>
                ) : (
                  <LinkStudentDialog
                    application={detail}
                    tenantId={tenantId}
                    trigger={
                      <Button
                        size="sm"
                        className="gap-1.5 bg-blue-600 text-white hover:bg-blue-700 text-xs font-semibold h-9 px-4 shadow-xs"
                      >
                        <UserPlus className="size-3.5" />
                        Duyệt &amp; Đưa vào danh sách lớp
                      </Button>
                    }
                  />
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
