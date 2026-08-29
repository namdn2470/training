import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  useAdminTenants,
  useAdminFacilities,
  useAdminDepartments,
  useAdminMemberships,
  type DepartmentRow,
  type FacilityRow,
} from "@/features/organization/use-admin-organization";
import { useAdminUsers } from "@/features/identity/use-admin-users";

type Format = "csv" | "pdf";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function toCsv(headers: string[], rows: (string | number | null | undefined)[][]) {
  const lines = [headers.join(",")];
  for (const r of rows) lines.push(r.map(csvEscape).join(","));
  return "\uFEFF" + lines.join("\r\n");
}

export function ExportOrganizationDialog() {
  const [open, setOpen] = useState(false);
  const [includeStructure, setIncludeStructure] = useState(true);
  const [includeMemberships, setIncludeMemberships] = useState(true);

  const { data: tenants = [] } = useAdminTenants();
  const { data: facilities = [] } = useAdminFacilities(null);
  const { data: departments = [] } = useAdminDepartments(null, null);
  const { data: memberships = [] } = useAdminMemberships({});
  const { data: users = [] } = useAdminUsers();

  const maps = useMemo(() => {
    const tenantMap = new Map(tenants.map((t) => [t.id, t]));
    const facMap = new Map(facilities.map((f) => [f.id, f]));
    const depMap = new Map(departments.map((d) => [d.id, d]));
    const userMap = new Map(users.map((u) => [u.id, u]));
    return { tenantMap, facMap, depMap, userMap };
  }, [tenants, facilities, departments, users]);

  const structureRows = useMemo(() => {
    const rows: (string | number | null)[][] = [];
    const depsByFac = new Map<string, DepartmentRow[]>();
    for (const d of departments) {
      const arr = depsByFac.get(d.facility_id) ?? [];
      arr.push(d);
      depsByFac.set(d.facility_id, arr);
    }
    const facsByTenant = new Map<string, FacilityRow[]>();
    for (const f of facilities) {
      const arr = facsByTenant.get(f.tenant_id) ?? [];
      arr.push(f);
      facsByTenant.set(f.tenant_id, arr);
    }
    const walkDept = (facId: string, parent: string | null, depth: number) => {
      const kids = (depsByFac.get(facId) ?? [])
        .filter((d) => d.parent_department_id === parent)
        .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
      for (const d of kids) {
        rows.push([
          depth,
          "Khoa/Phòng",
          d.code ?? "",
          d.name,
          parent ? (maps.depMap.get(parent)?.name ?? "") : (maps.facMap.get(facId)?.name ?? ""),
          maps.tenantMap.get(d.tenant_id)?.name ?? "",
          d.status,
        ]);
        walkDept(facId, d.id, depth + 1);
      }
    };
    for (const t of tenants.slice().sort((a, b) => a.name.localeCompare(b.name))) {
      rows.push([0, "Tenant", t.code ?? "", t.name, "", "", t.status]);
      const facs = (facsByTenant.get(t.id) ?? [])
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name));
      for (const f of facs) {
        rows.push([1, "Cơ sở", f.code ?? "", f.name, t.name, t.name, f.status]);
        walkDept(f.id, null, 2);
      }
    }
    return rows;
  }, [tenants, facilities, departments, maps]);

  const membershipRows = useMemo(() => {
    return memberships.map((m) => {
      const u = maps.userMap.get(m.user_id);
      return [
        u?.display_name ?? m.user_id,
        u?.email_normalized ?? "",
        maps.tenantMap.get(m.tenant_id)?.name ?? "",
        m.facility_id ? (maps.facMap.get(m.facility_id)?.name ?? "") : "",
        m.department_id ? (maps.depMap.get(m.department_id)?.name ?? "") : "",
        m.membership_type,
        m.is_primary ? "Có" : "",
        m.status,
        m.valid_from ?? "",
        m.valid_to ?? "",
      ];
    });
  }, [memberships, maps]);

  const doExport = (format: Format) => {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    if (format === "csv") {
      if (includeStructure) {
        const csv = toCsv(
          ["Cấp", "Loại", "Mã", "Tên", "Cha trực tiếp", "Tenant", "Trạng thái"],
          structureRows,
        );
        downloadBlob(
          new Blob([csv], { type: "text/csv;charset=utf-8" }),
          `cau-truc-don-vi-${stamp}.csv`,
        );
      }
      if (includeMemberships) {
        const csv = toCsv(
          [
            "Người dùng",
            "Email",
            "Tenant",
            "Cơ sở",
            "Khoa/Phòng",
            "Loại",
            "Chính",
            "Trạng thái",
            "Hiệu lực từ",
            "Đến",
          ],
          membershipRows,
        );
        downloadBlob(
          new Blob([csv], { type: "text/csv;charset=utf-8" }),
          `phan-cong-nguoi-dung-${stamp}.csv`,
        );
      }
    } else {
      const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
      let firstTable = true;
      if (includeStructure) {
        doc.setFontSize(14);
        doc.text("Cấu trúc đơn vị (Tenants / Cơ sở / Khoa-Phòng)", 40, 40);
        autoTable(doc, {
          startY: 55,
          head: [["Cấp", "Loại", "Mã", "Tên", "Cha trực tiếp", "Tenant", "Trạng thái"]],
          body: structureRows.map((r) => r.map((c) => (c ?? "").toString())),
          styles: { fontSize: 9, cellPadding: 4 },
          headStyles: { fillColor: [30, 64, 175] },
        });
        firstTable = false;
      }
      if (includeMemberships) {
        if (!firstTable) doc.addPage();
        doc.setFontSize(14);
        doc.text("Phân công người dùng", 40, 40);
        autoTable(doc, {
          startY: 55,
          head: [
            [
              "Người dùng",
              "Email",
              "Tenant",
              "Cơ sở",
              "Khoa/Phòng",
              "Loại",
              "Chính",
              "Trạng thái",
              "Từ",
              "Đến",
            ],
          ],
          body: membershipRows.map((r) => r.map((c) => (c ?? "").toString())),
          styles: { fontSize: 8, cellPadding: 3 },
          headStyles: { fillColor: [30, 64, 175] },
        });
      }
      doc.save(`don-vi-phan-cong-${stamp}.pdf`);
    }
    setOpen(false);
  };

  const canExport = includeStructure || includeMemberships;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Download className="h-4 w-4 mr-1" />
          Xuất dữ liệu
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Xuất cấu trúc & phân công</DialogTitle>
          <DialogDescription>Chọn nội dung và định dạng để đối chiếu offline.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-2">
            <Label className="text-sm font-medium">Nội dung</Label>
            <div className="flex items-center gap-2">
              <Checkbox
                id="exp-struct"
                checked={includeStructure}
                onCheckedChange={(v) => setIncludeStructure(!!v)}
              />
              <label htmlFor="exp-struct" className="text-sm">
                Cấu trúc đơn vị ({structureRows.length} dòng)
              </label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="exp-mem"
                checked={includeMemberships}
                onCheckedChange={(v) => setIncludeMemberships(!!v)}
              />
              <label htmlFor="exp-mem" className="text-sm">
                Phân công người dùng ({membershipRows.length} dòng)
              </label>
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Hủy
          </Button>
          <Button variant="outline" disabled={!canExport} onClick={() => doExport("csv")}>
            Xuất CSV
          </Button>
          <Button disabled={!canExport} onClick={() => doExport("pdf")}>
            Xuất PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
