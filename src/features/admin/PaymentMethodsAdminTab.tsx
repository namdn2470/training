import { useMemo, useState } from "react";
import {
  CreditCard,
  QrCode,
  Landmark,
  Smartphone,
  Banknote,
  Plus,
  Pencil,
  Trash2,
  Eye,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Copy,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  usePaymentMethods,
  useTogglePaymentMethod,
  useUpsertPaymentMethod,
  useDeletePaymentMethod,
  useRestoreDefaultPaymentMethods,
  type PaymentMethodRecord,
  type UpsertPaymentMethodValues,
  type PaymentMethodKind,
} from "./use-payment-methods";
import { DEFAULT_PAYMENT_METHODS } from "@/data/adapters/mock/mock-payment-method.repository";
import { formatCurrencyVnd } from "@/features/registration/format";

const KIND_META: Record<
  PaymentMethodKind,
  { label: string; icon: typeof Landmark; badgeClass: string }
> = {
  BANK_QR: {
    label: "Ngân hàng (VietQR / Napas)",
    icon: Landmark,
    badgeClass: "bg-blue-500/10 text-blue-600 border-blue-200 dark:text-blue-400",
  },
  EWALLET: {
    label: "Ví điện tử",
    icon: Smartphone,
    badgeClass: "bg-purple-500/10 text-purple-600 border-purple-200 dark:text-purple-400",
  },
  CARD: {
    label: "Thẻ quốc tế / ATM",
    icon: CreditCard,
    badgeClass: "bg-amber-500/10 text-amber-600 border-amber-200 dark:text-amber-400",
  },
  CASH: {
    label: "Tiền mặt tại quầy",
    icon: Banknote,
    badgeClass: "bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:text-emerald-400",
  },
};

export interface VietnamBank {
  code: string; // BIN code hoặc mã định danh
  shortName: string;
  fullName: string;
  category: "POPULAR" | "COMMERCIAL" | "WALLET_GATEWAY";
}

export const VIETNAM_BANKS: VietnamBank[] = [
  // --- Ngân hàng phổ biến hàng đầu (Top Napas 247 / VietQR) ---
  { code: "970416", shortName: "ACB", fullName: "ACB - Ngân hàng TMCP Á Châu", category: "POPULAR" },
  { code: "970436", shortName: "Vietcombank", fullName: "Vietcombank - Ngân hàng Ngoại Thương (VCB)", category: "POPULAR" },
  { code: "970415", shortName: "VietinBank", fullName: "VietinBank - Ngân hàng Công Thương (CTG)", category: "POPULAR" },
  { code: "970418", shortName: "BIDV", fullName: "BIDV - Ngân hàng Đầu tư và Phát triển", category: "POPULAR" },
  { code: "970405", shortName: "Agribank", fullName: "Agribank - Ngân hàng Nông nghiệp & PTNT", category: "POPULAR" },
  { code: "970422", shortName: "MBBank", fullName: "MBBank - Ngân hàng Quân Đội (MB)", category: "POPULAR" },
  { code: "970407", shortName: "Techcombank", fullName: "Techcombank - Ngân hàng Kỹ Thương (TCB)", category: "POPULAR" },
  { code: "970432", shortName: "VPBank", fullName: "VPBank - Ngân hàng Việt Nam Thịnh Vượng", category: "POPULAR" },
  { code: "970423", shortName: "TPBank", fullName: "TPBank - Ngân hàng Tiên Phong", category: "POPULAR" },
  { code: "970403", shortName: "Sacombank", fullName: "Sacombank - Ngân hàng Sài Gòn Thương Tín", category: "POPULAR" },
  { code: "970437", shortName: "HDBank", fullName: "HDBank - Ngân hàng Phát triển TP.HCM", category: "POPULAR" },
  { code: "970443", shortName: "SHB", fullName: "SHB - Ngân hàng Sài Gòn - Hà Nội", category: "POPULAR" },
  { code: "970441", shortName: "VIB", fullName: "VIB - Ngân hàng Quốc tế Việt Nam", category: "POPULAR" },

  // --- Các Ngân hàng thương mại khác ---
  { code: "970431", shortName: "Eximbank", fullName: "Eximbank - Ngân hàng Xuất Nhập Khẩu", category: "COMMERCIAL" },
  { code: "970426", shortName: "MSB", fullName: "MSB - Ngân hàng Hàng Hải", category: "COMMERCIAL" },
  { code: "970448", shortName: "OCB", fullName: "OCB - Ngân hàng Phương Đông", category: "COMMERCIAL" },
  { code: "970449", shortName: "LPBank", fullName: "LPBank - Ngân hàng Lộc Phát Việt Nam", category: "COMMERCIAL" },
  { code: "970468", shortName: "SeABank", fullName: "SeABank - Ngân hàng Đông Nam Á", category: "COMMERCIAL" },
  { code: "970438", shortName: "BaoVietBank", fullName: "BaoVietBank - Ngân hàng Bảo Việt", category: "COMMERCIAL" },
  { code: "970412", shortName: "PVcomBank", fullName: "PVcomBank - Ngân hàng Đại Chúng", category: "COMMERCIAL" },
  { code: "970409", shortName: "BacABank", fullName: "BacABank - Ngân hàng Bắc Á", category: "COMMERCIAL" },
  { code: "970419", shortName: "NCB", fullName: "NCB - Ngân hàng Quốc Dân", category: "COMMERCIAL" },
  { code: "970428", shortName: "NamABank", fullName: "NamABank - Ngân hàng Nam Á", category: "COMMERCIAL" },
  { code: "970452", shortName: "Kienlongbank", fullName: "Kienlongbank - Ngân hàng Kiên Long", category: "COMMERCIAL" },
  { code: "970433", shortName: "VietBank", fullName: "VietBank - Ngân hàng Việt Nam Thương Tín", category: "COMMERCIAL" },
  { code: "970400", shortName: "SaigonBank", fullName: "SaigonBank - Ngân hàng Sài Gòn Công Thương", category: "COMMERCIAL" },
  { code: "970424", shortName: "ShinhanBank", fullName: "Shinhan Bank - Ngân hàng Shinhan Việt Nam", category: "COMMERCIAL" },
  { code: "970457", shortName: "WooriBank", fullName: "Woori Bank - Ngân hàng Woori Việt Nam", category: "COMMERCIAL" },
  { code: "970439", shortName: "PublicBank", fullName: "Public Bank Việt Nam", category: "COMMERCIAL" },
  { code: "970429", shortName: "SCB", fullName: "SCB - Ngân hàng Sài Gòn", category: "COMMERCIAL" },
  { code: "970406", shortName: "DongABank", fullName: "DongABank - Ngân hàng Đông Á", category: "COMMERCIAL" },
  { code: "970408", shortName: "GPBank", fullName: "GPBank - Ngân hàng Dầu Khí Toàn Cầu", category: "COMMERCIAL" },
  { code: "970414", shortName: "OceanBank", fullName: "OceanBank - Ngân hàng Đại Dương", category: "COMMERCIAL" },
  { code: "970444", shortName: "CBBank", fullName: "CBBank - Ngân hàng Xây dựng", category: "COMMERCIAL" },

  // --- Cổng thanh toán & Ví điện tử ---
  { code: "VNPAYQR", shortName: "VNPAY", fullName: "Cổng thanh toán điện tử VNPAY QR", category: "WALLET_GATEWAY" },
  { code: "MOMO", shortName: "MoMo", fullName: "Ví điện tử MoMo (M-Service)", category: "WALLET_GATEWAY" },
  { code: "ZALOPAY", shortName: "ZaloPay", fullName: "Ví điện tử ZaloPay (VNG)", category: "WALLET_GATEWAY" },
  { code: "VIETTELPAY", shortName: "Viettel Money", fullName: "Ví điện tử Viettel Money (ViettelPay)", category: "WALLET_GATEWAY" },
];

const PRESET_TEMPLATES: Array<{
  presetName: string;
  data: Partial<UpsertPaymentMethodValues>;
}> = [
  {
    presetName: "VietQR - Ngân hàng ACB (Napas 247)",
    data: {
      code: "VIETQR",
      name: "Chuyển khoản ngân hàng (VietQR / Napas 247)",
      kind: "BANK_QR",
      bank_code: "970416",
      bank_name: "ACB (Ngân hàng TMCP Á Châu)",
      account_no: "44500077",
      account_name: "NGUYEN VAN NAM",
      phone: null,
      sort_order: 10,
      instructions:
        "Quét mã VietQR bằng app ACB ONE hoặc ứng dụng ngân hàng bất kỳ để tự động điền số tiền và nội dung chuyển khoản.",
    },
  },
  {
    presetName: "Cổng thanh toán VNPAY QR (ACB)",
    data: {
      code: "VNPAY",
      name: "Cổng thanh toán VNPay QR",
      kind: "BANK_QR",
      bank_code: "VNPAYQR",
      bank_name: "Cổng thanh toán VNPAY (ACB)",
      account_no: "44500077",
      account_name: "NGUYEN VAN NAM",
      phone: "1900555577",
      sort_order: 20,
      instructions:
        "Quét mã VNPay-QR trên ứng dụng ngân hàng di động hoặc ví điện tử VNPAY.",
    },
  },
  {
    presetName: "Ví điện tử MoMo",
    data: {
      code: "MOMO",
      name: "Ví điện tử MoMo",
      kind: "EWALLET",
      bank_code: null,
      bank_name: "Ví MoMo",
      account_no: "44500077",
      account_name: "NGUYEN VAN NAM",
      phone: "0900000000",
      sort_order: 30,
      instructions:
        "Mở ứng dụng MoMo → Chuyển tiền tới tài khoản ACB / ví MoMo hoặc quét mã QR.",
    },
  },
  {
    presetName: "Ví điện tử ZaloPay",
    data: {
      code: "ZALOPAY",
      name: "Ví điện tử ZaloPay",
      kind: "EWALLET",
      bank_code: null,
      bank_name: "Ví ZaloPay",
      account_no: "44500077",
      account_name: "NGUYEN VAN NAM",
      phone: "0900000000",
      sort_order: 40,
      instructions: "Mở app Zalo / ZaloPay → Chuyển tiền tới ví hoặc quét mã thanh toán ZaloPay.",
    },
  },
  {
    presetName: "Viettel Money (ViettelPay)",
    data: {
      code: "VIETTELMONEY",
      name: "Viettel Money (ViettelPay)",
      kind: "EWALLET",
      bank_code: null,
      bank_name: "Viettel Money",
      account_no: "44500077",
      account_name: "NGUYEN VAN NAM",
      phone: "0900000000",
      sort_order: 50,
      instructions:
        "Thanh toán qua ứng dụng Viettel Money bằng chuyển tiền đến số tài khoản hoặc quét mã QR.",
    },
  },
  {
    presetName: "Thẻ quốc tế & Thẻ ATM nội địa (Visa/Mastercard/Napas)",
    data: {
      code: "CARD",
      name: "Thẻ quốc tế & Thẻ nội địa (Visa, Mastercard, JCB, Napas)",
      kind: "CARD",
      bank_code: null,
      bank_name: "Cổng liên minh thẻ ngân hàng",
      account_no: null,
      account_name: "NGUYEN VAN NAM",
      phone: null,
      sort_order: 60,
      instructions:
        "Thanh toán trực tuyến bảo mật 3D-Secure qua thẻ tín dụng/ghi nợ quốc tế hoặc thẻ ATM nội địa.",
    },
  },
  {
    presetName: "Tiền mặt tại Phòng Đào tạo / Quầy thu",
    data: {
      code: "CASH",
      name: "Tiền mặt tại Phòng Đào tạo / Quầy thu",
      kind: "CASH",
      bank_code: null,
      bank_name: null,
      account_no: null,
      account_name: null,
      phone: null,
      sort_order: 70,
      instructions:
        "Nộp tiền mặt trực tiếp tại Phòng Đào tạo trong giờ hành chính (Thứ 2 – Thứ 6) để nhận phiếu thu.",
    },
  },
];

export function PaymentMethodsAdminTab() {
  const { data: queryData = [], isLoading } = usePaymentMethods();
  const toggleMutation = useTogglePaymentMethod();
  const upsertMutation = useUpsertPaymentMethod();
  const deleteMutation = useDeletePaymentMethod();
  const restoreMutation = useRestoreDefaultPaymentMethods();

  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<string>("ALL");
  const [editingMethod, setEditingMethod] = useState<PaymentMethodRecord | null | "NEW">(null);
  const [deletingMethod, setDeletingMethod] = useState<PaymentMethodRecord | null>(null);
  const [previewMethod, setPreviewMethod] = useState<PaymentMethodRecord | null>(null);

  // Fallback to DEFAULT_PAYMENT_METHODS if database returned empty
  const methods = useMemo(() => {
    if (queryData && queryData.length > 0) return queryData;
    return DEFAULT_PAYMENT_METHODS;
  }, [queryData]);

  const filteredMethods = useMemo(() => {
    return methods.filter((m) => {
      const matchSearch =
        search.trim() === "" ||
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.code.toLowerCase().includes(search.toLowerCase()) ||
        (m.bank_name && m.bank_name.toLowerCase().includes(search.toLowerCase())) ||
        (m.account_no && m.account_no.toLowerCase().includes(search.toLowerCase()));

      const matchKind = kindFilter === "ALL" || m.kind === kindFilter;
      return matchSearch && matchKind;
    });
  }, [methods, search, kindFilter]);

  const stats = useMemo(() => {
    const total = methods.length;
    const active = methods.filter((m) => m.enabled).length;
    const disabled = total - active;
    const bankQrCount = methods.filter((m) => m.kind === "BANK_QR").length;
    const walletCount = methods.filter((m) => m.kind === "EWALLET").length;
    const otherCount = total - bankQrCount - walletCount;
    return { total, active, disabled, bankQrCount, walletCount, otherCount };
  }, [methods]);

  return (
    <div className="space-y-6">
      {/* Top Metrics Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="border-l-4 border-l-primary shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Tổng phương thức</span>
              <CreditCard className="size-4 text-primary" />
            </div>
            <div className="mt-2 text-2xl font-bold">{stats.total}</div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {stats.bankQrCount} Ngân hàng · {stats.walletCount} Ví · {stats.otherCount} Khác
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Đang kích hoạt</span>
              <CheckCircle2 className="size-4 text-emerald-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {stats.active}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">Sẵn sàng nhận thanh toán học phí</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Đang tạm tắt</span>
              <AlertCircle className="size-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
              {stats.disabled}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">Ẩn khỏi form đăng ký học viên</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Chuẩn mã thanh toán</span>
              <QrCode className="size-4 text-purple-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-purple-600 dark:text-purple-400">
              VietQR
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">Tự động sinh QR theo hồ sơ</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <CreditCard className="size-5 text-primary" />
                Cấu hình phương thức thanh toán
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Quản lý các cổng thanh toán, tài khoản nhận học phí và hướng dẫn hiển thị cho học viên khi nộp hồ sơ hoặc tra cứu.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs h-9"
                onClick={() => restoreMutation.mutate()}
                disabled={restoreMutation.isPending}
                title="Khôi phục các phương thức mẫu (ACB 44500077, MoMo, ZaloPay, Viettel Money, VNPay, Thẻ, Tiền mặt)"
              >
                <RefreshCw className={`size-3.5 ${restoreMutation.isPending ? "animate-spin" : ""}`} />
                Khôi phục mẫu chuẩn
              </Button>
              <Button
                size="sm"
                className="gap-1.5 text-xs h-9"
                onClick={() => setEditingMethod("NEW")}
              >
                <Plus className="size-3.5" />
                Thêm phương thức mới
              </Button>
            </div>
          </div>

          {/* Filter and Search Bar */}
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm theo mã, tên phương thức, ngân hàng, số tài khoản..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 text-xs h-9"
              />
            </div>
            <Select value={kindFilter} onValueChange={setKindFilter}>
              <SelectTrigger className="w-full sm:w-56 text-xs h-9">
                <SelectValue placeholder="Lọc theo phân loại" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả phân loại</SelectItem>
                <SelectItem value="BANK_QR">Ngân hàng (VietQR / Napas)</SelectItem>
                <SelectItem value="EWALLET">Ví điện tử</SelectItem>
                <SelectItem value="CARD">Thẻ quốc tế / ATM</SelectItem>
                <SelectItem value="CASH">Tiền mặt</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto border-t">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="w-12 text-center text-xs font-semibold">STT</TableHead>
                  <TableHead className="min-w-[200px] text-xs font-semibold">Mã & Tên phương thức</TableHead>
                  <TableHead className="min-w-[140px] text-xs font-semibold">Phân loại</TableHead>
                  <TableHead className="min-w-[220px] text-xs font-semibold">Tài khoản / Thụ hưởng</TableHead>
                  <TableHead className="w-24 text-center text-xs font-semibold">Thứ tự</TableHead>
                  <TableHead className="w-28 text-center text-xs font-semibold">Bật / Tắt</TableHead>
                  <TableHead className="w-32 text-right text-xs font-semibold pr-4">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && methods.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-sm text-muted-foreground">
                      <RefreshCw className="mx-auto size-5 animate-spin mb-2 text-primary" />
                      Đang tải danh sách phương thức thanh toán...
                    </TableCell>
                  </TableRow>
                ) : filteredMethods.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-sm text-muted-foreground">
                      Không tìm thấy phương thức thanh toán nào phù hợp.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMethods.map((m, idx) => {
                    const kindMeta = KIND_META[m.kind] ?? KIND_META.BANK_QR;
                    const KindIcon = kindMeta.icon;
                    return (
                      <TableRow key={m.id || m.code} className="hover:bg-muted/30 transition-colors">
                        <TableCell className="text-center text-xs text-muted-foreground font-mono">
                          {idx + 1}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-start gap-2.5">
                            <div
                              className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md border ${kindMeta.badgeClass}`}
                            >
                              <KindIcon className="size-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium text-xs sm:text-sm text-foreground flex items-center gap-1.5">
                                {m.name}
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="font-mono text-[11px] font-semibold text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                  {m.code}
                                </span>
                                {m.instructions && (
                                  <span className="text-[11px] text-muted-foreground truncate max-w-[240px]">
                                    {m.instructions}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-[11px] font-normal ${kindMeta.badgeClass}`}>
                            {kindMeta.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-xs space-y-0.5">
                            {m.account_no ? (
                              <div className="font-mono font-medium text-foreground">
                                STK/SĐT: <span className="text-primary font-bold">{m.account_no}</span>
                              </div>
                            ) : null}
                            {m.account_name ? (
                              <div className="text-muted-foreground text-[11px] uppercase truncate max-w-[220px]">
                                CTK: {m.account_name}
                              </div>
                            ) : null}
                            {m.bank_name ? (
                              <div className="text-muted-foreground text-[11px] truncate max-w-[220px]">
                                Ngân hàng: {m.bank_name} {m.bank_code ? `(${m.bank_code})` : ""}
                              </div>
                            ) : null}
                            {!m.account_no && !m.account_name && !m.bank_name ? (
                              <span className="text-muted-foreground text-[11px]">Theo hướng dẫn tại quầy</span>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs">
                          {m.sort_order}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Switch
                              checked={m.enabled}
                              onCheckedChange={(checked) =>
                                toggleMutation.mutate({
                                  id: m.id,
                                  enabled: checked,
                                  name: m.name,
                                })
                              }
                              disabled={toggleMutation.isPending}
                              aria-label={`Bật tắt ${m.name}`}
                            />
                            <span
                              className={`text-[11px] font-medium ${
                                m.enabled
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {m.enabled ? "Bật" : "Tắt"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-4">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="size-7 p-0 text-muted-foreground hover:text-foreground"
                              onClick={() => setPreviewMethod(m)}
                              title="Xem trước giao diện thanh toán"
                            >
                              <Eye className="size-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="size-7 p-0 text-muted-foreground hover:text-foreground"
                              onClick={() => setEditingMethod(m)}
                              title="Chỉnh sửa cấu hình"
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="size-7 p-0 text-destructive hover:bg-destructive/10"
                              onClick={() => setDeletingMethod(m)}
                              title="Xóa phương thức"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit / Create Form Dialog */}
      {editingMethod !== null && (
        <PaymentMethodFormDialog
          open={true}
          method={editingMethod === "NEW" ? null : editingMethod}
          onOpenChange={(open) => !open && setEditingMethod(null)}
          onSubmit={async (values) => {
            await upsertMutation.mutateAsync(values);
            setEditingMethod(null);
          }}
          isSubmitting={upsertMutation.isPending}
        />
      )}

      {/* Delete Confirmation Alert Dialog */}
      {deletingMethod !== null && (
        <AlertDialog open={true} onOpenChange={(open) => !open && setDeletingMethod(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xác nhận xóa phương thức thanh toán?</AlertDialogTitle>
              <AlertDialogDescription>
                Bạn có chắc chắn muốn xóa phương thức <strong>"{deletingMethod.name}"</strong> (mã:{" "}
                <code>{deletingMethod.code}</code>)? Hành động này không thể hoàn tác.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy bỏ</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={async () => {
                  await deleteMutation.mutateAsync({
                    id: deletingMethod.id,
                    name: deletingMethod.name,
                  });
                  setDeletingMethod(null);
                }}
              >
                Xóa phương thức
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Preview Dialog */}
      {previewMethod !== null && (
        <PaymentMethodPreviewDialog
          open={true}
          method={previewMethod}
          onOpenChange={(open) => !open && setPreviewMethod(null)}
        />
      )}
    </div>
  );
}

function PaymentMethodFormDialog({
  open,
  method,
  onOpenChange,
  onSubmit,
  isSubmitting,
}: {
  open: boolean;
  method: PaymentMethodRecord | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: UpsertPaymentMethodValues) => Promise<void>;
  isSubmitting: boolean;
}) {
  const isNew = !method;

  const isOldDummy =
    method?.account_no === "00987654321" ||
    method?.account_no === "0000000000" ||
    method?.account_name === "BENH VIEN DKTW CAN THO" ||
    method?.bank_name === "Vietcombank" ||
    method?.bank_name === "Vietcombank (Ngoại thương Việt Nam)";

  const [formData, setFormData] = useState<UpsertPaymentMethodValues>({
    id: method?.id,
    code: method?.code ?? "",
    name: method?.name ?? "",
    kind: method?.kind ?? "BANK_QR",
    enabled: method?.enabled ?? true,
    sort_order: method?.sort_order ?? 10,
    bank_code: isOldDummy ? "970416" : method?.bank_code ?? "",
    bank_name: isOldDummy ? "ACB (Ngân hàng TMCP Á Châu)" : method?.bank_name ?? "",
    account_no: isOldDummy ? "44500077" : method?.account_no ?? "",
    account_name: isOldDummy ? "NGUYEN VAN NAM" : method?.account_name ?? "",
    phone: method?.phone ?? "",
    instructions: method?.instructions ?? "",
  });

  const [isManualBankEdit, setIsManualBankEdit] = useState(false);

  const handleSelectBank = (bankCode: string) => {
    if (bankCode === "CUSTOM") {
      setIsManualBankEdit(true);
      return;
    }
    const found = VIETNAM_BANKS.find((b) => b.code === bankCode);
    if (found) {
      setFormData((prev) => {
        const next = {
          ...prev,
          bank_code: found.code,
          bank_name: found.fullName,
        };
        // If instructions are default or blank, customize with bank name
        if (
          !prev.instructions ||
          prev.instructions.includes("Quét mã VietQR bằng app") ||
          prev.instructions.includes("ứng dụng ngân hàng")
        ) {
          next.instructions = `Quét mã VietQR bằng app ${found.shortName} hoặc ứng dụng ngân hàng bất kỳ để tự động điền số tiền và nội dung chuyển khoản.`;
        }
        return next;
      });
      toast.success(`Đã chọn: ${found.fullName} (Mã BIN: ${found.code})`);
    }
  };

  const handleApplyPreset = (presetIndex: number) => {
    const preset = PRESET_TEMPLATES[presetIndex];
    if (!preset) return;
    setFormData((prev) => ({
      ...prev,
      ...preset.data,
      code: preset.data.code ?? prev.code,
      name: preset.data.name ?? prev.name,
      kind: preset.data.kind ?? prev.kind,
      bank_code: preset.data.bank_code ?? prev.bank_code,
      bank_name: preset.data.bank_name ?? prev.bank_name,
      account_no: preset.data.account_no ?? prev.account_no,
      account_name: preset.data.account_name ?? prev.account_name,
      phone: preset.data.phone ?? prev.phone,
      instructions: preset.data.instructions ?? prev.instructions,
      sort_order: preset.data.sort_order ?? prev.sort_order,
    }));
    toast.success(`Đã áp dụng mẫu cấu hình "${preset.presetName}"`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code.trim()) {
      toast.error("Vui lòng nhập mã phương thức (vd: VIETQR, MOMO, VNPAY...)");
      return;
    }
    if (!formData.name.trim()) {
      toast.error("Vui lòng nhập tên hiển thị của phương thức");
      return;
    }
    void onSubmit({
      ...formData,
      code: formData.code.trim().toUpperCase(),
      name: formData.name.trim(),
      bank_code: formData.bank_code?.trim() || null,
      bank_name: formData.bank_name?.trim() || null,
      account_no: formData.account_no?.trim() || null,
      account_name: formData.account_name?.trim() || null,
      phone: formData.phone?.trim() || null,
      instructions: formData.instructions?.trim() || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="size-5 text-primary" />
              {isNew ? "Thêm phương thức thanh toán mới" : `Chỉnh sửa: ${method.name}`}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Cấu hình các thông số tiếp nhận thanh toán, tài khoản thụ hưởng và nội dung hướng dẫn cho học viên.
            </DialogDescription>
          </DialogHeader>

          <div className="my-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
            <div className="flex items-center gap-2 mb-1.5">
              <Sparkles className="size-4 text-primary" />
              <span className="text-xs font-semibold text-primary">Điền nhanh từ mẫu có sẵn:</span>
            </div>
            <Select onValueChange={(val) => handleApplyPreset(Number(val))}>
              <SelectTrigger className="w-full bg-background text-xs h-8">
                <SelectValue placeholder="Chọn một mẫu cổng thanh toán thông dụng..." />
              </SelectTrigger>
              <SelectContent>
                {PRESET_TEMPLATES.map((p, idx) => (
                  <SelectItem key={idx} value={String(idx)} className="text-xs">
                    {p.presetName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-4 py-3 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">
                  Mã phương thức (Code) <span className="text-destructive">*</span>
                </Label>
                <Input
                  placeholder="VD: VIETQR, VNPAY, MOMO..."
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="font-mono uppercase text-xs h-9"
                  required
                />
                <span className="text-[10px] text-muted-foreground">Mã định danh duy nhất không dấu</span>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">
                  Phân loại phương thức <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={formData.kind}
                  onValueChange={(val: PaymentMethodKind) => setFormData({ ...formData, kind: val })}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BANK_QR">Ngân hàng (VietQR / Napas 247)</SelectItem>
                    <SelectItem value="EWALLET">Ví điện tử (MoMo, ZaloPay, Viettel Money)</SelectItem>
                    <SelectItem value="CARD">Cổng Thẻ quốc tế / ATM nội địa</SelectItem>
                    <SelectItem value="CASH">Tiền mặt tại quầy đào tạo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                Tên hiển thị phương thức <span className="text-destructive">*</span>
              </Label>
              <Input
                placeholder="VD: Chuyển khoản ngân hàng (VietQR), Ví điện tử MoMo..."
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="text-xs h-9"
                required
              />
            </div>

            {/* CHỌN NGÂN HÀNG THỤ HƯỞNG TỪ DROPDOWN CHUẨN */}
            <div className="space-y-2.5 rounded-xl border border-primary/20 bg-primary/5 p-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                  <Landmark className="size-4 text-primary" />
                  Chọn Ngân hàng thụ hưởng (VietQR / Napas 247) <span className="text-destructive">*</span>
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsManualBankEdit(!isManualBankEdit)}
                  className="h-6 text-[11px] text-primary hover:bg-primary/10 px-2 font-medium"
                >
                  {isManualBankEdit ? "Ẩn điền thủ công" : "✏️ Tùy chỉnh chi tiết"}
                </Button>
              </div>

              <Select
                value={
                  VIETNAM_BANKS.some((b) => b.code === formData.bank_code)
                    ? (formData.bank_code ?? "")
                    : "CUSTOM"
                }
                onValueChange={handleSelectBank}
              >
                <SelectTrigger className="w-full bg-background text-xs h-9 font-medium shadow-xs">
                  <SelectValue placeholder="-- Chọn ngân hàng thụ hưởng từ danh sách chuẩn --" />
                </SelectTrigger>
                <SelectContent className="max-h-[320px]">
                  <div className="px-2 py-1.5 text-[10px] font-bold text-primary uppercase tracking-wider bg-primary/10 rounded-sm mb-1">
                    ★ Ngân hàng phổ biến (Top Napas 247 / VietQR)
                  </div>
                  {VIETNAM_BANKS.filter((b) => b.category === "POPULAR").map((b) => (
                    <SelectItem key={b.code} value={b.code} className="text-xs py-2">
                      <div className="flex items-center justify-between gap-3 w-full">
                        <span className="font-semibold text-foreground">{b.fullName}</span>
                        <span className="font-mono text-[10px] text-primary font-bold bg-primary/10 px-1.5 py-0.5 rounded">
                          BIN: {b.code}
                        </span>
                      </div>
                    </SelectItem>
                  ))}

                  <div className="px-2 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider bg-muted/60 rounded-sm my-1 border-t">
                    Ngân hàng thương mại khác
                  </div>
                  {VIETNAM_BANKS.filter((b) => b.category === "COMMERCIAL").map((b) => (
                    <SelectItem key={b.code} value={b.code} className="text-xs py-1.5">
                      <div className="flex items-center justify-between gap-3 w-full">
                        <span>{b.fullName}</span>
                        <span className="font-mono text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                          BIN: {b.code}
                        </span>
                      </div>
                    </SelectItem>
                  ))}

                  <div className="px-2 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider bg-muted/60 rounded-sm my-1 border-t">
                    Cổng thanh toán & Ví điện tử
                  </div>
                  {VIETNAM_BANKS.filter((b) => b.category === "WALLET_GATEWAY").map((b) => (
                    <SelectItem key={b.code} value={b.code} className="text-xs py-1.5">
                      <div className="flex items-center justify-between gap-3 w-full">
                        <span>{b.fullName}</span>
                        <span className="font-mono text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                          Mã: {b.code}
                        </span>
                      </div>
                    </SelectItem>
                  ))}

                  <div className="border-t my-1"></div>
                  <SelectItem value="CUSTOM" className="text-xs font-semibold text-primary">
                    ✏️ Ngân hàng khác / Nhập thông tin tùy chỉnh...
                  </SelectItem>
                </SelectContent>
              </Select>

              {/* Dải thông tin xác nhận ngân hàng đã chọn & Thứ tự hiển thị */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 pt-1">
                <div className="sm:col-span-2 flex items-center gap-2 rounded-lg bg-background border px-3 py-1.5 text-xs shadow-xs">
                  <span className="text-muted-foreground text-[11px] shrink-0">Ngân hàng đã chọn:</span>
                  <span className="font-bold text-foreground truncate">
                    {formData.bank_name || "Chưa chọn ngân hàng"}
                  </span>
                  {formData.bank_code && (
                    <Badge variant="outline" className="font-mono text-[10px] bg-primary/10 text-primary border-primary/20 shrink-0 ml-auto">
                      BIN: {formData.bank_code}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Label className="text-xs font-medium shrink-0">Thứ tự:</Label>
                  <Input
                    type="number"
                    placeholder="10"
                    value={formData.sort_order}
                    onChange={(e) => setFormData({ ...formData, sort_order: Number(e.target.value) || 0 })}
                    className="font-mono text-xs h-8"
                  />
                </div>
              </div>

              {/* Tùy chọn chỉnh sửa thủ công nếu chọn CUSTOM hoặc bấm nút tùy chỉnh */}
              {(isManualBankEdit || !VIETNAM_BANKS.some((b) => b.code === formData.bank_code)) && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-2 border-t border-primary/15 mt-2">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-medium text-muted-foreground">Tên ngân hàng (Tùy chỉnh)</Label>
                    <Input
                      placeholder="VD: ACB (Ngân hàng TMCP Á Châu)"
                      value={formData.bank_name ?? ""}
                      onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                      className="text-xs h-8"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-medium text-muted-foreground">Mã BIN ngân hàng (6 chữ số)</Label>
                    <Input
                      placeholder="VD: 970416"
                      value={formData.bank_code ?? ""}
                      onChange={(e) => setFormData({ ...formData, bank_code: e.target.value })}
                      className="font-mono text-xs h-8"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Số tài khoản / Mã điểm thu</Label>
                <Input
                  placeholder="VD: 44500077 hoặc mã Merchant"
                  value={formData.account_no ?? ""}
                  onChange={(e) => setFormData({ ...formData, account_no: e.target.value })}
                  className="font-mono font-medium text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Tên chủ tài khoản / Đơn vị thụ hưởng</Label>
                <Input
                  placeholder="VD: NGUYEN VAN NAM"
                  value={formData.account_name ?? ""}
                  onChange={(e) => setFormData({ ...formData, account_name: e.target.value })}
                  className="uppercase text-xs h-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Số điện thoại ví / Hotline hỗ trợ</Label>
              <Input
                placeholder="VD: 0900000000 hoặc 1900555577"
                value={formData.phone ?? ""}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="font-mono text-xs h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Hướng dẫn thao tác thanh toán cho học viên</Label>
              <Textarea
                placeholder="Nhập nội dung các bước học viên cần làm khi chọn phương thức này..."
                value={formData.instructions ?? ""}
                onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                rows={3}
                className="text-xs"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/20">
              <div>
                <div className="font-medium text-xs">Kích hoạt phương thức này</div>
                <div className="text-[11px] text-muted-foreground">
                  Khi bật, học viên có thể chọn phương thức này trên trang đăng ký và tra cứu.
                </div>
              </div>
              <Switch
                checked={formData.enabled}
                onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <RefreshCw className="mr-1.5 size-3.5 animate-spin" />
                  Đang lưu...
                </>
              ) : isNew ? (
                "Thêm phương thức"
              ) : (
                "Lưu thay đổi"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PaymentMethodPreviewDialog({
  open,
  method,
  onOpenChange,
}: {
  open: boolean;
  method: PaymentMethodRecord;
  onOpenChange: (open: boolean) => void;
}) {
  const [testAmount, setTestAmount] = useState<number>(3000000);
  const [testRef, setTestRef] = useState<string>("HP-2026-TEST");

  const bankCode = method.bank_code || "970416";
  const accountNo = method.account_no || "44500077";
  const accountName = method.account_name || "NGUYEN VAN NAM";

  const vietQrUrl = useMemo(() => {
    const params = new URLSearchParams({
      amount: String(Math.max(Math.round(testAmount), 0)),
      addInfo: testRef,
      accountName: accountName,
    });
    return `https://img.vietqr.io/image/${bankCode}-${accountNo}-compact2.png?${params.toString()}`;
  }, [bankCode, accountNo, testAmount, testRef, accountName]);

  const copyToClipboard = (text: string, label: string) => {
    void navigator.clipboard?.writeText(text).then(() => {
      toast.success(`Đã sao chép ${label}`);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm font-semibold">
            <Eye className="size-4 text-primary" />
            Xem trước: {method.name}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Mô phỏng giao diện học viên sẽ nhìn thấy khi thanh toán học phí bằng phương thức này.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-2.5">
            <div>
              <Label className="text-[11px] text-muted-foreground">Số tiền thử nghiệm</Label>
              <Input
                type="number"
                value={testAmount}
                onChange={(e) => setTestAmount(Number(e.target.value) || 0)}
                className="h-7 text-xs font-mono"
              />
            </div>
            <div>
              <Label className="text-[11px] text-muted-foreground">Mã tham chiếu</Label>
              <Input
                value={testRef}
                onChange={(e) => setTestRef(e.target.value)}
                className="h-7 text-xs font-mono"
              />
            </div>
          </div>

          <div className="rounded-lg border p-4 space-y-3 bg-card shadow-sm">
            <div className="flex items-center justify-between border-b pb-2">
              <span className="font-semibold text-sm">Thanh toán học phí</span>
              <span className="font-bold text-primary text-sm">{formatCurrencyVnd(testAmount)}</span>
            </div>

            {method.kind === "BANK_QR" ? (
              <div className="space-y-3 text-center">
                <img
                  src={vietQrUrl}
                  alt={`VietQR ${method.name}`}
                  className="mx-auto w-52 rounded-md border border-border bg-white p-1"
                />
                <p className="text-[11px] text-muted-foreground">
                  Mở ứng dụng ngân hàng bất kỳ (ACB ONE, Vietcombank, MB, Techcombank...) hoặc ví điện tử để quét mã QR.
                </p>
                <div className="space-y-1.5 text-left border-t pt-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Ngân hàng:</span>
                    <span className="font-medium">{method.bank_name || "ACB (Ngân hàng TMCP Á Châu)"}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Số tài khoản:</span>
                    <span className="font-mono font-bold flex items-center gap-1">
                      {accountNo}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="size-5 p-0"
                        onClick={() => copyToClipboard(accountNo, "Số tài khoản")}
                      >
                        <Copy className="size-3" />
                      </Button>
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Chủ tài khoản:</span>
                    <span className="font-medium uppercase">{accountName}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Nội dung CK:</span>
                    <span className="font-mono font-bold text-primary flex items-center gap-1">
                      {testRef}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="size-5 p-0"
                        onClick={() => copyToClipboard(testRef, "Nội dung")}
                      >
                        <Copy className="size-3" />
                      </Button>
                    </span>
                  </div>
                </div>
              </div>
            ) : method.kind === "EWALLET" ? (
              <div className="space-y-3 text-xs">
                <p className="text-muted-foreground">
                  {method.instructions || `Mở ứng dụng ${method.name} để chuyển tiền hoặc quét mã thanh toán:`}
                </p>
                <div className="space-y-1.5 border rounded p-3 bg-muted/20">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Số tài khoản / Ví:</span>
                    <span className="font-mono font-bold flex items-center gap-1">
                      {method.phone || accountNo}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="size-5 p-0"
                        onClick={() => copyToClipboard(method.phone || accountNo, "Số tài khoản/SĐT ví")}
                      >
                        <Copy className="size-3" />
                      </Button>
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tên người nhận:</span>
                    <span className="font-medium uppercase">{accountName}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Nội dung chuyển:</span>
                    <span className="font-mono font-bold text-primary flex items-center gap-1">
                      {testRef}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="size-5 p-0"
                        onClick={() => copyToClipboard(testRef, "Nội dung")}
                      >
                        <Copy className="size-3" />
                      </Button>
                    </span>
                  </div>
                </div>
              </div>
            ) : method.kind === "CARD" ? (
              <div className="space-y-3 text-xs">
                <p className="text-muted-foreground">
                  {method.instructions || "Thanh toán trực tuyến bằng thẻ tín dụng / ghi nợ quốc tế hoặc thẻ ATM Napas."}
                </p>
                <div className="rounded border p-3 bg-muted/20 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Đơn vị tiếp nhận:</span>
                    <span className="font-medium">{accountName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Cổng kết nối:</span>
                    <span className="font-medium">{method.bank_name || "Cổng thanh toán thẻ ngân hàng"}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <p className="text-muted-foreground">
                  {method.instructions ||
                    "Nộp tiền mặt trực tiếp tại Phòng Đào tạo trong giờ hành chính (Thứ 2 – Thứ 6)."}
                </p>
                <div className="rounded border p-3 bg-muted/20 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Địa điểm:</span>
                    <span className="font-medium">Phòng Đào tạo / Quầy thu viện phí</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Mã hồ sơ / Nội dung:</span>
                    <span className="font-mono font-bold text-primary">{testRef}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Đóng xem trước
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
