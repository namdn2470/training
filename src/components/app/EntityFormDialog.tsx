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
  colSpan?: 1 | 2 | 3 | 4;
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
  dialogClassName,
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
  dialogClassName?: string;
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

  const getColSpanClass = (span?: 1 | 2 | 3 | 4) => {
    if (span === 4) return "col-span-1 sm:col-span-2 lg:col-span-4";
    if (span === 3) return "col-span-1 sm:col-span-2 lg:col-span-3";
    if (span === 2) return "col-span-1 sm:col-span-2 lg:col-span-2";
    return "col-span-1 sm:col-span-1 lg:col-span-1";
  };

  const isLargeForm = fields.length > 6 || fields.some((f) => f.type === "section");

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
        className={dialogClassName ?? (isLargeForm ? "sm:max-w-4xl lg:max-w-5xl w-[95vw]" : "sm:max-w-lg")}
        title={title}
        description={description}
        onSubmit={handleSubmit}
        footer={
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)} className="text-xs h-9 px-4">
              {t("common.cancel")}
            </Button>
            <Button type="submit" size="sm" className="text-xs h-9 px-5 bg-blue-600 hover:bg-blue-700 text-white font-bold">
              {submitLabel ?? t("common.save")}
            </Button>
          </>
        }
      >
        <div className={isLargeForm ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" : "grid grid-cols-2 gap-3"}>
          {fields.map((f) =>
            f.type === "section" ? (
              <div
                key={f.name}
                className="col-span-full mt-2.5 first:mt-0 pt-2 border-t first:border-t-0 flex items-center gap-1.5"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  {f.label}
                </p>
              </div>
            ) : (
              <div key={f.name} className={getColSpanClass(f.colSpan)}>
                <Label htmlFor={f.name} className="mb-1 block text-xs font-semibold">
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
                    className="text-xs resize-y min-h-[52px]"
                  />
                ) : f.type === "select" ? (
                  <Select value={values[f.name] ?? ""} onValueChange={(v) => set(f.name, v)}>
                    <SelectTrigger id={f.name} className="h-8 text-xs">
                      <SelectValue placeholder={f.placeholder ?? "—"} />
                    </SelectTrigger>
                    <SelectContent>
                      {f.options?.map((o) => (
                        <SelectItem key={o.value} value={o.value} className="text-xs">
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
                    className="h-8 text-xs"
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
