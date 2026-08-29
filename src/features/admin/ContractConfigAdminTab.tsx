import { useState, useMemo, useEffect } from "react";
import {
  FileSignature,
  Save,
  RotateCcw,
  Eye,
  Building2,
  Scale,
  CreditCard,
  FileText,
  Users,
  Search,
  Printer,
  Trash2,
  CheckCircle2,
  Calendar,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Plus,
  X,
  FileDown,
  FileCheck2,
  ArrowUp,
  ArrowDown,
  Edit2,
  Copy,
  Sliders,
  Check,
  AlertTriangle,
  Flame,
  Layers,
  Star,
  FolderOpen,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
  type ContractTemplate,
  type ContractClause,
  type ProfessionFeePolicy,
  type SignedContractRecord,
  type ContractTypeCategory,
  CONTRACT_CATEGORY_LABELS,
  getContractTemplates,
  getContractTemplateById,
  saveContractTemplate,
  deleteContractTemplate,
  setDefaultContractTemplate,
  duplicateContractTemplate,
  resetContractConfig,
  getSignedContracts,
  deleteSignedContract,
} from "@/features/contract/contract-config";
import { ContractDocumentView } from "@/features/contract/ContractDocumentView";
import { formatCurrencyVnd, formatDateVn } from "@/features/registration/format";

export function ContractConfigAdminTab() {
  const [templates, setTemplates] = useState<ContractTemplate[]>(() => getContractTemplates());
  const [activeTemplateId, setActiveTemplateId] = useState<string>(() => {
    const list = getContractTemplates();
    return list.find((t) => t.isDefault)?.id || list[0]?.id || "tpl-cme-default";
  });

  // Current active template being edited
  const activeTemplate = useMemo(() => {
    return templates.find((t) => t.id === activeTemplateId) || templates[0];
  }, [templates, activeTemplateId]);

  // Working copy of current template for editing
  const [currentConfig, setCurrentConfig] = useState<ContractTemplate>(() => activeTemplate);
  const [savedConfigSnapshot, setSavedConfigSnapshot] = useState<string>(() =>
    JSON.stringify(activeTemplate),
  );

  // Sync working copy when activeTemplateId changes
  useEffect(() => {
    const tpl = getContractTemplateById(activeTemplateId);
    setCurrentConfig(tpl);
    setSavedConfigSnapshot(JSON.stringify(tpl));
  }, [activeTemplateId]);

  const [activeSubTab, setActiveSubTab] = useState<string>("templates_list");
  const [signedContracts, setSignedContracts] = useState<SignedContractRecord[]>(() =>
    getSignedContracts(),
  );

  // Check if current config has unsaved changes
  const isDirty = useMemo(() => {
    return JSON.stringify(currentConfig) !== savedConfigSnapshot;
  }, [currentConfig, savedConfigSnapshot]);

  // Template CRUD Dialogs
  const [isNewTemplateDialogOpen, setIsNewTemplateDialogOpen] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<ContractTemplate | null>(null);
  const [newTemplateForm, setNewTemplateForm] = useState({
    code: "HD-MOI",
    name: "Mẫu Hợp đồng Đào tạo mới",
    category: "CME_CONTINUOUS" as ContractTypeCategory,
    description: "Mô tả mục đích áp dụng của mẫu hợp đồng...",
    cloneFromId: "tpl-cme-default",
  });

  // Search & Filter in registry
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedContractForView, setSelectedContractForView] =
    useState<SignedContractRecord | null>(null);
  const [contractToDelete, setContractToDelete] = useState<SignedContractRecord | null>(null);

  // Legal Bases State
  const [newLegalBasis, setNewLegalBasis] = useState<string>("");
  const [editingLegalBasisIdx, setEditingLegalBasisIdx] = useState<number | null>(null);
  const [editingLegalBasisText, setEditingLegalBasisText] = useState<string>("");

  // Clause Add/Edit Dialog State
  const [isClauseDialogOpen, setIsClauseDialogOpen] = useState(false);
  const [editingClauseId, setEditingClauseId] = useState<string | null>(null);
  const [clauseForm, setClauseForm] = useState({
    title: "",
    content: "",
    isEnabled: true,
  });
  const [clauseToDelete, setClauseToDelete] = useState<ContractClause | null>(null);

  // Fee Policy Add/Edit Dialog State
  const [isFeeDialogOpen, setIsFeeDialogOpen] = useState(false);
  const [editingFeeId, setEditingFeeId] = useState<string | null>(null);
  const [feeForm, setFeeForm] = useState({
    professionName: "",
    feePerMonth: 3000000,
    note: "",
  });
  const [feeToDelete, setFeeToDelete] = useState<ProfessionFeePolicy | null>(null);

  // Keyboard shortcut: Ctrl + S / Cmd + S to save
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSaveCurrentTemplate();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentConfig]);

  // Save changes to current template
  function handleSaveCurrentTemplate(configToSave = currentConfig) {
    saveContractTemplate(configToSave);
    setTemplates(getContractTemplates());
    setSavedConfigSnapshot(JSON.stringify(configToSave));
    toast.success(`✅ Đã lưu mẫu "${configToSave.name}" thành công!`);
  }

  // Reset all templates to default hospital set
  function handleResetAllTemplates() {
    resetContractConfig();
    const list = getContractTemplates();
    setTemplates(list);
    const def = list.find((t) => t.isDefault) || list[0];
    setActiveTemplateId(def.id);
    setCurrentConfig(def);
    setSavedConfigSnapshot(JSON.stringify(def));
    toast.info("Đã khôi phục toàn bộ 4 mẫu hợp đồng tiêu chuẩn của Bệnh viện.");
  }

  // ---------------- TEMPLATE CRUD ----------------
  function handleCreateTemplate() {
    if (!newTemplateForm.name.trim() || !newTemplateForm.code.trim()) {
      toast.error("Vui lòng nhập Mã và Tên mẫu hợp đồng.");
      return;
    }

    const baseTemplate = getContractTemplateById(newTemplateForm.cloneFromId) || templates[0];
    const newId = `tpl-${Date.now()}`;
    const newTemplate: ContractTemplate = {
      ...baseTemplate,
      id: newId,
      code: newTemplateForm.code.trim().toUpperCase(),
      name: newTemplateForm.name.trim(),
      category: newTemplateForm.category,
      description: newTemplateForm.description.trim(),
      contractTitle: newTemplateForm.name.trim().toUpperCase(),
      isDefault: false,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    saveContractTemplate(newTemplate);
    const updatedList = getContractTemplates();
    setTemplates(updatedList);
    setActiveTemplateId(newId);
    setCurrentConfig(newTemplate);
    setSavedConfigSnapshot(JSON.stringify(newTemplate));
    setIsNewTemplateDialogOpen(false);
    setActiveSubTab("clauses");
    toast.success(`🎉 Đã tạo mẫu hợp đồng mới: "${newTemplate.name}"!`);
  }

  function handleDuplicateTemplate(id: string) {
    const duplicated = duplicateContractTemplate(id);
    setTemplates(getContractTemplates());
    setActiveTemplateId(duplicated.id);
    setCurrentConfig(duplicated);
    setSavedConfigSnapshot(JSON.stringify(duplicated));
    toast.success(`Đã nhân bản mẫu thành: "${duplicated.name}"`);
  }

  function handleSetDefault(id: string) {
    setDefaultContractTemplate(id);
    setTemplates(getContractTemplates());
    toast.success("Đã đặt mẫu hợp đồng này làm Mặc định!");
  }

  function handleDeleteTemplate(tpl: ContractTemplate) {
    const success = deleteContractTemplate(tpl.id);
    if (!success) {
      toast.error("Không thể xóa mẫu hợp đồng duy nhất còn lại trong hệ thống.");
      return;
    }
    const updated = getContractTemplates();
    setTemplates(updated);
    const nextActive = updated.find((t) => t.isDefault) || updated[0];
    setActiveTemplateId(nextActive.id);
    setCurrentConfig(nextActive);
    setTemplateToDelete(null);
    toast.success(`Đã xóa mẫu hợp đồng "${tpl.name}".`);
  }

  // ---------------- CLAUSE CRUD ----------------
  function openAddClauseDialog() {
    setEditingClauseId(null);
    const nextIndex = currentConfig.clauses.length + 1;
    setClauseForm({
      title: `Điều ${nextIndex}. Tiêu đề điều khoản mới`,
      content: "",
      isEnabled: true,
    });
    setIsClauseDialogOpen(true);
  }

  function openEditClauseDialog(clause: ContractClause) {
    setEditingClauseId(clause.id);
    setClauseForm({
      title: clause.title,
      content: clause.content,
      isEnabled: clause.isEnabled !== false,
    });
    setIsClauseDialogOpen(true);
  }

  function handleSaveClause() {
    if (!clauseForm.title.trim()) {
      toast.error("Vui lòng nhập tiêu đề điều khoản.");
      return;
    }

    let updatedClauses: ContractClause[];
    if (editingClauseId) {
      updatedClauses = currentConfig.clauses.map((c) =>
        c.id === editingClauseId
          ? {
              ...c,
              title: clauseForm.title.trim(),
              content: clauseForm.content,
              isEnabled: clauseForm.isEnabled,
            }
          : c,
      );
    } else {
      const newClause: ContractClause = {
        id: `clause-${Date.now()}`,
        title: clauseForm.title.trim(),
        content: clauseForm.content,
        isEnabled: clauseForm.isEnabled,
        order: currentConfig.clauses.length + 1,
      };
      updatedClauses = [...currentConfig.clauses, newClause];
    }

    const newConfig = { ...currentConfig, clauses: updatedClauses };
    setCurrentConfig(newConfig);
    handleSaveCurrentTemplate(newConfig);
    setIsClauseDialogOpen(false);
  }

  function handleDeleteClause(clause: ContractClause) {
    const filtered = currentConfig.clauses.filter((c) => c.id !== clause.id);
    const reordered = filtered.map((c, idx) => ({ ...c, order: idx + 1 }));
    const newConfig = { ...currentConfig, clauses: reordered };
    setCurrentConfig(newConfig);
    handleSaveCurrentTemplate(newConfig);
    setClauseToDelete(null);
    toast.success(`Đã xóa "${clause.title}" khỏi hợp đồng.`);
  }

  function handleToggleClause(id: string, isEnabled: boolean) {
    const updated = currentConfig.clauses.map((c) => (c.id === id ? { ...c, isEnabled } : c));
    const newConfig = { ...currentConfig, clauses: updated };
    setCurrentConfig(newConfig);
    handleSaveCurrentTemplate(newConfig);
  }

  function handleMoveClause(index: number, direction: "up" | "down") {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= currentConfig.clauses.length) return;

    const list = [...currentConfig.clauses];
    const temp = list[index];
    list[index] = list[targetIdx];
    list[targetIdx] = temp;

    const reordered = list.map((c, idx) => ({ ...c, order: idx + 1 }));
    const newConfig = { ...currentConfig, clauses: reordered };
    setCurrentConfig(newConfig);
    handleSaveCurrentTemplate(newConfig);
  }

  function handleInlineClauseChange(id: string, field: "title" | "content", val: string) {
    const updated = currentConfig.clauses.map((c) => (c.id === id ? { ...c, [field]: val } : c));
    setCurrentConfig({ ...currentConfig, clauses: updated });
  }

  // ---------------- LEGAL BASES CRUD ----------------
  function handleAddLegalBasis() {
    if (!newLegalBasis.trim()) return;
    const newConfig = {
      ...currentConfig,
      legalBases: [...currentConfig.legalBases, newLegalBasis.trim()],
    };
    setCurrentConfig(newConfig);
    handleSaveCurrentTemplate(newConfig);
    setNewLegalBasis("");
  }

  function handleRemoveLegalBasis(idx: number) {
    const updated = currentConfig.legalBases.filter((_, i) => i !== idx);
    const newConfig = { ...currentConfig, legalBases: updated };
    setCurrentConfig(newConfig);
    handleSaveCurrentTemplate(newConfig);
  }

  function handleStartEditLegalBasis(idx: number) {
    setEditingLegalBasisIdx(idx);
    setEditingLegalBasisText(currentConfig.legalBases[idx]);
  }

  function handleSaveEditLegalBasis(idx: number) {
    if (!editingLegalBasisText.trim()) return;
    const updated = [...currentConfig.legalBases];
    updated[idx] = editingLegalBasisText.trim();
    const newConfig = { ...currentConfig, legalBases: updated };
    setCurrentConfig(newConfig);
    handleSaveCurrentTemplate(newConfig);
    setEditingLegalBasisIdx(null);
  }

  function handleMoveLegalBasis(index: number, direction: "up" | "down") {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= currentConfig.legalBases.length) return;
    const list = [...currentConfig.legalBases];
    const temp = list[index];
    list[index] = list[targetIdx];
    list[targetIdx] = temp;
    const newConfig = { ...currentConfig, legalBases: list };
    setCurrentConfig(newConfig);
    handleSaveCurrentTemplate(newConfig);
  }

  // ---------------- FEE POLICIES CRUD ----------------
  function openAddFeeDialog() {
    setEditingFeeId(null);
    setFeeForm({
      professionName: "",
      feePerMonth: 3000000,
      note: "Áp dụng theo quyết định thu học phí",
    });
    setIsFeeDialogOpen(true);
  }

  function openEditFeeDialog(policy: ProfessionFeePolicy) {
    setEditingFeeId(policy.id);
    setFeeForm({
      professionName: policy.professionName,
      feePerMonth: policy.feePerMonth,
      note: policy.note || "",
    });
    setIsFeeDialogOpen(true);
  }

  function handleSaveFeePolicy() {
    if (!feeForm.professionName.trim()) {
      toast.error("Vui lòng nhập tên chức danh / đối tượng đào tạo.");
      return;
    }

    const currentPolicies = currentConfig.feePolicies || [];
    let updatedPolicies: ProfessionFeePolicy[];

    if (editingFeeId) {
      updatedPolicies = currentPolicies.map((p) =>
        p.id === editingFeeId
          ? {
              ...p,
              professionName: feeForm.professionName.trim(),
              feePerMonth: Number(feeForm.feePerMonth) || 0,
              note: feeForm.note.trim(),
            }
          : p,
      );
    } else {
      const newPolicy: ProfessionFeePolicy = {
        id: `fee-${Date.now()}`,
        professionName: feeForm.professionName.trim(),
        feePerMonth: Number(feeForm.feePerMonth) || 0,
        note: feeForm.note.trim(),
      };
      updatedPolicies = [...currentPolicies, newPolicy];
    }

    const newConfig = { ...currentConfig, feePolicies: updatedPolicies };
    setCurrentConfig(newConfig);
    handleSaveCurrentTemplate(newConfig);
    setIsFeeDialogOpen(false);
  }

  function handleDeleteFeePolicy(policy: ProfessionFeePolicy) {
    const updated = (currentConfig.feePolicies || []).filter((p) => p.id !== policy.id);
    const newConfig = { ...currentConfig, feePolicies: updated };
    setCurrentConfig(newConfig);
    handleSaveCurrentTemplate(newConfig);
    setFeeToDelete(null);
  }

  // ---------------- SIGNED CONTRACT REGISTRY ----------------
  function handleDeleteSignedContract(record: SignedContractRecord) {
    deleteSignedContract(record.id);
    setSignedContracts(getSignedContracts());
    setContractToDelete(null);
    toast.success(`Đã xóa hợp đồng của học viên ${record.studentName}`);
  }

  // Filtered signed contracts
  const filteredContracts = useMemo(() => {
    if (!searchQuery.trim()) return signedContracts;
    const q = searchQuery.toLowerCase().trim();
    return signedContracts.filter(
      (c) =>
        c.studentName.toLowerCase().includes(q) ||
        c.contractNumber.toLowerCase().includes(q) ||
        c.applicationCode.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.citizenId && c.citizenId.includes(q)) ||
        c.className.toLowerCase().includes(q),
    );
  }, [signedContracts, searchQuery]);

  // Sample data for preview
  const sampleStudentData = {
    contractNumber: `2026-0812/${currentConfig.contractNumberPrefix}`,
    studentName: "Nguyễn Văn Nam",
    studentDob: "15/08/1992",
    citizenId: "092092001889",
    citizenIssuedOn: "20/05/2021",
    citizenIssuedAt: "Cục Cảnh sát QLHC về TTXH",
    jobTitle: "Bác sĩ Đa khoa",
    specialty: "Hồi sức cấp cứu",
    organization: "Bệnh viện Đa khoa Tỉnh",
    address: "315 Nguyễn Văn Linh, P. An Khánh, TP. Cần Thơ",
    phone: "0901234567",
    email: "namnv@unicomhub.com",
    targetGroup: currentConfig.feePolicies[0]?.professionName || "Bác sĩ, Dược sĩ đại học",
    className: "CCBD-K01 — Kỹ thuật cấp cứu ngưng tuần hoàn hô hấp nâng cao (ACLS)",
    classCode: "CCBD-K01",
    tuitionFee: currentConfig.feeDoctorPerMonth || 3000000,
    durationMonths: 1,
    signedAt: new Date().toISOString(),
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Top Header Card */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-blue-900/10 via-indigo-900/10 to-teal-900/10 border shadow-xs">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-blue-600 text-white">
              <FileSignature className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                Quản Trị Thư Viện Mẫu Hợp Đồng Đào Tạo (BVĐK Trung Ương Cần Thơ)
              </h2>
              <p className="text-xs text-muted-foreground">
                Quản lý nhiều mẫu hợp đồng: Đào tạo liên tục CME, Thực hành KBCB cấp GPHN, Chuyển giao kỹ thuật 1816, Viện – Trường...
              </p>
            </div>
          </div>
        </div>

        {/* Template Selector Dropdown & Save */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Active Template Switcher */}
          <div className="flex items-center gap-1.5 bg-card border rounded-xl px-3 py-1.5 shadow-xs">
            <span className="text-xs text-muted-foreground font-medium whitespace-nowrap">Đang sửa:</span>
            <Select value={activeTemplateId} onValueChange={setActiveTemplateId}>
              <SelectTrigger className="h-8 text-xs font-bold border-none shadow-none bg-transparent w-[210px] sm:w-[260px] truncate">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {templates.map((tpl) => (
                  <SelectItem key={tpl.id} value={tpl.id} className="text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold">{tpl.name}</span>
                      {tpl.isDefault && (
                        <Badge variant="outline" className="text-[9px] h-4 bg-amber-500/10 text-amber-600 border-amber-500/30">
                          Mặc định
                        </Badge>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            size="sm"
            onClick={() => setIsNewTemplateDialogOpen(true)}
            className="text-xs h-9 gap-1.5 bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="w-3.5 h-3.5" /> Thêm Mẫu Hợp Đồng
          </Button>

          <Button
            size="sm"
            onClick={() => handleSaveCurrentTemplate()}
            className="text-xs h-9 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md"
          >
            <Save className="w-3.5 h-3.5" /> Lưu Mẫu Này (Ctrl+S)
          </Button>
        </div>
      </div>

      {/* Main Subtabs */}
      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="space-y-4">
        <TabsList className="grid grid-cols-2 sm:grid-cols-6 w-full h-auto p-1 bg-muted/70 gap-1 rounded-xl">
          <TabsTrigger value="templates_list" className="text-xs gap-1.5 py-2 font-semibold">
            <Layers className="w-3.5 h-3.5" /> Danh Sách Mẫu HĐ ({templates.length})
          </TabsTrigger>
          <TabsTrigger value="clauses" className="text-xs gap-1.5 py-2">
            <FileText className="w-3.5 h-3.5" /> Các Điều Khoản ({currentConfig.clauses.length})
          </TabsTrigger>
          <TabsTrigger value="legal_fees" className="text-xs gap-1.5 py-2">
            <Scale className="w-3.5 h-3.5" /> Căn Cứ & Biểu Phí
          </TabsTrigger>
          <TabsTrigger value="party_a" className="text-xs gap-1.5 py-2">
            <Building2 className="w-3.5 h-3.5" /> Bên Đào Tạo & TK
          </TabsTrigger>
          <TabsTrigger value="preview" className="text-xs gap-1.5 py-2">
            <Eye className="w-3.5 h-3.5" /> Xem Bản In A4
          </TabsTrigger>
          <TabsTrigger value="registry" className="text-xs gap-1.5 py-2">
            <Users className="w-3.5 h-3.5" /> Sổ Hợp Đồng ({signedContracts.length})
          </TabsTrigger>
        </TabsList>

        {/* ================= TAB 0: DANH SÁCH & QUẢN LÝ CÁC MẪU HỢP ĐỒNG ================= */}
        <TabsContent value="templates_list" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Layers className="w-4 h-4 text-primary" /> Thư Viện Các Mẫu Hợp Đồng Đào Tạo
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Quản lý danh sách các mẫu hợp đồng áp dụng cho từng đối tượng đào tạo khác nhau tại bệnh viện.
                  </CardDescription>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetAllTemplates}
                    className="text-xs h-8 gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Khôi phục 4 mẫu chuẩn BV
                  </Button>

                  <Button
                    size="sm"
                    onClick={() => setIsNewTemplateDialogOpen(true)}
                    className="text-xs h-8 gap-1.5 bg-blue-600 hover:bg-blue-700 font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm Mẫu Hợp Đồng Mới
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {templates.map((tpl) => {
                  const isCurrent = tpl.id === activeTemplateId;
                  return (
                    <div
                      key={tpl.id}
                      className={`p-4 rounded-xl border transition-all relative ${
                        isCurrent
                          ? "bg-blue-50/50 dark:bg-blue-950/30 border-blue-500 shadow-md ring-1 ring-blue-500/50"
                          : "bg-card hover:border-primary/40 shadow-xs"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 pb-2 border-b">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                              {tpl.code}
                            </span>
                            <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">
                              {CONTRACT_CATEGORY_LABELS[tpl.category] || tpl.category}
                            </Badge>
                            {tpl.isDefault && (
                              <Badge className="text-[9px] h-4 bg-amber-500 hover:bg-amber-600 text-white gap-0.5">
                                <Star className="w-2.5 h-2.5 fill-current" /> Mặc định
                              </Badge>
                            )}
                          </div>
                          <h3 className="text-sm font-bold text-foreground line-clamp-1">{tpl.name}</h3>
                        </div>

                        {/* Switch to this template button */}
                        <Button
                          size="sm"
                          variant={isCurrent ? "default" : "outline"}
                          onClick={() => {
                            setActiveTemplateId(tpl.id);
                            setActiveSubTab("clauses");
                            toast.info(`Đang mở chỉnh sửa mẫu: "${tpl.name}"`);
                          }}
                          className={`text-xs h-7 gap-1 shrink-0 ${isCurrent ? "bg-blue-600" : ""}`}
                        >
                          <Edit2 className="w-3 h-3" /> {isCurrent ? "Đang chọn sửa" : "Chỉnh sửa mẫu này"}
                        </Button>
                      </div>

                      <p className="text-xs text-muted-foreground py-2 leading-relaxed line-clamp-2">
                        {tpl.description || "Mẫu hợp đồng đào tạo chuyên biệt của Bệnh viện."}
                      </p>

                      <div className="flex items-center justify-between pt-2 border-t text-[11px] text-muted-foreground">
                        <span>
                          <strong>{tpl.clauses.length}</strong> điều khoản • Tiền tố:{" "}
                          <strong className="font-mono">{tpl.contractNumberPrefix}</strong>
                        </span>

                        <div className="flex items-center gap-1">
                          {!tpl.isDefault && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSetDefault(tpl.id)}
                              className="h-6 px-1.5 text-[10px] text-muted-foreground hover:text-foreground"
                            >
                              Đặt mặc định
                            </Button>
                          )}

                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDuplicateTemplate(tpl.id)}
                            className="h-6 w-6 text-muted-foreground hover:text-foreground"
                            title="Nhân bản mẫu này"
                          >
                            <Copy className="w-3 h-3" />
                          </Button>

                          {templates.length > 1 && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setTemplateToDelete(tpl)}
                              className="h-6 w-6 text-red-600 hover:bg-red-50"
                              title="Xóa mẫu này"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================= TAB 1: CÁC ĐIỀU KHOẢN HỢP ĐỒNG (FULL CRUD) ================= */}
        <TabsContent value="clauses" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary" /> Các Điều Khoản Của Mẫu:
                    </CardTitle>
                    <Badge variant="secondary" className="text-xs font-bold text-primary">
                      {currentConfig.name}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs mt-0.5">
                    Bạn có thể Thêm điều khoản mới, Chỉnh sửa nội dung, Bật/Tắt hiển thị, Sắp xếp thứ tự hoặc Xóa điều khoản.
                  </CardDescription>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    onClick={() => handleSaveCurrentTemplate()}
                    className="text-xs h-8 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                  >
                    <Save className="w-3.5 h-3.5" /> Lưu Các Điều Khoản
                  </Button>

                  <Button
                    size="sm"
                    onClick={openAddClauseDialog}
                    className="text-xs h-8 gap-1.5 bg-blue-600 hover:bg-blue-700"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm Điều Khoản Mới
                  </Button>
                </div>
              </div>

              {/* Variable Placeholders Helper Toolbar */}
              <div className="p-3 bg-muted/40 rounded-xl border mt-2 space-y-1.5">
                <p className="text-[11px] font-semibold text-muted-foreground">
                  💡 Thẻ biến số tự động điền (Bấm vào để sao chép nhanh):
                </p>
                <div className="flex flex-wrap gap-1.5 text-[10.5px] font-mono">
                  {[
                    "{{class_name}}",
                    "{{target_audience}}",
                    "{{duration_months}}",
                    "{{start_date}}",
                    "{{end_date}}",
                    "{{tuition_fee}}",
                    "{{tuition_fee_in_words}}",
                    "{{bank_name}}",
                    "{{bank_account}}",
                    "{{account_holder}}",
                    "{{payment_syntax}}",
                    "{{cancellation_notice_days}}",
                    "{{cancellation_refund_percent}}",
                  ].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(tag);
                        toast.success(`Đã chép mã thẻ "${tag}"`);
                      }}
                      className="bg-blue-100/80 hover:bg-blue-200/90 dark:bg-blue-950/70 dark:hover:bg-blue-900 px-2 py-0.5 rounded border border-blue-300/50 text-blue-800 dark:text-blue-300 transition-colors"
                      title="Bấm để sao chép"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {currentConfig.clauses.map((clause, idx) => (
                <div
                  key={clause.id}
                  className={`p-4 rounded-xl border transition-all ${
                    clause.isEnabled !== false
                      ? "bg-card border-border shadow-xs"
                      : "bg-muted/30 border-dashed border-muted-foreground/30 opacity-70"
                  }`}
                >
                  {/* Header of Clause Card */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-xs font-bold font-mono">
                        {idx + 1}
                      </span>
                      <Input
                        value={clause.title}
                        onChange={(e) => handleInlineClauseChange(clause.id, "title", e.target.value)}
                        className="h-8 text-xs font-bold w-full sm:w-80 bg-transparent border-transparent hover:border-input focus:border-input"
                        placeholder="Tiêu đề điều khoản..."
                      />
                    </div>

                    {/* Clause Controls (Move, Toggle, Delete) */}
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <div className="flex items-center gap-1 border-r pr-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={idx === 0}
                          onClick={() => handleMoveClause(idx, "up")}
                          className="h-7 w-7 text-muted-foreground hover:text-foreground disabled:opacity-30"
                          title="Di chuyển lên trên"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={idx === currentConfig.clauses.length - 1}
                          onClick={() => handleMoveClause(idx, "down")}
                          className="h-7 w-7 text-muted-foreground hover:text-foreground disabled:opacity-30"
                          title="Di chuyển xuống dưới"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </Button>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Switch
                          checked={clause.isEnabled !== false}
                          onCheckedChange={(checked) => handleToggleClause(clause.id, checked)}
                        />
                        <span className="text-[11px] font-medium hidden sm:inline">
                          {clause.isEnabled !== false ? "Kích hoạt" : "Tạm ẩn"}
                        </span>
                      </div>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditClauseDialog(clause)}
                        className="h-7 w-7 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950"
                        title="Chỉnh sửa chi tiết"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setClauseToDelete(clause)}
                        className="h-7 w-7 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                        title="Xóa điều khoản này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="pt-2 space-y-2">
                    <Textarea
                      rows={5}
                      value={clause.content}
                      onChange={(e) => handleInlineClauseChange(clause.id, "content", e.target.value)}
                      className="text-xs font-sans leading-relaxed resize-y"
                      placeholder="Nhập nội dung chi tiết điều khoản..."
                    />

                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSaveCurrentTemplate()}
                        className="text-xs h-7 gap-1 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300"
                      >
                        <Save className="w-3 h-3" /> Lưu điều khoản {idx + 1}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}

              <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={openAddClauseDialog}
                  className="text-xs h-9 gap-1.5 border-dashed border-2 hover:border-primary hover:text-primary w-full sm:w-auto"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm Điều Khoản Tiếp Theo
                </Button>

                <Button
                  size="sm"
                  onClick={() => handleSaveCurrentTemplate()}
                  className="text-xs h-9 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1.5 shadow-md w-full sm:w-auto"
                >
                  <Save className="w-3.5 h-3.5" /> Lưu Toàn Bộ Mẫu Hợp Đồng (Ctrl+S)
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================= TAB 2: CĂN CỨ PHÁP LÝ & BIỂU PHÍ (FULL CRUD) ================= */}
        <TabsContent value="legal_fees" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Căn cứ pháp lý CRUD */}
            <Card className="md:col-span-2">
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Scale className="w-4 h-4 text-primary" /> Căn Cứ Pháp Lý Ban Hành Hợp Đồng
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Danh mục Luật, Thông tư, Quyết định làm cơ sở ký kết của mẫu này.
                    </CardDescription>
                  </div>

                  <Button
                    size="sm"
                    onClick={() => handleSaveCurrentTemplate()}
                    className="text-xs h-8 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" /> Lưu Căn Cứ & Biểu Phí
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  {currentConfig.legalBases.map((base, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-2 p-2.5 rounded-xl border bg-muted/20 text-xs text-foreground group hover:border-primary/40 transition-colors"
                    >
                      <span className="font-mono text-muted-foreground mt-0.5 font-bold">[{idx + 1}]</span>

                      {editingLegalBasisIdx === idx ? (
                        <div className="flex-1 flex gap-2">
                          <Input
                            value={editingLegalBasisText}
                            onChange={(e) => setEditingLegalBasisText(e.target.value)}
                            className="h-8 text-xs flex-1"
                            autoFocus
                          />
                          <Button
                            size="sm"
                            onClick={() => handleSaveEditLegalBasis(idx)}
                            className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700"
                          >
                            <Check className="w-3.5 h-3.5 mr-1" /> Lưu
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingLegalBasisIdx(null)}
                            className="h-8 text-xs"
                          >
                            Hủy
                          </Button>
                        </div>
                      ) : (
                        <span className="flex-1 leading-relaxed">{base}</span>
                      )}

                      {editingLegalBasisIdx !== idx && (
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={idx === 0}
                            onClick={() => handleMoveLegalBasis(idx, "up")}
                            className="h-6 w-6 text-muted-foreground hover:text-foreground disabled:opacity-30"
                            title="Lên trên"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={idx === currentConfig.legalBases.length - 1}
                            onClick={() => handleMoveLegalBasis(idx, "down")}
                            className="h-6 w-6 text-muted-foreground hover:text-foreground disabled:opacity-30"
                            title="Xuống dưới"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleStartEditLegalBasis(idx)}
                            className="h-6 w-6 text-blue-600 hover:bg-blue-50"
                            title="Sửa căn cứ"
                          >
                            <Edit2 className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveLegalBasis(idx)}
                            className="h-6 w-6 text-red-600 hover:bg-red-50"
                            title="Xóa căn cứ"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-2">
                  <Input
                    value={newLegalBasis}
                    onChange={(e) => setNewLegalBasis(e.target.value)}
                    placeholder="Nhập căn cứ pháp lý mới (VD: Căn cứ Nghị định số 96/2023/NĐ-CP...)"
                    className="h-9 text-xs"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddLegalBasis();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddLegalBasis}
                    className="h-9 text-xs gap-1 bg-blue-600 hover:bg-blue-700 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm Căn Cứ Mới
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Biểu phí theo chức danh nghề nghiệp CRUD */}
            <Card className="md:col-span-2">
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-primary" /> Biểu Phí Theo Chức Danh Nghề Nghiệp (Mẫu này)
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Quản lý các nhóm đối tượng và mức thu học phí áp dụng cho mẫu hợp đồng này.
                    </CardDescription>
                  </div>

                  <Button
                    size="sm"
                    onClick={openAddFeeDialog}
                    className="text-xs h-8 gap-1.5 bg-blue-600 hover:bg-blue-700 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm Chức Danh / Mức Thu Mới
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b bg-muted/60 font-semibold text-muted-foreground">
                        <th className="p-2.5">Chức danh / Nhóm đối tượng</th>
                        <th className="p-2.5">Mức học phí / tháng</th>
                        <th className="p-2.5">Ghi chú áp dụng</th>
                        <th className="p-2.5 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(currentConfig.feePolicies || []).map((policy) => (
                        <tr key={policy.id} className="hover:bg-muted/30 transition-colors">
                          <td className="p-2.5 font-bold text-foreground">{policy.professionName}</td>
                          <td className="p-2.5 font-mono font-bold text-emerald-600 text-sm">
                            {formatCurrencyVnd(policy.feePerMonth)}/tháng
                          </td>
                          <td className="p-2.5 text-muted-foreground">{policy.note || "—"}</td>
                          <td className="p-2.5 text-right space-x-1 whitespace-nowrap">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditFeeDialog(policy)}
                              className="h-7 w-7 text-blue-600 hover:bg-blue-50"
                              title="Sửa mức phí"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setFeeToDelete(policy)}
                              className="h-7 w-7 text-red-600 hover:bg-red-50"
                              title="Xóa mức phí"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Chính sách hủy & hoàn phí */}
            <Card className="md:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-primary" /> Chính Sách Hủy & Hoàn Phí (Điều 6)
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Số ngày báo trước nhập học (ngày)</Label>
                  <Input
                    type="number"
                    value={currentConfig.cancellationNoticeDays}
                    onChange={(e) =>
                      setCurrentConfig({
                        ...currentConfig,
                        cancellationNoticeDays: Number(e.target.value) || 0,
                      })
                    }
                    className="h-9 text-xs font-mono"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Thời hạn học viên cần nộp đơn rút hồ sơ trước ngày khai giảng.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Tỷ lệ hoàn trả học phí (%)</Label>
                  <Input
                    type="number"
                    value={currentConfig.cancellationRefundPercent}
                    onChange={(e) =>
                      setCurrentConfig({
                        ...currentConfig,
                        cancellationRefundPercent: Number(e.target.value) || 0,
                      })
                    }
                    className="h-9 text-xs font-mono"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Ví dụ: Điền 80 tức hoàn trả <strong>80% học phí đã đóng</strong> (giữ lại 20% chi phí quản lý).
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ================= TAB 3: BÊN ĐÀO TẠO & TÀI KHOẢN NGÂN HÀNG ================= */}
        <TabsContent value="party_a" className="space-y-4">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-primary" /> Thông Tin Cơ Sở Đào Tạo (Bên A) & Tài Khoản Ngân Hàng
                </CardTitle>
                <CardDescription className="text-xs">
                  Thiết lập thông tin đại diện pháp lý và số tài khoản nhận học phí của mẫu hợp đồng này.
                </CardDescription>
              </div>

              <Button
                size="sm"
                onClick={() => handleSaveCurrentTemplate()}
                className="text-xs h-8 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold shrink-0"
              >
                <Save className="w-3.5 h-3.5" /> Lưu Thông Tin Bên A
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Tên Đơn vị chủ quản</Label>
                  <Input
                    value={currentConfig.hospitalName}
                    onChange={(e) => setCurrentConfig({ ...currentConfig, hospitalName: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Tên Trung tâm Đào tạo</Label>
                  <Input
                    value={currentConfig.centerName}
                    onChange={(e) => setCurrentConfig({ ...currentConfig, centerName: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Họ tên Người Đại diện (Bên A)</Label>
                  <Input
                    value={currentConfig.hospitalRepName}
                    onChange={(e) => setCurrentConfig({ ...currentConfig, hospitalRepName: e.target.value })}
                    className="h-9 text-xs font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Chức vụ Người Đại diện</Label>
                  <Input
                    value={currentConfig.hospitalRepTitle}
                    onChange={(e) => setCurrentConfig({ ...currentConfig, hospitalRepTitle: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs font-semibold">Địa chỉ Bệnh viện / Trung tâm</Label>
                  <Input
                    value={currentConfig.hospitalAddress}
                    onChange={(e) => setCurrentConfig({ ...currentConfig, hospitalAddress: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Số điện thoại Hotline</Label>
                  <Input
                    value={currentConfig.hospitalPhone}
                    onChange={(e) => setCurrentConfig({ ...currentConfig, hospitalPhone: e.target.value })}
                    className="h-9 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Tiền tố Số Hợp đồng (Prefix)</Label>
                  <Input
                    value={currentConfig.contractNumberPrefix}
                    onChange={(e) => setCurrentConfig({ ...currentConfig, contractNumberPrefix: e.target.value })}
                    className="h-9 text-xs font-mono font-bold"
                    placeholder="HĐĐK-TTĐT&CĐT"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Ngân hàng thụ hưởng</Label>
                  <Input
                    value={currentConfig.bankName}
                    onChange={(e) => setCurrentConfig({ ...currentConfig, bankName: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Số tài khoản nhận học phí</Label>
                  <Input
                    value={currentConfig.bankAccount}
                    onChange={(e) => setCurrentConfig({ ...currentConfig, bankAccount: e.target.value })}
                    className="h-9 text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs font-semibold">Tên chủ tài khoản</Label>
                  <Input
                    value={currentConfig.accountHolder}
                    onChange={(e) => setCurrentConfig({ ...currentConfig, accountHolder: e.target.value })}
                    className="h-9 text-xs uppercase"
                  />
                </div>
              </div>

              <div className="pt-3 border-t flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-xs font-semibold">Yêu cầu ký Hợp đồng trước khi chuyển khoản</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Học viên bắt buộc phải ký xác nhận hợp đồng trước khi thực hiện chuyển tiền học phí.
                  </p>
                </div>
                <Switch
                  checked={currentConfig.requireContractBeforePayment}
                  onCheckedChange={(checked) =>
                    setCurrentConfig({ ...currentConfig, requireContractBeforePayment: checked })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================= TAB 4: XEM TRƯỚC BẢN IN A4 ================= */}
        <TabsContent value="preview" className="space-y-4">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Eye className="w-4 h-4 text-primary" /> Trực Quan Hóa Bản In Hợp Đồng A4:
                  </CardTitle>
                  <Badge variant="secondary" className="text-xs font-bold text-primary">
                    {currentConfig.name}
                  </Badge>
                </div>
                <CardDescription className="text-xs">
                  Bản mô phỏng chính xác hợp đồng mà học viên sẽ nhìn thấy và ký kết điện tử.
                </CardDescription>
              </div>
              <Button
                size="sm"
                onClick={() => window.print()}
                className="h-8 text-xs gap-1.5 bg-blue-600 hover:bg-blue-700"
              >
                <Printer className="w-3.5 h-3.5" /> In Thử Khổ A4
              </Button>
            </CardHeader>
            <CardContent className="bg-slate-100 dark:bg-slate-900/50 p-4 sm:p-8 rounded-xl">
              <ContractDocumentView
                config={currentConfig}
                contractData={sampleStudentData}
                isSigned={true}
                showActions={false}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================= TAB 5: SỔ QUẢN LÝ HỢP ĐỒNG ĐÃ KÝ ================= */}
        <TabsContent value="registry" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" /> Sổ Theo Dõi Hợp Đồng Đào Tạo Học Viên
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Danh mục tất cả các hợp đồng học viên đã ký kết điện tử khi đăng ký khóa học.
                  </CardDescription>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Tìm theo Tên, CCCD, Số HĐ..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-8 pl-8 text-xs"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {filteredContracts.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground border-2 border-dashed rounded-xl">
                  <FileSignature className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p className="text-sm font-medium">Chưa có hợp đồng nào được ký</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b bg-muted/60 font-semibold text-muted-foreground">
                        <th className="p-2.5">Mã hồ sơ / Số HĐ</th>
                        <th className="p-2.5">Học viên (Bên B)</th>
                        <th className="p-2.5">CCCD / SĐT</th>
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
                              {cnt.jobTitle || cnt.targetGroup}
                            </span>
                          </td>
                          <td className="p-2.5 font-mono">
                            <span className="block text-foreground">{cnt.citizenId || "—"}</span>
                            <span className="text-[10px] text-muted-foreground">{cnt.phone}</span>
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
                              onClick={() => setSelectedContractForView(cnt)}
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
        </TabsContent>
      </Tabs>

      {/* ================= STICKY BOTTOM SAVE ACTION BAR ================= */}
      {isDirty && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-6 py-3 rounded-2xl bg-slate-900 text-white shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Flame className="w-4 h-4 animate-bounce" />
            <span>Bạn có thay đổi chưa lưu trên mẫu "{currentConfig.name}"!</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCurrentConfig(JSON.parse(savedConfigSnapshot));
                toast.info("Đã hoàn tác thay đổi.");
              }}
              className="h-8 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600"
            >
              Hoàn tác
            </Button>

            <Button
              size="sm"
              onClick={() => handleSaveCurrentTemplate()}
              className="h-8 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 shadow-lg"
            >
              <Save className="w-3.5 h-3.5" /> Lưu Thay Đổi Ngay (Ctrl+S)
            </Button>
          </div>
        </div>
      )}

      {/* ================= MODAL: THÊM MẪU HỢP ĐỒNG MỚI ================= */}
      <Dialog open={isNewTemplateDialogOpen} onOpenChange={setIsNewTemplateDialogOpen}>
        <DialogContent className="w-full max-w-xl overflow-x-hidden p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Layers className="w-5 h-5 text-primary" />
              Thêm Mẫu Hợp Đồng Đào Tạo Mới
            </DialogTitle>
            <DialogDescription className="text-xs">
              Tạo mẫu hợp đồng chuyên biệt áp dụng cho từng đối tượng đào tạo (CME, Thực hành KBCB, 1816, Viện - Trường...).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2 min-w-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
              <div className="space-y-1 min-w-0">
                <Label className="text-xs font-semibold">Mã mẫu hợp đồng *</Label>
                <Input
                  value={newTemplateForm.code}
                  onChange={(e) => setNewTemplateForm({ ...newTemplateForm, code: e.target.value.toUpperCase() })}
                  placeholder="VD: HD-TH-KBCB"
                  className="h-8 text-xs font-mono uppercase w-full"
                />
              </div>

              <div className="space-y-1 min-w-0">
                <Label className="text-xs font-semibold">Loại hình đào tạo *</Label>
                <Select
                  value={newTemplateForm.category}
                  onValueChange={(val: ContractTypeCategory) =>
                    setNewTemplateForm({ ...newTemplateForm, category: val })
                  }
                >
                  <SelectTrigger className="h-8 text-xs w-full min-w-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-w-[calc(100vw-2rem)]">
                    <SelectItem value="CME_CONTINUOUS" className="text-xs">Đào tạo liên tục (CME)</SelectItem>
                    <SelectItem value="PRACTICE_GPHN" className="text-xs">Thực hành KBCB cấp GPHN</SelectItem>
                    <SelectItem value="TECH_TRANSFER_1816" className="text-xs">Chuyển giao kỹ thuật 1816</SelectItem>
                    <SelectItem value="HOSPITAL_UNIVERSITY" className="text-xs">Hợp tác Viện – Trường</SelectItem>
                    <SelectItem value="CUSTOM_ON_DEMAND" className="text-xs">Đào tạo theo yêu cầu</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1 min-w-0">
              <Label className="text-xs font-semibold">Tên mẫu hợp đồng *</Label>
              <Input
                value={newTemplateForm.name}
                onChange={(e) => setNewTemplateForm({ ...newTemplateForm, name: e.target.value })}
                placeholder="VD: Hợp đồng Thực hành khám bệnh, chữa bệnh 12 tháng"
                className="h-8 text-xs font-semibold w-full"
              />
            </div>

            <div className="space-y-1 min-w-0">
              <Label className="text-xs font-semibold">Khởi tạo dữ liệu dựa trên mẫu có sẵn</Label>
              <Select
                value={newTemplateForm.cloneFromId}
                onValueChange={(val) => setNewTemplateForm({ ...newTemplateForm, cloneFromId: val })}
              >
                <SelectTrigger className="h-8 text-xs w-full min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-w-[calc(100vw-2rem)]">
                  {templates.map((tpl) => (
                    <SelectItem key={tpl.id} value={tpl.id} className="text-xs">
                      Sao chép từ: {tpl.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1 min-w-0">
              <Label className="text-xs font-semibold">Mô tả mục đích áp dụng</Label>
              <Textarea
                rows={2}
                value={newTemplateForm.description}
                onChange={(e) => setNewTemplateForm({ ...newTemplateForm, description: e.target.value })}
                placeholder="Mô tả phạm vi áp dụng của mẫu hợp đồng này..."
                className="text-xs font-sans w-full resize-y"
              />
            </div>
          </div>

          <DialogFooter className="flex flex-row justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setIsNewTemplateDialogOpen(false)} className="text-xs">
              Hủy
            </Button>
            <Button size="sm" onClick={handleCreateTemplate} className="text-xs bg-blue-600 hover:bg-blue-700 gap-1.5 font-bold shrink-0">
              <Plus className="w-3.5 h-3.5" /> Tạo & Bắt Đầu Soạn Thảo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= MODAL: THÊM / SỬA ĐIỀU KHOẢN HỢP ĐỒNG ================= */}
      <Dialog open={isClauseDialogOpen} onOpenChange={setIsClauseDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              {editingClauseId ? "Chỉnh Sửa Điều Khoản Hợp Đồng" : "Thêm Điều Khoản Mới Vào Hợp Đồng"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Thiết lập tiêu đề và nội dung điều khoản áp dụng cho mẫu "{currentConfig.name}".
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Tiêu đề điều khoản *</Label>
              <Input
                value={clauseForm.title}
                onChange={(e) => setClauseForm({ ...clauseForm, title: e.target.value })}
                placeholder="VD: Điều 9. Cam kết bảo mật thông tin và trách nhiệm vật chất"
                className="h-9 text-xs font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Nội dung chi tiết điều khoản *</Label>
                <span className="text-[11px] text-muted-foreground">Có thể dùng các mã thẻ biến số</span>
              </div>
              <Textarea
                rows={8}
                value={clauseForm.content}
                onChange={(e) => setClauseForm({ ...clauseForm, content: e.target.value })}
                placeholder="Nhập nội dung các điểm, khoản trong điều khoản này..."
                className="text-xs font-sans leading-relaxed resize-y"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/20">
              <div className="space-y-0.5">
                <Label className="text-xs font-semibold">Kích hoạt điều khoản này</Label>
                <p className="text-[11px] text-muted-foreground">
                  Nếu tắt, điều khoản sẽ tạm thời không xuất hiện trong văn bản hợp đồng của học viên.
                </p>
              </div>
              <Switch
                checked={clauseForm.isEnabled}
                onCheckedChange={(checked) => setClauseForm({ ...clauseForm, isEnabled: checked })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setIsClauseDialogOpen(false)} className="text-xs">
              Hủy bỏ
            </Button>
            <Button size="sm" onClick={handleSaveClause} className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1">
              <Save className="w-3.5 h-3.5" />
              {editingClauseId ? "Cập Nhật & Lưu Ngay" : "Thêm & Lưu Ngay"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= MODAL: THÊM / SỬA CHỨC DANH & BIỂU PHÍ ================= */}
      <Dialog open={isFeeDialogOpen} onOpenChange={setIsFeeDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              {editingFeeId ? "Sửa Mức Thu Học Phí Chức Danh" : "Thêm Chức Danh & Mức Thu Mới"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Cấu hình mức học phí hàng tháng áp dụng cho từng đối tượng trong mẫu này.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Tên chức danh / Nhóm đối tượng *</Label>
              <Input
                value={feeForm.professionName}
                onChange={(e) => setFeeForm({ ...feeForm, professionName: e.target.value })}
                placeholder="VD: Bác sĩ thực hành KBCB 12 tháng"
                className="h-8 text-xs font-semibold"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Mức học phí (đồng/tháng) *</Label>
              <Input
                type="number"
                value={feeForm.feePerMonth}
                onChange={(e) => setFeeForm({ ...feeForm, feePerMonth: Number(e.target.value) || 0 })}
                className="h-8 text-xs font-mono font-bold"
              />
              <p className="text-[11px] text-emerald-600 font-semibold">
                = {formatCurrencyVnd(feeForm.feePerMonth)}/tháng
              </p>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Ghi chú áp dụng</Label>
              <Input
                value={feeForm.note}
                onChange={(e) => setFeeForm({ ...feeForm, note: e.target.value })}
                placeholder="VD: Theo Luật KBCB 2023 & NĐ 96/2023/NĐ-CP"
                className="h-8 text-xs"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setIsFeeDialogOpen(false)} className="text-xs">
              Hủy
            </Button>
            <Button size="sm" onClick={handleSaveFeePolicy} className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1">
              <Save className="w-3.5 h-3.5" /> Lưu Mức Thu Ngay
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= MODAL: XEM CHI TIẾT HỢP ĐỒNG ĐÃ KÝ ================= */}
      <Dialog
        open={!!selectedContractForView}
        onOpenChange={(open) => !open && setSelectedContractForView(null)}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-4 sm:p-8">
          <DialogHeader className="print:hidden">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-primary" />
              Chi Tiết Hợp Đồng: {selectedContractForView?.studentName}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Mã hồ sơ: {selectedContractForView?.applicationCode} • Số HĐ:{" "}
              {selectedContractForView?.contractNumber} • Mẫu: {selectedContractForView?.templateName}
            </DialogDescription>
          </DialogHeader>

          {selectedContractForView && (
            <div className="py-2">
              <ContractDocumentView
                config={currentConfig}
                contractData={{
                  contractNumber: selectedContractForView.contractNumber,
                  studentName: selectedContractForView.studentName,
                  studentDob: selectedContractForView.studentDob,
                  citizenId: selectedContractForView.citizenId,
                  citizenIssuedOn: selectedContractForView.citizenIssuedOn,
                  citizenIssuedAt: selectedContractForView.citizenIssuedAt,
                  jobTitle: selectedContractForView.jobTitle,
                  specialty: selectedContractForView.specialty,
                  organization: selectedContractForView.organization,
                  address: selectedContractForView.address,
                  phone: selectedContractForView.phone,
                  email: selectedContractForView.email,
                  targetGroup: selectedContractForView.targetGroup,
                  className: selectedContractForView.className,
                  classCode: selectedContractForView.classCode,
                  durationMonths: selectedContractForView.durationMonths,
                  startDate: selectedContractForView.startDate,
                  endDate: selectedContractForView.endDate,
                  tuitionFee: selectedContractForView.tuitionFee,
                  tuitionFeeInWords: selectedContractForView.tuitionFeeInWords,
                  signatureDataUrl: selectedContractForView.signatureDataUrl,
                  signedAt: selectedContractForView.signedAt,
                }}
                isSigned={true}
                showActions={true}
              />
            </div>
          )}

          <DialogFooter className="print:hidden">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedContractForView(null)}
              className="text-xs"
            >
              Đóng
            </Button>
            <Button
              size="sm"
              onClick={() => window.print()}
              className="text-xs gap-1.5 bg-blue-600 hover:bg-blue-700"
            >
              <Printer className="w-3.5 h-3.5" /> In Hợp Đồng Này
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= ALERT DIALOG: XÓA MẪU HỢP ĐỒNG ================= */}
      <AlertDialog open={!!templateToDelete} onOpenChange={(open) => !open && setTemplateToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-sm font-bold flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-4 h-4" /> Xác nhận xóa mẫu hợp đồng
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Bạn có chắc chắn muốn xóa mẫu <strong>"{templateToDelete?.name}"</strong> ({templateToDelete?.code})?
              Thao tác này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => templateToDelete && handleDeleteTemplate(templateToDelete)}
              className="text-xs bg-destructive hover:bg-destructive/90"
            >
              Xác Nhận Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ================= ALERT DIALOG: XÓA ĐIỀU KHOẢN ================= */}
      <AlertDialog open={!!clauseToDelete} onOpenChange={(open) => !open && setClauseToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-sm font-bold flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-4 h-4" /> Xác nhận xóa điều khoản
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Bạn có chắc chắn muốn xóa <strong>"{clauseToDelete?.title}"</strong> khỏi mẫu hợp đồng này?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => clauseToDelete && handleDeleteClause(clauseToDelete)}
              className="text-xs bg-destructive hover:bg-destructive/90"
            >
              Xác Nhận Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ================= ALERT DIALOG: XÓA MỨC THU ================= */}
      <AlertDialog open={!!feeToDelete} onOpenChange={(open) => !open && setFeeToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-sm font-bold flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-4 h-4" /> Xác nhận xóa mức học phí
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Bạn có chắc chắn muốn xóa mức thu của chức danh <strong>"{feeToDelete?.professionName}"</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => feeToDelete && handleDeleteFeePolicy(feeToDelete)}
              className="text-xs bg-destructive hover:bg-destructive/90"
            >
              Xác Nhận Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ================= ALERT DIALOG: XÓA HỢP ĐỒNG ĐÃ KÝ ================= */}
      <AlertDialog
        open={!!contractToDelete}
        onOpenChange={(open) => !open && setContractToDelete(null)}
      >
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
              onClick={() => contractToDelete && handleDeleteSignedContract(contractToDelete)}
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
