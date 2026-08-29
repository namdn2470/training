import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  XCircle,
  Upload,
  FileJson,
  ExternalLink,
  Trash2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { getRepositories } from "@/data/repository-provider";

export const Route = createFileRoute("/_authenticated/quan-tri/smoke-test")({
  head: () => ({
    meta: [
      { title: "Smoke test — QLCĐT" },
      { name: "description", content: "Tổng hợp kết quả smoke test verify QR." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SmokeTestPage,
});

type ResultRow = {
  code: string;
  ok: boolean;
  errors: string[];
  url?: string;
  row?: {
    code: string;
    status: string;
    issued_at: string;
    expire_at: string | null;
    revoked_at: string | null;
    verification_hash: string;
    student_name: string;
    student_code: string;
    class_code: string;
    class_name: string;
    tenant_name: string;
  } | null;
};

type Report = {
  id: string;
  loadedAt: string;
  baseUrl?: string;
  results: ResultRow[];
};

function SmokeTestPage() {
  const { t: _t } = useTranslation();
  const [reports, setReports] = useState<Report[]>([]);
  const [live, setLive] = useState<ResultRow[]>([]);
  const [liveCodes, setLiveCodes] = useState("");
  const [running, setRunning] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const onUpload = async (files: FileList | null) => {
    if (!files) return;
    for (const f of Array.from(files)) {
      try {
        const text = await f.text();
        const json = JSON.parse(text);
        const results: ResultRow[] = Array.isArray(json) ? json : (json.results ?? []);
        if (!Array.isArray(results)) throw new Error("Missing results[]");
        setReports((prev) => [
          {
            id: `${f.name}-${Date.now()}`,
            loadedAt: new Date().toISOString(),
            baseUrl: json.baseUrl,
            results,
          },
          ...prev,
        ]);
        toast.success(`Đã nạp ${f.name} — ${results.length} mã`);
      } catch (e) {
        toast.error(`Không đọc được ${f.name}: ${(e as Error).message}`);
      }
    }
  };

  const runLive = async () => {
    const codes = liveCodes
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (codes.length === 0) {
      toast.error("Nhập ít nhất 1 mã");
      return;
    }
    setRunning(true);
    const out: ResultRow[] = [];
    for (const code of codes) {
      try {
        const res = await getRepositories().certificateVerification.verifyByCode(code);
        if (!res.ok) throw new Error(res.error.code);
        const v = res.value;
        const row = v
          ? ({
              code: v.code,
              status: v.status,
              issued_at: v.issuedAt,
              expire_at: v.expireAt,
              revoked_at: v.revokedAt,
              verification_hash: v.verificationHash,
              student_name: v.studentName,
              student_code: v.studentCode,
              class_code: v.classCode,
              class_name: v.className,
              tenant_name: v.tenantName,
            } as ResultRow["row"])
          : null;
        const errs: string[] = [];
        if (!row) errs.push("not found");
        else {
          if (row.status === "REVOKED") errs.push("REVOKED");
          if (row.expire_at && new Date(row.expire_at).getTime() < Date.now()) errs.push("EXPIRED");
          if (row.code !== code) errs.push(`code mismatch: ${row.code}`);
        }
        out.push({
          code,
          ok: errs.length === 0,
          errors: errs,
          url: `${window.location.origin}/certificate/verify/${code}`,
          row: row ?? undefined,
        });
      } catch (e) {
        out.push({ code, ok: false, errors: [(e as Error).message] });
      }
    }
    setLive(out);
    setRunning(false);
    const passed = out.filter((r) => r.ok).length;
    toast.success(`Hoàn tất: ${passed}/${out.length} PASS`);
  };

  const allBatches = useMemo(() => {
    const arr: { title: string; results: ResultRow[]; id: string; baseUrl?: string }[] = [];
    if (live.length > 0) arr.push({ id: "live", title: "Chạy trực tiếp", results: live });
    for (const r of reports) {
      arr.push({
        id: r.id,
        title: `Báo cáo · ${new Date(r.loadedAt).toLocaleString("vi-VN")}`,
        results: r.results,
        baseUrl: r.baseUrl,
      });
    }
    return arr;
  }, [live, reports]);

  return (
    <div className="space-y-6 p-6">
      <PageHeader title="Kết quả smoke test" />
      <p className="-mt-4 text-sm text-muted-foreground">
        Xem chi tiết từng bước và trạng thái PASS/FAIL của việc xác thực QR.
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Upload className="h-4 w-4" /> Nạp báo cáo JSON
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Tải file JSON sinh bởi{" "}
              <code className="rounded bg-muted px-1">scripts/verify-qr-batch.mjs</code>.
            </p>
            <Input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              multiple
              onChange={(e) => onUpload(e.target.files)}
            />
            {reports.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => setReports([])}>
                <Trash2 className="mr-1 h-3 w-3" /> Xoá tất cả
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileJson className="h-4 w-4" /> Chạy trực tiếp trên trình duyệt
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              rows={3}
              placeholder="CERT-... (mỗi dòng hoặc phân tách bởi dấu phẩy)"
              value={liveCodes}
              onChange={(e) => setLiveCodes(e.target.value)}
            />
            <Button onClick={runLive} disabled={running} size="sm">
              {running ? "Đang chạy..." : "Verify"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {allBatches.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            Chưa có dữ liệu. Nạp báo cáo hoặc chạy trực tiếp bên trên.
          </CardContent>
        </Card>
      ) : (
        allBatches.map((batch) => {
          const passed = batch.results.filter((r) => r.ok).length;
          const total = batch.results.length;
          return (
            <Card key={batch.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle className="text-base">{batch.title}</CardTitle>
                  <div className="flex items-center gap-2">
                    {batch.baseUrl && (
                      <span className="text-xs text-muted-foreground">{batch.baseUrl}</span>
                    )}
                    <Badge variant={passed === total ? "default" : "destructive"}>
                      {passed}/{total} PASS
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {batch.results.map((r, idx) => {
                  const key = `${batch.id}-${idx}`;
                  const open = expanded[key];
                  return (
                    <div key={key} className="rounded-md border">
                      <button
                        className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-muted/50"
                        onClick={() => setExpanded((s) => ({ ...s, [key]: !s[key] }))}
                      >
                        {open ? (
                          <ChevronDown className="h-4 w-4 shrink-0" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0" />
                        )}
                        {r.ok ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-red-600" />
                        )}
                        <span className="flex-1 truncate font-mono text-sm">{r.code}</span>
                        <span className="hidden truncate text-xs text-muted-foreground md:inline">
                          {r.ok
                            ? `${r.row?.student_name ?? ""} · ${r.row?.class_code ?? ""}`
                            : r.errors.join("; ")}
                        </span>
                        <Badge variant={r.ok ? "default" : "destructive"}>
                          {r.ok ? "PASS" : "FAIL"}
                        </Badge>
                      </button>
                      {open && (
                        <div className="border-t bg-muted/20 p-3 text-sm">
                          {r.errors.length > 0 && (
                            <div className="mb-2">
                              <div className="mb-1 text-xs font-semibold text-red-600">Lỗi</div>
                              <ul className="list-disc space-y-0.5 pl-5 text-red-700">
                                {r.errors.map((e, i) => (
                                  <li key={i}>{e}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {r.row && (
                            <div className="grid gap-1 md:grid-cols-2">
                              <Field
                                label="Học viên"
                                value={`${r.row.student_name} (${r.row.student_code})`}
                              />
                              <Field
                                label="Lớp"
                                value={`${r.row.class_name} (${r.row.class_code})`}
                              />
                              <Field label="Đơn vị" value={r.row.tenant_name} />
                              <Field label="Trạng thái" value={r.row.status} />
                              <Field
                                label="Cấp ngày"
                                value={new Date(r.row.issued_at).toLocaleDateString("vi-VN")}
                              />
                              <Field
                                label="Hết hạn"
                                value={
                                  r.row.expire_at
                                    ? new Date(r.row.expire_at).toLocaleDateString("vi-VN")
                                    : "—"
                                }
                              />
                              <Field label="Hash" value={r.row.verification_hash} mono />
                            </div>
                          )}
                          {r.url && (
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" /> Mở trang verify công khai
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={mono ? "break-all font-mono text-xs" : "text-sm"}>{value}</span>
    </div>
  );
}
