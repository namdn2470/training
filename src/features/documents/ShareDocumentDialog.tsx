import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Share2, Trash2, Loader2, Plus, Pencil, Check, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DatePicker } from "@/components/app/DatePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { DocumentRow } from "@/features/documents/use-documents";
import {
  useDocumentShares,
  useAddDocumentShare,
  useUpdateDocumentShare,
  useDeleteDocumentShare,
  useRoleOptions,
  useFacilityOptions,
  useDepartmentOptions,
  useUserOptions,
  type DocumentShareSubjectType,
  type PickerOption,
} from "@/features/documents/use-document-shares";

export function ShareDocumentDialog(props: { doc: DocumentRow; onClose: () => void }) {
  const { t } = useTranslation();
  const { doc } = props;

  const shares = useDocumentShares(doc.id);
  const addMut = useAddDocumentShare(doc.id, doc.tenant_id);
  const updMut = useUpdateDocumentShare(doc.id);
  const delMut = useDeleteDocumentShare(doc.id);

  const roles = useRoleOptions(doc.tenant_id);
  const facilities = useFacilityOptions(doc.tenant_id);
  const departments = useDepartmentOptions(doc.tenant_id);
  const users = useUserOptions(doc.tenant_id);

  const [subjectType, setSubjectType] = useState<DocumentShareSubjectType>("ROLE");
  const [subjectId, setSubjectId] = useState<string>("");
  const [note, setNote] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNote, setEditNote] = useState("");
  const [editExpiresAt, setEditExpiresAt] = useState("");

  const options: PickerOption[] = useMemo(() => {
    switch (subjectType) {
      case "ROLE":
        return roles.data ?? [];
      case "FACILITY":
        return facilities.data ?? [];
      case "DEPARTMENT":
        return departments.data ?? [];
      case "USER":
        return users.data ?? [];
    }
  }, [subjectType, roles.data, facilities.data, departments.data, users.data]);

  const subjectLabel = (type: DocumentShareSubjectType, id: string) => {
    const map: Record<DocumentShareSubjectType, PickerOption[]> = {
      ROLE: roles.data ?? [],
      FACILITY: facilities.data ?? [],
      DEPARTMENT: departments.data ?? [],
      USER: users.data ?? [],
    };
    return map[type].find((o) => o.id === id)?.label ?? id.slice(0, 8);
  };

  const typeBadge = (type: DocumentShareSubjectType) => {
    const label = t(`docs.share.type.${type}` as never, {
      defaultValue: type,
    }) as string;
    return <Badge variant="outline">{label}</Badge>;
  };

  const handleAdd = () => {
    if (!subjectId) {
      toast.error(t("docs.share.pickSubject", { defaultValue: "Chọn đối tượng" }));
      return;
    }
    addMut.mutate(
      {
        subject_type: subjectType,
        subject_id: subjectId,
        note: note || undefined,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
      },
      {
        onSuccess: () => {
          toast.success(t("docs.share.added", { defaultValue: "Đã cấp quyền xem" }));
          setSubjectId("");
          setNote("");
          setExpiresAt("");
        },
        onError: (e: unknown) => toast.error(String((e as Error).message ?? e)),
      },
    );
  };

  return (
    <Dialog open onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="size-4" />
            {t("docs.share.title", { defaultValue: "Chia sẻ tài liệu" })}
          </DialogTitle>
          <DialogDescription>{doc.name}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border p-3 space-y-3">
            <div className="text-sm font-medium">
              {t("docs.share.grantView", { defaultValue: "Cấp quyền xem" })}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  {t("docs.share.subjectType", { defaultValue: "Loại đối tượng" })}
                </Label>
                <Select
                  value={subjectType}
                  onValueChange={(v) => {
                    setSubjectType(v as DocumentShareSubjectType);
                    setSubjectId("");
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ROLE">
                      {t("docs.share.type.ROLE", { defaultValue: "Nhóm vai trò" })}
                    </SelectItem>
                    <SelectItem value="FACILITY">
                      {t("docs.share.type.FACILITY", { defaultValue: "Đơn vị" })}
                    </SelectItem>
                    <SelectItem value="DEPARTMENT">
                      {t("docs.share.type.DEPARTMENT", { defaultValue: "Phòng ban" })}
                    </SelectItem>
                    <SelectItem value="USER">
                      {t("docs.share.type.USER", { defaultValue: "Cá nhân" })}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  {t("docs.share.subject", { defaultValue: "Đối tượng" })}
                </Label>
                <Select value={subjectId} onValueChange={setSubjectId}>
                  <SelectTrigger>
                    <SelectValue
                      placeholder={t("common.select", { defaultValue: "Chọn..." }) as string}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {options.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.label}
                        {o.sub ? (
                          <span className="text-muted-foreground ml-2 text-xs">{o.sub}</span>
                        ) : null}
                      </SelectItem>
                    ))}
                    {options.length === 0 && (
                      <div className="px-3 py-2 text-xs text-muted-foreground">
                        {t("common.empty", { defaultValue: "Không có dữ liệu" })}
                      </div>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  {t("docs.share.expires", { defaultValue: "Hết hạn (tuỳ chọn)" })}
                </Label>
                <DatePicker value={expiresAt} onChange={setExpiresAt} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  {t("docs.share.note", { defaultValue: "Ghi chú" })}
                </Label>
                <Input value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end">
              <Button size="sm" onClick={handleAdd} disabled={addMut.isPending}>
                {addMut.isPending ? (
                  <Loader2 className="size-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="size-4 mr-2" />
                )}
                {t("docs.share.add", { defaultValue: "Thêm" })}
              </Button>
            </div>
          </div>

          <div>
            <div className="text-sm font-medium mb-2">
              {t("docs.share.current", { defaultValue: "Đang được chia sẻ" })}
              <span className="text-muted-foreground font-normal">
                {" "}
                ({shares.data?.length ?? 0})
              </span>
            </div>
            <ScrollArea className="max-h-72">
              <div className="space-y-2">
                {shares.isLoading && (
                  <div className="text-center py-6">
                    <Loader2 className="size-4 mx-auto animate-spin" />
                  </div>
                )}
                {!shares.isLoading && (shares.data?.length ?? 0) === 0 && (
                  <div className="text-sm text-muted-foreground text-center py-6">
                    {t("docs.share.emptyState", {
                      defaultValue: "Chưa có ai được cấp quyền xem",
                    })}
                  </div>
                )}
                {shares.data?.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded border px-3 py-2 gap-2"
                  >
                    {editingId === s.id ? (
                      <div className="flex flex-1 flex-col sm:flex-row gap-2 min-w-0">
                        <Input
                          className="h-8"
                          value={editNote}
                          placeholder={t("docs.share.note", { defaultValue: "Ghi chú" }) as string}
                          onChange={(e) => setEditNote(e.target.value)}
                        />
                        <DatePicker
                          className="sm:w-40 [&_input]:h-8"
                          value={editExpiresAt}
                          onChange={setEditExpiresAt}
                        />
                        <div className="flex shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            disabled={updMut.isPending}
                            onClick={() =>
                              updMut.mutate(
                                {
                                  shareId: s.id,
                                  note: editNote || null,
                                  expires_at: editExpiresAt
                                    ? new Date(editExpiresAt).toISOString()
                                    : null,
                                },
                                {
                                  onSuccess: () => {
                                    toast.success(
                                      t("common.saved", { defaultValue: "Đã lưu" }),
                                    );
                                    setEditingId(null);
                                  },
                                  onError: (e: unknown) =>
                                    toast.error(String((e as Error).message ?? e)),
                                },
                              )
                            }
                          >
                            <Check className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={() => setEditingId(null)}
                          >
                            <X className="size-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 min-w-0">
                          {typeBadge(s.subject_type)}
                          <div className="truncate">
                            <div className="font-medium truncate">
                              {subjectLabel(s.subject_type, s.subject_id)}
                            </div>
                            <div className="text-xs text-muted-foreground truncate">
                              {t("docs.share.permission.VIEW", { defaultValue: "Xem" })}
                              {s.expires_at
                                ? ` · ${new Date(s.expires_at).toLocaleDateString()}`
                                : ""}
                              {s.note ? ` · ${s.note}` : ""}
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title={t("common.edit", { defaultValue: "Sửa" }) as string}
                            onClick={() => {
                              setEditingId(s.id);
                              setEditNote(s.note ?? "");
                              setEditExpiresAt(s.expires_at ? s.expires_at.slice(0, 10) : "");
                            }}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-destructive"
                            onClick={() =>
                              delMut.mutate(s.id, {
                                onSuccess: () =>
                                  toast.success(t("form.deleted", { defaultValue: "Đã xoá" })),
                                onError: (e: unknown) =>
                                  toast.error(String((e as Error).message ?? e)),
                              })
                            }
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={props.onClose}>
            {t("common.close", { defaultValue: "Đóng" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
