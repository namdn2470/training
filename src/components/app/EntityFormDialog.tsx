import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FormDialogScaffold } from "@/components/app/FormDialogScaffold";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/app/DatePicker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "textarea" | "select" | "section";
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  defaultValue?: string | number;
  colSpan?: 1 | 2;
};

export function EntityFormDialog({
  title,
  description,
  fields,
  onSubmit,
  trigger,
  submitLabel,
  initialValues,
  open: openProp,
  onOpenChange,
  successMessage,
  hideTrigger,
}: {
  title: string;
  description?: string;
  fields: FieldDef[];
  onSubmit: (values: Record<string, string>) => void;
  trigger?: ReactNode;
  submitLabel?: string;
  initialValues?: Record<string, string>;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  successMessage?: string;
  hideTrigger?: boolean;
}) {
  const { t } = useTranslation();
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const setOpen = (o: boolean) => {
    onOpenChange?.(o);
    if (openProp === undefined) setOpenState(o);
  };

  const buildInitial = () =>
    Object.fromEntries(
      fields.map((f) => [f.name, String(initialValues?.[f.name] ?? f.defaultValue ?? "")]),
    ) as Record<string, string>;

  const [values, setValues] = useState<Record<string, string>>(buildInitial);

  useEffect(() => {
    if (open) setValues(buildInitial());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialValues]);

  function set(name: string, v: string) {
    setValues((p) => ({ ...p, [name]: v }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    for (const f of fields) {
      if (f.required && !values[f.name]?.trim()) {
        toast.error(`${f.label}: ${t("form.required")}`);
        return;
      }
    }
    onSubmit(values);
    toast.success(successMessage ?? t("form.created"));
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!hideTrigger && (
        <DialogTrigger asChild>
          {trigger ?? (
            <Button size="sm" className="gap-2">
              <Plus className="size-4" />
              {t("common.add")}
            </Button>
          )}
        </DialogTrigger>
      )}
      <FormDialogScaffold
        className="sm:max-w-lg"
        title={title}
        description={description}
        onSubmit={handleSubmit}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit">{submitLabel ?? t("common.save")}</Button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          {fields.map((f) =>
            f.type === "section" ? (
              <div key={f.name} className="col-span-2 mt-2 border-t pt-3 first:mt-0 first:border-t-0 first:pt-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {f.label}
                </p>
              </div>
            ) : (
            <div key={f.name} className={f.colSpan === 1 ? "col-span-1" : "col-span-2"}>
              <Label htmlFor={f.name} className="mb-1.5 block">
                {f.label}
                {f.required && <span className="text-destructive ml-0.5">*</span>}
              </Label>
              {f.type === "textarea" ? (
                <Textarea
                  id={f.name}
                  value={values[f.name] ?? ""}
                  onChange={(e) => set(f.name, e.target.value)}
                  placeholder={f.placeholder}
                  rows={2}
                />
              ) : f.type === "select" ? (
                <Select value={values[f.name] ?? ""} onValueChange={(v) => set(f.name, v)}>
                  <SelectTrigger id={f.name}>
                    <SelectValue placeholder={f.placeholder ?? "—"} />
                  </SelectTrigger>
                  <SelectContent>
                    {f.options?.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : f.type === "date" ? (
                <DatePicker
                  id={f.name}
                  value={values[f.name] ?? ""}
                  onChange={(v) => set(f.name, v)}
                />
              ) : (
                <Input
                  id={f.name}
                  type={f.type ?? "text"}
                  value={values[f.name] ?? ""}
                  onChange={(e) => set(f.name, e.target.value)}
                  placeholder={f.placeholder}
                />
              )}
            </div>
            ),
          )}
        </div>
      </FormDialogScaffold>
    </Dialog>
  );
}
