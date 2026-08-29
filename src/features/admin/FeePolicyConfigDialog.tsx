import { useEffect, useState } from "react";
import {
  Calculator,
  Check,
  Edit2,
  Plus,
  RotateCcw,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { formatCurrencyVnd } from "@/features/registration/format";

export type FeePolicyTier = {
  id: string;
  name: string;
  ratePerMonth: number;
  color: "blue" | "emerald" | "amber" | "purple" | "rose" | "indigo";
  durations: number[]; // e.g. [1, 3, 6, 9, 12]
  description?: string;
};

export const DEFAULT_FEE_TIERS: FeePolicyTier[] = [
  {
    id: "tier-doctor",
    name: "Bác sĩ / Dược sĩ ĐH",
    ratePerMonth: 3000000,
    color: "blue",
    durations: [3, 6, 9, 12],
    description: "Áp dụng cho Bác sĩ Đa khoa, Bác sĩ Chuyên khoa, Dược sĩ đại học",
  },
  {
    id: "tier-nurse",
    name: "Điều dưỡng / Y sĩ / KTV",
    ratePerMonth: 2000000,
    color: "emerald",
    durations: [1, 3, 6, 9],
    description: "Áp dụng cho Điều dưỡng, Y sĩ, Kỹ thuật viên, Hộ sinh, KTV xét nghiệm",
  },
  {
    id: "tier-student",
    name: "Sinh viên Y Dược / Học viên nội trú",
    ratePerMonth: 1500000,
    color: "amber",
    durations: [1, 2, 3, 6],
    description: "Chính sách hỗ trợ sinh viên năm cuối và học viên thực tập",
  },
  {
    id: "tier-custom",
    name: "Đào tạo Chuyên sâu / Theo yêu cầu",
    ratePerMonth: 5000000,
    color: "purple",
    durations: [1, 2, 3, 6],
    description: "Chương trình huấn luyện 1 kèm 1 hoặc chuyển giao kỹ thuật cao",
  },
];

const STORAGE_KEY = "training_fee_policy_tiers_v1";

export function getFeePolicyTiers(): FeePolicyTier[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FEE_TIERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_FEE_TIERS;
  } catch {
    return DEFAULT_FEE_TIERS;
  }
}

export function saveFeePolicyTiers(tiers: FeePolicyTier[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tiers));
  window.dispatchEvent(new Event("training_fee_policy_updated"));
}

export function useFeePolicyTiers() {
  const [tiers, setTiers] = useState<FeePolicyTier[]>(getFeePolicyTiers);

  useEffect(() => {
    const handler = () => setTiers(getFeePolicyTiers());
    window.addEventListener("training_fee_policy_updated", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("training_fee_policy_updated", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  return { tiers, setTiers: (newTiers: FeePolicyTier[]) => saveFeePolicyTiers(newTiers) };
}

const COLOR_CLASSES: Record<FeePolicyTier["color"], { badge: string; text: string; bg: string }> = {
  blue: { badge: "bg-blue-500/10 text-blue-600 border-blue-500/30", text: "text-blue-600", bg: "bg-blue-50" },
  emerald: { badge: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30", text: "text-emerald-600", bg: "bg-emerald-50" },
  amber: { badge: "bg-amber-500/10 text-amber-600 border-amber-500/30", text: "text-amber-600", bg: "bg-amber-50" },
  purple: { badge: "bg-purple-500/10 text-purple-600 border-purple-500/30", text: "text-purple-600", bg: "bg-purple-50" },
  rose: { badge: "bg-rose-500/10 text-rose-600 border-rose-500/30", text: "text-rose-600", bg: "bg-rose-50" },
  indigo: { badge: "bg-indigo-500/10 text-indigo-600 border-indigo-500/30", text: "text-indigo-600", bg: "bg-indigo-50" },
};

export function FeePolicyConfigDialog({ trigger }: { trigger?: React.ReactNode }) {
  const { tiers, setTiers } = useFeePolicyTiers();
  const [open, setOpen] = useState(false);

  // Sub-dialog state for Add / Edit
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<FeePolicyTier | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [ratePerMonth, setRatePerMonth] = useState("3000000");
  const [durationsStr, setDurationsStr] = useState("1, 3, 6, 9, 12");
  const [color, setColor] = useState<FeePolicyTier["color"]>("blue");
  const [description, setDescription] = useState("");

  // Calculator state
  const [calcTierId, setCalcTierId] = useState<string>(tiers[0]?.id ?? "");
  const [calcMonths, setCalcMonths] = useState<number>(6);

  const openAddForm = () => {
    setEditingTier(null);
    setName("");
    setRatePerMonth("2500000");
    setDurationsStr("1, 3, 6, 9, 12");
    setColor("blue");
    setDescription("");
    setIsFormOpen(true);
  };

  const openEditForm = (tier: FeePolicyTier) => {
    setEditingTier(tier);
    setName(tier.name);
    setRatePerMonth(String(tier.ratePerMonth));
    setDurationsStr(tier.durations.join(", "));
    setColor(tier.color);
    setDescription(tier.description ?? "");
    setIsFormOpen(true);
  };

  const handleSaveTier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Vui lòng nhập tên nhóm đối tượng");
      return;
    }
    const rate = Number(ratePerMonth.replace(/[^\d]/g, "")) || 0;
    if (rate <= 0) {
      toast.error("Vui lòng nhập đơn giá tháng hợp lệ");
      return;
    }
    const durations = durationsStr
      .split(/[,;\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => !isNaN(n) && n > 0);

    const updatedTiers = [...tiers];
    if (editingTier) {
      const idx = updatedTiers.findIndex((t) => t.id === editingTier.id);
      if (idx >= 0) {
        updatedTiers[idx] = {
          ...updatedTiers[idx],
          name: name.trim(),
          ratePerMonth: rate,
          color,
          durations: durations.length > 0 ? durations : [1, 3, 6, 9],
          description: description.trim() || undefined,
        };
      }
      toast.success(`Đã cập nhật biểu phí cho ${name}`);
    } else {
      const newTier: FeePolicyTier = {
        id: `tier-${Date.now()}`,
        name: name.trim(),
        ratePerMonth: rate,
        color,
        durations: durations.length > 0 ? durations : [1, 3, 6, 9, 12],
        description: description.trim() || undefined,
      };
      updatedTiers.push(newTier);
      toast.success(`Đã thêm nhóm biểu phí mới: ${name}`);
    }

    setTiers(updatedTiers);
    setIsFormOpen(false);
  };

  const handleDeleteTier = (id: string, tierName: string) => {
    if (tiers.length <= 1) {
      toast.error("Hệ thống cần ít nhất 1 biểu phí cấu hình");
      return;
    }
    const filtered = tiers.filter((t) => t.id !== id);
    setTiers(filtered);
    toast.success(`Đã xóa biểu phí: ${tierName}`);
  };

  const handleResetDefaults = () => {
    setTiers(DEFAULT_FEE_TIERS);
    toast.success("Đã khôi phục biểu phí chuẩn mặc định!");
  };

  const activeCalcTier = tiers.find((t) => t.id === calcTierId) ?? tiers[0];
  const calculatedFee = (activeCalcTier?.ratePerMonth ?? 0) * (calcMonths || 0);

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          {trigger ? (
            trigger
          ) : (
            <Button variant="outline" size="sm" className="gap-1.5 h-8 text-xs font-semibold">
              <Settings2 className="size-3.5 text-primary" />
              Cấu hình biểu phí đào tạo
            </Button>
          )}
        </DialogTrigger>

        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-primary/10 p-2 text-primary">
                <Settings2 className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base sm:text-lg">
                  Quản lý Biểu phí Đào tạo theo Nhóm Đối tượng
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Thiết lập đơn giá học phí hàng tháng theo chức danh chuyên môn (Bác sĩ, Dược sĩ, Điều dưỡng, Kỹ thuật viên...) và các khung thời lượng đào tạo liên tục.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-6 py-2">
            {/* Danh sách các nhóm biểu phí hiện hành */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Danh sách mức biểu phí hiện hành ({tiers.length})
                </span>
                <Button
                  size="sm"
                  onClick={openAddForm}
                  className="h-8 gap-1.5 text-xs font-semibold bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"
                >
                  <Plus className="size-4" /> Thêm mức biểu phí mới
                </Button>
              </div>

              <div className="grid gap-3">
                {tiers.map((t) => {
                  const style = COLOR_CLASSES[t.color] || COLOR_CLASSES.blue;
                  return (
                    <div
                      key={t.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 shadow-xs transition-all hover:border-primary/40"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className={`${style.badge} font-semibold text-xs`}>
                            {t.name}
                          </Badge>
                          <span className="text-xs font-bold text-foreground">
                            Đơn giá: {formatCurrencyVnd(t.ratePerMonth)} / tháng
                          </span>
                        </div>
                        {t.description && (
                          <p className="text-[11px] text-muted-foreground">{t.description}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground pt-0.5">
                          <span className="font-medium text-foreground">Mốc đào tạo:</span>
                          {t.durations.map((d) => (
                            <span
                              key={d}
                              className="rounded bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] border"
                            >
                              {d < 10 ? `0${d}` : d} tháng ={" "}
                              <strong className="text-foreground">
                                {formatCurrencyVnd(t.ratePerMonth * d)}
                              </strong>
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1 text-xs border-border hover:bg-accent"
                          onClick={() => openEditForm(t)}
                        >
                          <Edit2 className="size-3.5 text-primary" /> Sửa
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1 text-xs text-destructive border-destructive/30 bg-destructive/5 hover:bg-destructive/10"
                          onClick={() => handleDeleteTier(t.id, t.name)}
                        >
                          <Trash2 className="size-3.5" /> Xóa
                        </Button>
                      </div>
                    </div>
                  );
                })}

                {/* Dòng thêm nhanh ở cuối danh sách */}
                <button
                  type="button"
                  onClick={openAddForm}
                  className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 py-3 text-xs font-semibold text-primary transition-all hover:bg-primary/10 hover:border-primary/60 cursor-pointer"
                >
                  <Plus className="size-4" /> Thêm nhóm đối tượng / mức biểu phí mới
                </button>
              </div>
            </div>

            {/* Máy tính học phí nhanh */}
            <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
                <Calculator className="size-4 text-primary" />
                Công cụ tính học phí nhanh theo biểu phí
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground font-medium block">
                    Chọn nhóm đối tượng:
                  </label>
                  <select
                    value={calcTierId}
                    onChange={(e) => setCalcTierId(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs focus:outline-hidden focus:ring-1 focus:ring-ring"
                  >
                    {tiers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({formatCurrencyVnd(t.ratePerMonth)}/tháng)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground font-medium block">
                    Thời lượng khóa học (Số tháng):
                  </label>
                  <select
                    value={calcMonths}
                    onChange={(e) => setCalcMonths(Number(e.target.value))}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs font-mono focus:outline-hidden focus:ring-1 focus:ring-ring"
                  >
                    {[1, 2, 3, 4, 5, 6, 9, 12, 18, 24].map((m) => (
                      <option key={m} value={m}>
                        {m < 10 ? `0${m}` : m} tháng
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-lg border border-primary/30 bg-primary/10 p-2.5 flex flex-col justify-center">
                  <span className="text-[11px] text-muted-foreground">Tổng học phí tự động:</span>
                  <span className="text-base font-bold text-primary font-mono">
                    {formatCurrencyVnd(calculatedFee)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    ({formatCurrencyVnd(activeCalcTier?.ratePerMonth ?? 0)} × {calcMonths} tháng)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="flex flex-wrap justify-between gap-2 border-t pt-3 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetDefaults}
              className="text-xs text-muted-foreground hover:text-foreground gap-1.5"
            >
              <RotateCcw className="size-3.5" />
              Khôi phục chuẩn mặc định (BV TW Cần Thơ)
            </Button>

            <Button size="sm" onClick={() => setOpen(false)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Thêm / Chỉnh sửa Nhóm Biểu phí */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-primary/10 p-2 text-primary">
                <Edit2 className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold">
                  {editingTier ? "Chỉnh sửa nhóm biểu phí đối tượng" : "Thêm mới nhóm biểu phí đối tượng"}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Thiết lập tên đối tượng, đơn giá hàng tháng và các mốc thời gian đào tạo.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSaveTier} className="space-y-4 py-2">
            {/* Gợi ý mẫu nhanh */}
            {!editingTier && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground border-b pb-3">
                <span className="text-[11px] font-semibold text-foreground">Gợi ý mẫu nhanh:</span>
                {[
                  { label: "Bác sĩ CKI / CKII (3.5tr)", n: "Bác sĩ Chuyên khoa I / II", r: 3500000, c: "blue" as const, d: "6, 9, 12" },
                  { label: "Kỹ thuật viên can thiệp (2.5tr)", n: "Kỹ thuật viên Chuyên sâu", r: 2500000, c: "purple" as const, d: "3, 6, 9" },
                  { label: "Cán bộ y tế ngoại tỉnh (3tr)", n: "Cán bộ Y tế Cơ sở Ngoại tỉnh", r: 3000000, c: "indigo" as const, d: "1, 3, 6" },
                  { label: "Sinh viên / Thực tập (1.5tr)", n: "Sinh viên Y Dược Thực tập", r: 1500000, c: "amber" as const, d: "1, 2, 3, 6" },
                ].map((p) => (
                  <button
                    type="button"
                    key={p.label}
                    onClick={() => {
                      setName(p.n);
                      setRatePerMonth(String(p.r));
                      setColor(p.c);
                      setDurationsStr(p.d);
                    }}
                    className="rounded-md border bg-muted/40 px-2 py-0.5 text-[11px] hover:border-primary hover:text-primary transition-colors cursor-pointer"
                  >
                    + {p.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="fp-modal-name" className="text-xs font-semibold">
                  Tên nhóm đối tượng *
                </Label>
                <Input
                  id="fp-modal-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Bác sĩ chuyên khoa, Điều dưỡng, Học viên ngoại viện..."
                  className="h-9 text-xs"
                  required
                  autoFocus
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="fp-modal-rate" className="text-xs font-semibold">
                  Đơn giá đào tạo theo tháng (VNĐ) *
                </Label>
                <Input
                  id="fp-modal-rate"
                  type="number"
                  value={ratePerMonth}
                  onChange={(e) => setRatePerMonth(e.target.value)}
                  placeholder="VD: 3000000"
                  className="h-9 text-xs font-mono"
                  required
                />
                <span className="text-[11px] text-muted-foreground block font-medium">
                  = {formatCurrencyVnd(Number(ratePerMonth) || 0)} / tháng
                </span>
              </div>

              <div className="space-y-1">
                <Label htmlFor="fp-modal-durations" className="text-xs font-semibold">
                  Các mốc đào tạo (tháng, cách nhau dấu phẩy) *
                </Label>
                <Input
                  id="fp-modal-durations"
                  value={durationsStr}
                  onChange={(e) => setDurationsStr(e.target.value)}
                  placeholder="VD: 1, 3, 6, 9, 12"
                  className="h-9 text-xs font-mono"
                  required
                />
                <div className="flex flex-wrap gap-1 pt-1">
                  {[1, 2, 3, 6, 9, 12, 18, 24].map((m) => {
                    const cur = durationsStr.split(/[,;\s]+/).map(Number);
                    const active = cur.includes(m);
                    return (
                      <button
                        type="button"
                        key={m}
                        onClick={() => {
                          let next: number[];
                          if (active) {
                            next = cur.filter((x) => x !== m);
                          } else {
                            next = [...cur.filter(Boolean), m].sort((a, b) => a - b);
                          }
                          setDurationsStr(next.join(", "));
                        }}
                        className={`rounded px-1.5 py-0.5 text-[10px] border font-mono cursor-pointer transition-colors ${
                          active ? "bg-primary text-primary-foreground font-bold" : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {m}T
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="fp-modal-desc" className="text-xs font-semibold">
                  Mô tả / Đối tượng chi tiết áp dụng
                </Label>
                <Input
                  id="fp-modal-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="VD: Áp dụng cho các lớp thực hành can thiệp chuyên khoa sâu"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-semibold">Màu hiển thị phân loại</Label>
                <div className="flex flex-wrap gap-2">
                  {(["blue", "emerald", "amber", "purple", "rose", "indigo"] as const).map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setColor(c)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs border font-medium transition-all cursor-pointer ${
                        COLOR_CLASSES[c].badge
                      } ${color === c ? "ring-2 ring-primary ring-offset-1 font-bold" : "opacity-70 hover:opacity-100"}`}
                    >
                      {color === c && <Check className="size-3" />}
                      {c.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsFormOpen(false)}>
                Hủy bỏ
              </Button>
              <Button type="submit" size="sm" className="gap-1.5 bg-primary text-primary-foreground font-semibold">
                <Check className="size-3.5" />
                {editingTier ? "Lưu thay đổi biểu phí" : "Thêm nhóm biểu phí"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
