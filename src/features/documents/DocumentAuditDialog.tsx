import { useTranslation } from "react-i18next";
import { formatDistanceToNow } from "date-fns";
import { vi, enUS } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Loader2, ClipboardList } from "lucide-react";
import { useDocumentAuditLogs, type DocumentAuditAction } from "./use-document-audit";
import type { DocumentRow } from "./use-documents";

const ACTION_LABEL: Record<DocumentAuditAction, { vi: string; en: string; tone: string }> = {
  CREATE: { vi: "Tạo tài liệu", en: "Created", tone: "bg-emerald-100 text-emerald-800" },
  UPDATE: { vi: "Cập nhật", en: "Updated", tone: "bg-sky-100 text-sky-800" },
  DELETE: { vi: "Xóa", en: "Deleted", tone: "bg-rose-100 text-rose-800" },
  VERSION_CREATE: {
    vi: "Tạo phiên bản mới",
    en: "New version",
    tone: "bg-indigo-100 text-indigo-800",
  },
  VERSION_RESTORE: {
    vi: "Khôi phục phiên bản",
    en: "Version restored",
    tone: "bg-amber-100 text-amber-800",
  },
  SHARE_GRANT: { vi: "Chia sẻ", en: "Shared", tone: "bg-violet-100 text-violet-800" },
  SHARE_REVOKE: { vi: "Thu hồi chia sẻ", en: "Share revoked", tone: "bg-zinc-200 text-zinc-800" },
  SHARE_UPDATE: { vi: "Sửa quyền chia sẻ", en: "Share updated", tone: "bg-zinc-200 text-zinc-800" },
};

export function DocumentAuditDialog({
  doc,
  open,
  onOpenChange,
}: {
  doc: DocumentRow | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { t, i18n } = useTranslation();
  const { data, isLoading } = useDocumentAuditLogs(open ? (doc?.id ?? null) : null);
  const locale = i18n.language?.startsWith("vi") ? vi : enUS;
  const isVi = i18n.language?.startsWith("vi");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardList className="size-5" />
            {t("docs.audit.title", { defaultValue: "Nhật ký hoạt động" })}
          </DialogTitle>
          <DialogDescription>
            {doc?.name ??
              t("docs.audit.description", { defaultValue: "Lịch sử thao tác tài liệu." })}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        ) : !data || data.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {t("docs.audit.empty", { defaultValue: "Chưa có hoạt động nào." })}
          </p>
        ) : (
          <ScrollArea className="max-h-[60vh] pr-3">
            <ol className="relative space-y-4 border-l border-border pl-5">
              {data.map((log) => {
                const meta = ACTION_LABEL[log.action] ?? {
                  vi: log.action,
                  en: log.action,
                  tone: "bg-zinc-100 text-zinc-800",
                };
                return (
                  <li key={log.id} className="relative">
                    <span className="absolute -left-[26px] top-1.5 size-3 rounded-full bg-primary" />
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={`${meta.tone} border-0`}>{isVi ? meta.vi : meta.en}</Badge>
                      <span className="text-sm font-medium">
                        {log.actor_email ??
                          t("docs.audit.unknownActor", { defaultValue: "Người dùng ẩn danh" })}
                      </span>
                      <span
                        className="text-xs text-muted-foreground"
                        title={new Date(log.created_at).toLocaleString()}
                      >
                        {formatDistanceToNow(new Date(log.created_at), {
                          addSuffix: true,
                          locale,
                        })}
                      </span>
                    </div>
                    {log.details && Object.keys(log.details).length > 0 && (
                      <pre className="mt-2 overflow-x-auto rounded-md bg-muted p-2 text-xs text-muted-foreground">
                        {JSON.stringify(log.details, null, 2)}
                      </pre>
                    )}
                  </li>
                );
              })}
            </ol>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
