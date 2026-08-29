import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Printer, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CertRow } from "@/features/training/use-training";
import { useDefaultCertTemplate } from "@/features/training/use-cert-templates";
import { generateBulkCertificateWindow } from "./certificate-html";

export function BulkCertificatePrintDialog({
  open,
  onOpenChange,
  rows,
  tenantName,
  tenantId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  rows: CertRow[];
  tenantName?: string;
  tenantId?: string | null;
}) {
  const tpl = useDefaultCertTemplate(tenantId ?? null);
  const [classCode, setClassCode] = useState<string>("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const classes = useMemo(() => {
    const m = new Map<string, { code: string; name: string; count: number }>();
    for (const r of rows) {
      if (r.status !== "ISSUED") continue;
      const c = m.get(r.class_code);
      if (c) c.count++;
      else m.set(r.class_code, { code: r.class_code, name: r.class_name, count: 1 });
    }
    return Array.from(m.values()).sort((a, b) => a.code.localeCompare(b.code));
  }, [rows]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (r.status !== "ISSUED") return false;
      if (classCode && r.class_code !== classCode) return false;
      if (s && ![r.code, r.student_name, r.student_code].some((v) => v.toLowerCase().includes(s)))
        return false;
      return true;
    });
  }, [rows, classCode, search]);

  const allSelected = filtered.length > 0 && filtered.every((r) => selected.has(r.id));
  const toggleAll = () => {
    const next = new Set(selected);
    if (allSelected) filtered.forEach((r) => next.delete(r.id));
    else filtered.forEach((r) => next.add(r.id));
    setSelected(next);
  };
  const toggleOne = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const chosen = useMemo(() => rows.filter((r) => selected.has(r.id)), [rows, selected]);

  const doPrint = async () => {
    if (chosen.length === 0) {
      toast.warning("Chọn ít nhất 1 chứng nhận");
      return;
    }
    setBusy(true);
    try {
      await generateBulkCertificateWindow(
        chosen,
        tenantName,
        window.location.origin,
        tpl.data ?? null,
      );
      toast.success(`Đã mở ${chosen.length} chứng nhận để in / xuất PDF`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setClassCode("");
    setSearch("");
    setSelected(new Set());
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>In / Xuất PDF hàng loạt</DialogTitle>
          <DialogDescription>
            Chọn lớp, chọn học viên và mở cửa sổ in — mỗi chứng nhận nằm trên 1 trang A4 ngang.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label>Lớp</Label>
            <Select
              value={classCode || "__all"}
              onValueChange={(v) => {
                setClassCode(v === "__all" ? "" : v);
                setSelected(new Set());
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Tất cả lớp" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">
                  Tất cả lớp ({rows.filter((r) => r.status === "ISSUED").length})
                </SelectItem>
                {classes.map((c) => (
                  <SelectItem key={c.code} value={c.code}>
                    {c.code} — {c.name} ({c.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Tìm học viên</Label>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tên / mã học viên / mã chứng nhận"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <Checkbox checked={allSelected} onCheckedChange={toggleAll} id="chk-all" />
            <Label htmlFor="chk-all" className="cursor-pointer">
              Chọn tất cả ({filtered.length})
            </Label>
          </div>
          <Badge variant="secondary">Đã chọn: {selected.size}</Badge>
        </div>

        <div className="border rounded-md max-h-[45vh] overflow-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground sticky top-0">
              <tr>
                <th className="w-10 px-2 py-2"></th>
                <th className="text-left px-3 py-2">Mã CN</th>
                <th className="text-left px-3 py-2">Học viên</th>
                <th className="text-left px-3 py-2">Lớp</th>
                <th className="text-left px-3 py-2">Cấp</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-border hover:bg-muted/30 cursor-pointer"
                  onClick={() => toggleOne(r.id)}
                >
                  <td className="px-2 py-2">
                    <Checkbox
                      checked={selected.has(r.id)}
                      onCheckedChange={() => toggleOne(r.id)}
                    />
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{r.code}</td>
                  <td className="px-3 py-2">
                    <span className="font-mono text-xs">{r.student_code}</span> · {r.student_name}
                  </td>
                  <td className="px-3 py-2">
                    <span className="font-mono text-xs">{r.class_code}</span>
                  </td>
                  <td className="px-3 py-2">{new Date(r.issued_at).toLocaleDateString("vi-VN")}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-6 text-muted-foreground">
                    Không có chứng nhận phù hợp
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          <Button onClick={doPrint} disabled={busy || selected.size === 0}>
            {busy ? (
              <Loader2 className="size-4 mr-1 animate-spin" />
            ) : (
              <Printer className="size-4 mr-1" />
            )}
            In / PDF ({selected.size})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
