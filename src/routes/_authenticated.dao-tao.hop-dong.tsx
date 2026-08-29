import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FileSignature,
  Building2,
  CreditCard,
  FileText,
  Users,
  Search,
  Printer,
  Trash2,
  CheckCircle2,
  Calendar,
  Sparkles,
  ShieldCheck,
  Plus,
  Eye,
  FileCheck2,
  SlidersHorizontal,
  Settings2,
  Download,
  Phone,
  User,
  GraduationCap,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
  type ContractConfig,
  type ContractTemplate,
  type SignedContractRecord,
  getContractConfig,
  getContractTemplates,
  getContractTemplateById,
  getSignedContracts,
  saveSignedContract,
  deleteSignedContract,
  CONTRACT_CATEGORY_LABELS,
} from "@/features/contract/contract-config";
import { ContractDocumentView } from "@/features/contract/ContractDocumentView";
import { formatCurrencyVnd, formatDateVn } from "@/features/registration/format";

export const Route = createFileRoute("/_authenticated/dao-tao/hop-dong")({
  head: () => ({ meta: [{ title: "Sổ Quản lý Hợp đồng Đào tạo — BVĐK Trung ương Cần Thơ" }] }),
  component: TrainingContractsPage,
});

function TrainingContractsPage() {
  const { t } = useTranslation();
  const templates = getContractTemplates();
  const [signedContracts, setSignedContracts] = useState<SignedContractRecord[]>(() =>
    getSignedContracts(),
  );

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [templateFilter, setTemplateFilter] = useState("ALL");
  const [targetGroupFilter, setTargetGroupFilter] = useState("ALL");
  const [selectedContract, setSelectedContract] = useState<SignedContractRecord | null>(null);
  const [contractToDelete, setContractToDelete] = useState<SignedContractRecord | null>(null);

  // Manual contract creation dialog
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newContractForm, setNewContractForm] = useState({
    templateId: templates.find((t) => t.isDefault)?.id || templates[0]?.id || "tpl-cme-default",
    studentName: "",
    phone: "",
    email: "",
    citizenId: "",
    citizenIssuedOn: "",
    citizenIssuedAt: "",
    studentDob: "",
    jobTitle: "Bác sĩ Đa khoa",
    organization: "",
    address: "",
    className: "CCBD-K01 — Kỹ thuật cấp cứu ngưng tuần hoàn hô hấp nâng cao (ACLS)",
    classCode: "CCBD-K01",
    tuitionFee: 3000000,
    targetGroup: "Bác sĩ, Dược sĩ đại học",
    durationMonths: 1,
  });

  // Selected template config for the active preview modal
  const activeModalConfig = useMemo(() => {
    if (selectedContract?.templateId) {
      return getContractTemplateById(selectedContract.templateId);
    }
    return getContractConfig();
  }, [selectedContract]);

  // Calculate statistics
  const stats = useMemo(() => {
    const total = signedContracts.length;
    const totalRevenue = signedContracts.reduce((acc, c) => acc + (c.tuitionFee || 0), 0);
    const thisMonth = signedContracts.filter((c) => {
      const d = new Date(c.signedAt);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    return { total, totalRevenue, thisMonth };
  }, [signedContracts]);

  // Filtered list
  const filteredContracts = useMemo(() => {
    return signedContracts.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        c.studentName.toLowerCase().includes(q) ||
        c.contractNumber.toLowerCase().includes(q) ||
        c.applicationCode.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.citizenId && c.citizenId.includes(q)) ||
        c.className.toLowerCase().includes(q);

      const matchesTemplate =
        templateFilter === "ALL" || c.templateId === templateFilter;

      const matchesGroup =
        targetGroupFilter === "ALL" || c.targetGroup === targetGroupFilter;

      return matchesSearch && matchesTemplate && matchesGroup;
    });
  }, [signedContracts, searchQuery, templateFilter, targetGroupFilter]);

  function handleDelete(record: SignedContractRecord) {
    deleteSignedContract(record.id);
    setSignedContracts(getSignedContracts());
    setContractToDelete(null);
    toast.success(`Đã xóa hợp đồng của học viên ${record.studentName}`);
  }

  function handleCreateManualContract() {
    if (!newContractForm.studentName.trim() || !newContractForm.phone.trim()) {
      toast.error("Vui lòng nhập Họ tên và Số điện thoại học viên.");
      return;
    }

    const appCode = `APP-${Date.now().toString().slice(-6)}`;
    const saved = saveSignedContract({
      applicationCode: appCode,
      templateId: newContractForm.templateId,
      classId: newContractForm.classCode,
      className: newContractForm.className,
      classCode: newContractForm.classCode,
      studentName: newContractForm.studentName.trim(),
      studentDob: newContractForm.studentDob,
      citizenId: newContractForm.citizenId,
      citizenIssuedOn: newContractForm.citizenIssuedOn,
      citizenIssuedAt: newContractForm.citizenIssuedAt,
      jobTitle: newContractForm.jobTitle,
      organization: newContractForm.organization,
      address: newContractForm.address,
      phone: newContractForm.phone.trim(),
      email: newContractForm.email.trim(),
      targetGroup: newContractForm.targetGroup,
      durationMonths: newContractForm.durationMonths || 1,
      tuitionFee: Number(newContractForm.tuitionFee) || 0,
      signatureType: "OTP_CONFIRMED",
    });

    setSignedContracts(getSignedContracts());
    setIsCreateOpen(false);
    setSelectedContract(saved);
    toast.success(`🎉 Đã lập hợp đồng đào tạo thành công cho học viên ${saved.studentName}!`);
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          title={t("nav.contracts", "Hợp đồng đào tạo")}
          crumbs={[
            { label: t("nav.training", "Đào tạo") },
            { label: t("nav.contracts", "Hợp đồng đào tạo") },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/quan-tri"
            className="inline-flex items-center text-xs font-medium h-9 px-3 rounded-md border border-input bg-background hover:bg-muted transition-colors gap-1.5"
          >
            <Settings2 className="w-3.5 h-3.5 text-muted-foreground" /> Quản lý các mẫu hợp đồng ({templates.length})
          </Link>

          <Button
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            className="text-xs h-9 gap-1.5 bg-blue-600 hover:bg-blue-700 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Lập Hợp Đồng Mới
          </Button>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 flex items-center gap-4 bg-card border shadow-xs">
          <div className="p-3 rounded-xl bg-blue-600/10 text-blue-600">
            <FileSignature className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">Tổng Hợp Đồng Đã Ký</p>
            <h3 className="text-xl font-bold text-foreground">{stats.total} hợp đồng</h3>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-4 bg-card border shadow-xs">
          <div className="p-3 rounded-xl bg-emerald-600/10 text-emerald-600">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">Doanh Thu Theo Hợp Đồng</p>
            <h3 className="text-xl font-bold text-emerald-600">{formatCurrencyVnd(stats.totalRevenue)}</h3>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-4 bg-card border shadow-xs">
          <div className="p-3 rounded-xl bg-purple-600/10 text-purple-600">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">Hợp Đồng Ký Trong Tháng</p>
            <h3 className="text-xl font-bold text-foreground">{stats.thisMonth} hồ sơ mới</h3>
          </div>
        </Card>
      </div>

      {/* Main Sổ Quản Lý Hợp Đồng Table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-primary" /> Sổ Theo Dõi Hợp Đồng Đào Tạo Học Viên
              </CardTitle>
              <CardDescription className="text-xs">
                Danh sách toàn bộ hợp đồng đào tạo học viên đã ký kết điện tử hoặc lập trực tiếp tại viện.
              </CardDescription>
            </div>

            {/* Search & Template Filter */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Tìm theo Tên, CCCD, Số HĐ..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 pl-8 text-xs"
                />
              </div>

              {/* Filter by Contract Template */}
              <Select value={templateFilter} onValueChange={setTemplateFilter}>
                <SelectTrigger className="h-8 text-xs w-[170px]">
                  <SelectValue placeholder="Loại mẫu HĐ" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs">Tất cả mẫu hợp đồng</SelectItem>
                  {templates.map((t) => (
                    <SelectItem key={t.id} value={t.id} className="text-xs">
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {filteredContracts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-xl space-y-2">
              <FileSignature className="w-10 h-10 mx-auto opacity-40 text-primary" />
              <p className="text-sm font-medium">Chưa có hợp đồng đào tạo nào</p>
              <p className="text-xs opacity-75">
                Học viên khi nộp hồ sơ trực tuyến hoặc được lập hợp đồng tại viện sẽ xuất hiện tại đây.
              </p>
              <Button
                size="sm"
                onClick={() => setIsCreateOpen(true)}
                className="mt-2 text-xs bg-blue-600 hover:bg-blue-700 gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Lập hợp đồng mới ngay
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b bg-muted/60 font-semibold text-muted-foreground">
                    <th className="p-2.5">Mã hồ sơ / Số HĐ</th>
                    <th className="p-2.5">Học viên (Bên B)</th>
                    <th className="p-2.5">Loại Mẫu HĐ</th>
                    <th className="p-2.5">Lớp đào tạo</th>
                    <th className="p-2.5">Học phí</th>
                    <th className="p-2.5">Thời điểm ký</th>
                    <th className="p-2.5">Trạng thái</th>
                    <th className="p-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredContracts.map((cnt) => (
                    <tr key={cnt.id} className="hover:bg-muted/30 transition-colors">
                      <td className="p-2.5">
                        <span className="font-mono font-bold text-primary block">
                          {cnt.applicationCode}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {cnt.contractNumber}
                        </span>
                      </td>
                      <td className="p-2.5">
                        <span className="font-semibold text-foreground block">{cnt.studentName}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {cnt.phone} • {cnt.jobTitle || cnt.targetGroup}
                        </span>
                      </td>
                      <td className="p-2.5 max-w-[160px]">
                        <span className="text-[11px] font-semibold text-foreground line-clamp-1">
                          {cnt.templateName || "HĐ Đào tạo liên tục (CME)"}
                        </span>
                        <span className="text-[9.5px] text-muted-foreground">
                          {cnt.targetGroup}
                        </span>
                      </td>
                      <td className="p-2.5 max-w-[200px]">
                        <span className="font-medium text-foreground line-clamp-1">
                          {cnt.className}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          Thời lượng: {cnt.durationMonths} tháng
                        </span>
                      </td>
                      <td className="p-2.5 font-mono font-semibold text-emerald-600">
                        {formatCurrencyVnd(cnt.tuitionFee)}
                      </td>
                      <td className="p-2.5 text-muted-foreground whitespace-nowrap">
                        {formatDateVn(cnt.signedAt)}
                      </td>
                      <td className="p-2.5">
                        <Badge
                          variant="outline"
                          className="bg-emerald-50 text-emerald-700 border-emerald-300 text-[10px] gap-1"
                        >
                          <ShieldCheck className="w-3 h-3" /> Đã ký điện tử
                        </Badge>
                      </td>
                      <td className="p-2.5 text-right whitespace-nowrap space-x-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedContract(cnt)}
                          className="h-7 px-2 text-xs gap-1"
                        >
                          <Eye className="w-3 h-3" /> Xem HĐ
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setContractToDelete(cnt)}
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ================= MODAL: XEM CHI TIẾT VĂN BẢN HỢP ĐỒNG A4 ================= */}
      <Dialog open={!!selectedContract} onOpenChange={(open) => !open && setSelectedContract(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-4 sm:p-8">
          <DialogHeader className="print:hidden">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-primary" />
              Chi Tiết Hợp Đồng: {selectedContract?.studentName}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Mã hồ sơ: {selectedContract?.applicationCode} • Số HĐ: {selectedContract?.contractNumber} • Mẫu: {selectedContract?.templateName || "HĐ Đào tạo liên tục"}
            </DialogDescription>
          </DialogHeader>

          {selectedContract && (
            <div className="py-2">
              <ContractDocumentView
                config={activeModalConfig}
                contractData={{
                  contractNumber: selectedContract.contractNumber,
                  studentName: selectedContract.studentName,
                  studentDob: selectedContract.studentDob,
                  citizenId: selectedContract.citizenId,
                  citizenIssuedOn: selectedContract.citizenIssuedOn,
                  citizenIssuedAt: selectedContract.citizenIssuedAt,
                  jobTitle: selectedContract.jobTitle,
                  specialty: selectedContract.specialty,
                  organization: selectedContract.organization,
                  address: selectedContract.address,
                  phone: selectedContract.phone,
                  email: selectedContract.email,
                  targetGroup: selectedContract.targetGroup,
                  className: selectedContract.className,
                  classCode: selectedContract.classCode,
                  durationMonths: selectedContract.durationMonths,
                  startDate: selectedContract.startDate,
                  endDate: selectedContract.endDate,
                  tuitionFee: selectedContract.tuitionFee,
                  tuitionFeeInWords: selectedContract.tuitionFeeInWords,
                  signatureDataUrl: selectedContract.signatureDataUrl,
                  signedAt: selectedContract.signedAt,
                }}
                isSigned={true}
                showActions={true}
              />
            </div>
          )}

          <DialogFooter className="print:hidden">
            <Button variant="outline" size="sm" onClick={() => setSelectedContract(null)} className="text-xs">
              Đóng
            </Button>
            <Button size="sm" onClick={() => window.print()} className="text-xs gap-1.5 bg-blue-600 hover:bg-blue-700">
              <Printer className="w-3.5 h-3.5" /> In Hợp Đồng (A4)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= MODAL: LẬP HỢP ĐỒNG MỚI CHO HỌC VIÊN TẠI VIỆN ================= */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <FileSignature className="w-5 h-5 text-primary" />
              Lập Hợp Đồng Đào Tạo Mới Cho Học Viên
            </DialogTitle>
            <DialogDescription className="text-xs">
              Tiếp nhận và lập hợp đồng đào tạo trực tiếp cho học viên nộp hồ sơ tại viện.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
            {/* Template Selector */}
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-semibold">Chọn Mẫu Hợp Đồng Áp Dụng *</Label>
              <Select
                value={newContractForm.templateId}
                onValueChange={(val) => setNewContractForm({ ...newContractForm, templateId: val })}
              >
                <SelectTrigger className="h-8 text-xs font-semibold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((tpl) => (
                    <SelectItem key={tpl.id} value={tpl.id} className="text-xs">
                      {tpl.name} ({CONTRACT_CATEGORY_LABELS[tpl.category]})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-semibold">Họ và tên học viên *</Label>
              <Input
                value={newContractForm.studentName}
                onChange={(e) => setNewContractForm({ ...newContractForm, studentName: e.target.value })}
                placeholder="VD: Nguyễn Văn Nam"
                className="h-8 text-xs font-semibold"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Số điện thoại *</Label>
              <Input
                value={newContractForm.phone}
                onChange={(e) => setNewContractForm({ ...newContractForm, phone: e.target.value })}
                placeholder="0901234567"
                className="h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Email liên hệ</Label>
              <Input
                value={newContractForm.email}
                onChange={(e) => setNewContractForm({ ...newContractForm, email: e.target.value })}
                placeholder="email@example.com"
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Số CCCD / CMND</Label>
              <Input
                value={newContractForm.citizenId}
                onChange={(e) => setNewContractForm({ ...newContractForm, citizenId: e.target.value })}
                placeholder="092092xxxxxx"
                className="h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Chức danh nghề nghiệp</Label>
              <Input
                value={newContractForm.jobTitle}
                onChange={(e) => setNewContractForm({ ...newContractForm, jobTitle: e.target.value })}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-semibold">Tên chương trình / Lớp đào tạo</Label>
              <Input
                value={newContractForm.className}
                onChange={(e) => setNewContractForm({ ...newContractForm, className: e.target.value })}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Học phí (đồng)</Label>
              <Input
                type="number"
                value={newContractForm.tuitionFee}
                onChange={(e) => setNewContractForm({ ...newContractForm, tuitionFee: Number(e.target.value) || 0 })}
                className="h-8 text-xs font-mono font-bold text-emerald-600"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Thời lượng (tháng)</Label>
              <Input
                type="number"
                value={newContractForm.durationMonths}
                onChange={(e) => setNewContractForm({ ...newContractForm, durationMonths: Number(e.target.value) || 1 })}
                className="h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-semibold">Đơn vị công tác / Địa chỉ</Label>
              <Input
                value={newContractForm.organization}
                onChange={(e) => setNewContractForm({ ...newContractForm, organization: e.target.value })}
                placeholder="Bệnh viện / Cơ sở y tế cử đi học"
                className="h-8 text-xs"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setIsCreateOpen(false)} className="text-xs">
              Hủy
            </Button>
            <Button size="sm" onClick={handleCreateManualContract} className="text-xs bg-blue-600 hover:bg-blue-700 font-bold">
              Lập & Lưu Hợp Đồng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= ALERT DIALOG: XÓA HỢP ĐỒNG ================= */}
      <AlertDialog open={!!contractToDelete} onOpenChange={(open) => !open && setContractToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-sm font-bold">Xác nhận xóa hợp đồng</AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Bạn có chắc chắn muốn xóa bản ghi hợp đồng của học viên{" "}
              <strong>{contractToDelete?.studentName}</strong> (Mã: {contractToDelete?.applicationCode})?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => contractToDelete && handleDelete(contractToDelete)}
              className="text-xs bg-destructive hover:bg-destructive/90"
            >
              Xóa Hợp Đồng
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
