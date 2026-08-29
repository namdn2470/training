import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  FileText,
  Download,
  Search,
  Plus,
  History,
  GitBranch,
  RotateCcw,
  Eye,
  ExternalLink,
  ImageOff,
  Upload,
  Loader2,
  Share2,
  ClipboardList,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { DatePicker } from "@/components/app/DatePicker";
import { DataTable, type Column } from "@/components/app/DataTable";
import { EditButton, DeleteButton } from "@/components/app/RowActions";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/features/auth/use-auth";
import { useOrganizationContext } from "@/features/organization/use-organization";
import {
  useDocumentsList,
  useDocumentVersions,
  useCreateDocument,
  useUpdateDocument,
  useCreateVersion,
  useRestoreVersion,
  useDeleteDocument,
  getSignedUrl,
  formatBytes,
  type DocumentRow,
  type DocumentVersionRow,
} from "@/features/documents/use-documents";
import { ShareDocumentDialog } from "@/features/documents/ShareDocumentDialog";
import { DocumentAuditDialog } from "@/features/documents/DocumentAuditDialog";
import { ExportDocumentsDialog } from "@/features/documents/ExportDocumentsDialog";

export const Route = createFileRoute("/_authenticated/tai-lieu")({
  head: () => ({ meta: [{ title: "Tài liệu" }] }),
  component: Page,
});

function isImageType(t: string) {
  return ["JPG", "JPEG", "PNG", "WEBP", "GIF", "SVG"].includes(t.toUpperCase());
}
function isPdfType(t: string) {
  return t.toUpperCase() === "PDF";
}
function bump(v: string) {
  const p = v.split(".").map((x) => parseInt(x, 10) || 0);
  if (p.length < 2) return "1.1";
  p[p.length - 1] += 1;
  return p.join(".");
}

function Page() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const actor = user?.email ?? "system";
  const orgCtx = useOrganizationContext(user?.id ?? null);
  const tenantId = orgCtx.data?.primaryTenantId ?? null;

  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [issuedFrom, setIssuedFrom] = useState("");
  const [issuedTo, setIssuedTo] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQ(q), 300);
    return () => clearTimeout(id);
  }, [q]);

  const list = useDocumentsList(tenantId, {
    search: debouncedQ,
    category: categoryFilter,
    issuedFrom: issuedFrom || null,
    issuedTo: issuedTo || null,
  });
  const createMut = useCreateDocument(tenantId, actor);
  const updateMut = useUpdateDocument(tenantId, actor);
  const versionMut = useCreateVersion(tenantId, actor);
  const restoreMut = useRestoreVersion(tenantId, actor);
  const deleteMut = useDeleteDocument(tenantId);

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentRow | null>(null);
  const [versioning, setVersioning] = useState<DocumentRow | null>(null);
  const [historyDoc, setHistoryDoc] = useState<DocumentRow | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentRow | null>(null);
  const [sharingDoc, setSharingDoc] = useState<DocumentRow | null>(null);
  const [auditingDoc, setAuditingDoc] = useState<DocumentRow | null>(null);

  const categoryOptions = [
    { value: "regulation", label: t("docs.categories.regulation") },
    { value: "template", label: t("docs.categories.template") },
    { value: "guide", label: t("docs.categories.guide") },
    { value: "report", label: t("docs.categories.report") },
    { value: "other", label: t("docs.categories.other") },
  ];

  const rows = list.data ?? [];
  const hasFilters =
    debouncedQ.trim() !== "" || categoryFilter !== "all" || !!issuedFrom || !!issuedTo;

  const dtf = new Intl.DateTimeFormat(i18n.language === "vi" ? "vi-VN" : "en-US", {
    dateStyle: "short",
    timeStyle: "short",
  });

  async function handleDownload(doc: DocumentRow) {
    if (!doc.storage_path) {
      toast.error(t("docs.noUrl"));
      return;
    }
    const url = await getSignedUrl(doc.storage_path, 300);
    if (!url) {
      toast.error(t("common.error"));
      return;
    }
    window.open(url, "_blank", "noopener");
  }

  const columns: Column<DocumentRow>[] = [
    {
      key: "name",
      header: t("form.fields.name"),
      cell: (r) => (
        <button
          type="button"
          onClick={() => setPreviewDoc(r)}
          className="flex items-center gap-2 min-w-0 text-left group"
          title={t("docs.preview")}
        >
          <div className="size-8 rounded bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <FileText className="size-4" />
          </div>
          <span className="truncate font-medium group-hover:text-primary group-hover:underline underline-offset-2">
            {r.name}
          </span>
        </button>
      ),
    },
    {
      key: "current_version",
      header: t("docs.version"),
      cell: (r) => <Badge variant="outline">v{r.current_version}</Badge>,
    },
    {
      key: "file_type",
      header: t("docs.fileType"),
      cell: (r) => <Badge variant="secondary">{r.file_type}</Badge>,
    },
    {
      key: "category",
      header: t("docs.category"),
      cell: (r) => t(`docs.categories.${r.category}` as never, { defaultValue: r.category }),
    },
    { key: "size_bytes", header: t("docs.size"), cell: (r) => formatBytes(r.size_bytes) },
    {
      key: "issued_date",
      header: t("form.fields.issued"),
      cell: (r) => r.issued_date ?? "—",
    },
    {
      key: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      className: "text-right w-56",
      cell: (r) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => setPreviewDoc(r)}
            aria-label={t("docs.preview")}
            title={t("docs.preview")}
          >
            <Eye className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => setVersioning(r)}
            aria-label={t("docs.newVersion")}
            title={t("docs.newVersion")}
          >
            <GitBranch className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => setHistoryDoc(r)}
            aria-label={t("docs.history")}
            title={t("docs.history")}
          >
            <History className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => setSharingDoc(r)}
            aria-label={t("docs.share.title", { defaultValue: "Chia sẻ" })}
            title={t("docs.share.title", { defaultValue: "Chia sẻ" })}
          >
            <Share2 className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => setAuditingDoc(r)}
            aria-label={t("docs.audit.title", { defaultValue: "Nhật ký hoạt động" })}
            title={t("docs.audit.title", { defaultValue: "Nhật ký hoạt động" })}
          >
            <ClipboardList className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => handleDownload(r)}
            aria-label={t("common.download")}
          >
            <Download className="size-4" />
          </Button>
          <EditButton onClick={() => setEditing(r)} />
          <DeleteButton
            onConfirm={() =>
              deleteMut.mutate(r, {
                onSuccess: () => toast.success(t("form.deleted")),
                onError: (e: unknown) => toast.error(String((e as Error).message ?? e)),
              })
            }
          />
        </div>
      ),
    },
  ];

  const canWrite = !!tenantId;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("nav.documents")}
        crumbs={[{ label: t("nav.documents") }]}
        actions={
          <div className="flex items-center gap-2">
            <ExportDocumentsDialog tenantId={tenantId} />
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-2" disabled={!canWrite}>
                  <Plus className="size-4" />
                  {t("common.add")}
                </Button>
              </DialogTrigger>
              <UploadDialog
                mode="create"
                categoryOptions={categoryOptions}
                onClose={() => setAddOpen(false)}
                onSubmit={async (v) =>
                  createMut.mutateAsync(v, {
                    onSuccess: () => {
                      toast.success(t("form.created"));
                      setAddOpen(false);
                    },
                    onError: (e: unknown) => toast.error(String((e as Error).message ?? e)),
                  })
                }
                submitting={createMut.isPending}
              />
            </Dialog>
          </div>
        }
      />
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("common.search")}
                className="pl-9"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">{t("docs.category")}</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("common.all", { defaultValue: "Tất cả" })}</SelectItem>
                  {categoryOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                {t("form.fields.issued")} ({t("common.from", { defaultValue: "Từ" })})
              </Label>
              <DatePicker
                className="w-40"
                value={issuedFrom}
                onChange={setIssuedFrom}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                {t("form.fields.issued")} ({t("common.to", { defaultValue: "Đến" })})
              </Label>
              <DatePicker
                className="w-40"
                value={issuedTo}
                onChange={setIssuedTo}
              />
            </div>
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQ("");
                  setCategoryFilter("all");
                  setIssuedFrom("");
                  setIssuedTo("");
                }}
              >
                {t("common.reset", { defaultValue: "Xoá lọc" })}
              </Button>
            )}
          </div>
          {list.isLoading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              <Loader2 className="size-4 mx-auto animate-spin" />
            </div>
          ) : (
            <DataTable columns={columns} rows={rows} />
          )}
          <div className="text-xs text-muted-foreground">
            {rows.length} {t("common.results", { defaultValue: "kết quả" })}
          </div>
        </CardContent>
      </Card>

      {editing && (
        <EditDialog
          doc={editing}
          categoryOptions={categoryOptions}
          onClose={() => setEditing(null)}
          onSubmit={async (v) =>
            updateMut.mutateAsync(
              { id: editing.id, ...v },
              {
                onSuccess: () => {
                  toast.success(t("form.updated"));
                  setEditing(null);
                },
                onError: (e: unknown) => toast.error(String((e as Error).message ?? e)),
              },
            )
          }
          submitting={updateMut.isPending}
        />
      )}

      {versioning && (
        <Dialog open onOpenChange={(o) => !o && setVersioning(null)}>
          <UploadDialog
            mode="version"
            doc={versioning}
            categoryOptions={categoryOptions}
            onClose={() => setVersioning(null)}
            onSubmit={async (v) =>
              versionMut.mutateAsync(
                { doc: versioning, file: v.file, version: v.version, note: v.note },
                {
                  onSuccess: (newV) => {
                    toast.success(t("docs.versionCreated", { v: newV }));
                    setVersioning(null);
                  },
                  onError: (e: unknown) => toast.error(String((e as Error).message ?? e)),
                },
              )
            }
            submitting={versionMut.isPending}
          />
        </Dialog>
      )}

      {historyDoc && (
        <HistoryDialog
          doc={historyDoc}
          onClose={() => setHistoryDoc(null)}
          onRestore={(v) =>
            restoreMut.mutate(
              { doc: historyDoc, version: v },
              {
                onSuccess: () => toast.success(t("docs.restored", { v: v.version })),
                onError: (e: unknown) => toast.error(String((e as Error).message ?? e)),
              },
            )
          }
          dtf={dtf}
        />
      )}

      {previewDoc && <PreviewDialog doc={previewDoc} onClose={() => setPreviewDoc(null)} />}
      {sharingDoc && <ShareDocumentDialog doc={sharingDoc} onClose={() => setSharingDoc(null)} />}
      <DocumentAuditDialog
        doc={auditingDoc}
        open={!!auditingDoc}
        onOpenChange={(v) => !v && setAuditingDoc(null)}
      />
    </div>
  );
}

/* ------------------------ Upload / Create / Version Dialog ------------------------ */

function UploadDialog(props: {
  mode: "create" | "version";
  doc?: DocumentRow;
  categoryOptions: { value: string; label: string }[];
  onClose: () => void;
  onSubmit: (v: {
    file: File;
    name?: string;
    category: string;
    issued_date?: string;
    version?: string;
    note?: string;
  }) => Promise<unknown>;
  submitting: boolean;
}) {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState(props.doc?.name ?? "");
  const [category, setCategory] = useState(props.doc?.category ?? "other");
  const [issuedDate, setIssuedDate] = useState("");
  const [version, setVersion] = useState(props.doc ? bump(props.doc.current_version) : "");
  const [note, setNote] = useState("");

  const isVersion = props.mode === "version";
  const canSubmit = !!file && (isVersion || category);

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{isVersion ? t("docs.newVersion") : t("form.addDocument")}</DialogTitle>
        {isVersion && props.doc && <DialogDescription>{props.doc.name}</DialogDescription>}
      </DialogHeader>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label>{t("common.file", { defaultValue: "File" })} *</Label>
          <Input
            type="file"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setFile(f);
              if (!isVersion && f && !name) setName(f.name.replace(/\.[^.]+$/, ""));
            }}
          />
          {file && (
            <p className="text-xs text-muted-foreground">
              {file.name} · {formatBytes(file.size)}
            </p>
          )}
        </div>

        {!isVersion && (
          <>
            <div className="space-y-2">
              <Label>{t("form.fields.name")} *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{t("docs.category")} *</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {props.categoryOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t("form.fields.issued")}</Label>
                <DatePicker value={issuedDate} onChange={setIssuedDate} />
              </div>
            </div>
          </>
        )}

        {isVersion && (
          <>
            <div className="space-y-2">
              <Label>{t("docs.version")} *</Label>
              <Input value={version} onChange={(e) => setVersion(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("docs.changeNote")}</Label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t("docs.changeNotePh")}
              />
            </div>
          </>
        )}
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={props.onClose}>
          {t("common.cancel")}
        </Button>
        <Button
          disabled={!canSubmit || props.submitting}
          onClick={() => {
            if (!file) return;
            void props.onSubmit({
              file,
              name: name || undefined,
              category,
              issued_date: issuedDate || undefined,
              version: version || undefined,
              note: note || undefined,
            });
          }}
        >
          {props.submitting ? (
            <Loader2 className="size-4 animate-spin mr-2" />
          ) : (
            <Upload className="size-4 mr-2" />
          )}
          {t("common.save")}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

/* ------------------------ Edit Dialog (metadata only) ------------------------ */

function EditDialog(props: {
  doc: DocumentRow;
  categoryOptions: { value: string; label: string }[];
  onClose: () => void;
  onSubmit: (v: {
    name: string;
    category: string;
    issued_date?: string | null;
  }) => Promise<unknown>;
  submitting: boolean;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(props.doc.name);
  const [category, setCategory] = useState(props.doc.category);
  const [issuedDate, setIssuedDate] = useState(props.doc.issued_date ?? "");

  return (
    <Dialog open onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("form.editDocument")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t("form.fields.name")} *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{t("docs.category")} *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {props.categoryOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("form.fields.issued")}</Label>
              <DatePicker value={issuedDate} onChange={setIssuedDate} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={props.onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            disabled={!name || props.submitting}
            onClick={() =>
              void props.onSubmit({
                name,
                category,
                issued_date: issuedDate || null,
              })
            }
          >
            {props.submitting && <Loader2 className="size-4 animate-spin mr-2" />}
            {t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------ History Dialog ------------------------ */

function HistoryDialog(props: {
  doc: DocumentRow;
  onClose: () => void;
  onRestore: (v: DocumentVersionRow) => void;
  dtf: Intl.DateTimeFormat;
}) {
  const { t } = useTranslation();
  const versions = useDocumentVersions(props.doc.id);

  return (
    <Dialog open onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("docs.historyOf", { name: props.doc.name })}</DialogTitle>
          <DialogDescription>
            {t("docs.currentVersion")}:{" "}
            <Badge variant="outline">v{props.doc.current_version}</Badge>
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[420px] pr-3">
          {versions.isLoading ? (
            <div className="py-6 text-center">
              <Loader2 className="size-4 mx-auto animate-spin" />
            </div>
          ) : versions.data && versions.data.length > 0 ? (
            <ol className="relative border-l border-border ml-2 space-y-4 py-2">
              {versions.data.map((h, idx) => (
                <li key={h.id} className="ml-4">
                  <span className="absolute -left-1.5 mt-1.5 size-3 rounded-full bg-primary" />
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline">v{h.version}</Badge>
                    <span className="text-sm font-medium">{t(`docs.actions.${h.action}`)}</span>
                    <span className="text-xs text-muted-foreground">
                      · {props.dtf.format(new Date(h.created_at))} · {h.actor_email ?? "—"}
                    </span>
                  </div>
                  {h.note && <p className="text-sm text-muted-foreground mt-1">{h.note}</p>}
                  <div className="text-xs text-muted-foreground mt-1">
                    {h.file_type} · {formatBytes(h.size_bytes)}
                  </div>
                  {idx !== 0 && h.action !== "restored" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-1 h-7 gap-1.5 text-xs"
                      onClick={() => props.onRestore(h)}
                    >
                      <RotateCcw className="size-3" />
                      {t("docs.restore")}
                    </Button>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground py-6 text-center">{t("docs.noHistory")}</p>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------ Preview Dialog ------------------------ */

function PreviewDialog({ doc, onClose }: { doc: DocumentRow; onClose: () => void }) {
  const { t } = useTranslation();
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    (async () => {
      if (!doc.storage_path) {
        if (mounted) setLoading(false);
        return;
      }
      const u = await getSignedUrl(doc.storage_path, 600);
      if (mounted) {
        setUrl(u);
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [doc.id, doc.storage_path]);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-5xl w-[95vw] p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-5 py-3 border-b flex-row items-center justify-between gap-3 space-y-0">
          <div className="min-w-0">
            <DialogTitle className="truncate">
              {t("docs.previewOf", { name: doc.name })}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-2 mt-1">
              <Badge variant="secondary">{doc.file_type}</Badge>
              <Badge variant="outline">v{doc.current_version}</Badge>
              <span className="text-xs">{formatBytes(doc.size_bytes)}</span>
            </DialogDescription>
          </div>
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-primary hover:underline inline-flex items-center gap-1 shrink-0 mr-8"
            >
              <ExternalLink className="size-3.5" />
              {t("docs.openInNewTab")}
            </a>
          )}
        </DialogHeader>
        <div className="bg-muted/30 h-[70vh] flex items-center justify-center overflow-auto">
          {loading ? (
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          ) : url ? (
            isPdfType(doc.file_type) ? (
              <iframe src={url} title={doc.name} className="w-full h-full border-0 bg-background" />
            ) : isImageType(doc.file_type) ? (
              <img src={url} alt={doc.name} className="max-w-full max-h-full object-contain" />
            ) : (
              <div className="text-center text-muted-foreground px-6">
                <ImageOff className="size-10 mx-auto mb-2 opacity-60" />
                <p className="text-sm">{t("docs.noPreview")}</p>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline text-sm"
                >
                  {t("common.download")}
                </a>
              </div>
            )
          ) : (
            <div className="text-center text-muted-foreground px-6">
              <ImageOff className="size-10 mx-auto mb-2 opacity-60" />
              <p className="text-sm">{t("docs.noUrl")}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
