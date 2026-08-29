/**
 * Intake-stage attachment manager: uploads supporting documents (CCCD, bằng cấp,
 * hợp đồng...) into the private `application-documents` bucket and keeps the
 * `attachments` JSON column on the application in sync.
 */

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, Loader2, Paperclip, Trash2, Upload } from "lucide-react";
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
import { getRepositories } from "@/data/repository-provider";
import type { ApplicationRecord } from "@/data/contracts/training-registration-repository";

const NO_KEY = "__NONE__";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ApplicationAttachments({ application }: { application: ApplicationRecord }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [documentKey, setDocumentKey] = useState<string>(NO_KEY);

  const checklist = application.missingDocuments ?? [];
  const files = application.attachments ?? [];

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: ["training-applications"] });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const res = await getRepositories().trainingRegistration.uploadAttachment(
        application.id,
        file,
        documentKey === NO_KEY ? null : documentKey,
      );
      if (!res.ok) throw new Error(res.error.code);
    },
    onSuccess: () => {
      toast.success("Đã tải tệp lên hồ sơ.");
      invalidate();
    },
    onError: () => toast.error("Không tải được tệp. Kiểm tra dung lượng (tối đa 20MB) và quyền."),
  });

  const remove = useMutation({
    mutationFn: async (path: string) => {
      const res = await getRepositories().trainingRegistration.removeAttachment(
        application.id,
        path,
      );
      if (!res.ok) throw new Error(res.error.code);
    },
    onSuccess: () => {
      toast.success("Đã xoá tệp đính kèm.");
      invalidate();
    },
    onError: () => toast.error("Không xoá được tệp."),
  });

  async function openFile(path: string) {
    const res = await getRepositories().trainingRegistration.getAttachmentUrl(path);
    if (!res.ok) {
      toast.error("Không mở được tệp.");
      return;
    }
    window.open(res.value, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="flex items-center gap-2">
        <Paperclip className="size-4 text-muted-foreground" />
        <Label className="text-sm font-semibold">Giấy tờ đính kèm</Label>
        <Badge variant="secondary">{files.length}</Badge>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={documentKey} onValueChange={setDocumentKey}>
          <SelectTrigger className="h-11 sm:w-64">
            <SelectValue placeholder="Loại giấy tờ" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_KEY}>Không phân loại</SelectItem>
            {checklist.map((doc) => (
              <SelectItem key={doc} value={doc}>
                {doc}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload.mutate(file);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="outline"
          className="h-11"
          disabled={upload.isPending}
          onClick={() => inputRef.current?.click()}
        >
          {upload.isPending ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Upload className="mr-2 size-4" />
          )}
          Tải tệp lên
        </Button>
      </div>

      {files.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có giấy tờ nào được đính kèm.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {files.map((f) => (
            <li key={f.path} className="flex items-center gap-2 p-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{f.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatSize(f.size)}
                  {f.documentKey ? ` · ${f.documentKey}` : ""}
                </p>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Tải xuống"
                onClick={() => void openFile(f.path)}
              >
                <Download className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Xoá tệp"
                disabled={remove.isPending}
                onClick={() => remove.mutate(f.path)}
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
