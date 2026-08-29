import type { FormEvent, ReactNode } from "react";
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type FormDialogScaffoldProps = {
  className?: string;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer: ReactNode;
  onSubmit?: (e: FormEvent) => void;
};

/** Scrollable body + sticky footer so action buttons stay visible in tall forms. */
export function FormDialogScaffold({
  className,
  title,
  description,
  children,
  footer,
  onSubmit,
}: FormDialogScaffoldProps) {
  return (
    <DialogContent
      className={cn(
        "gap-0 p-0 flex flex-col max-h-[92dvh] overflow-y-auto overscroll-contain",
        className,
      )}
    >
      <DialogHeader className="shrink-0 px-4 sm:px-6 pt-4 sm:pt-6 pb-2 text-left">
        <DialogTitle>{title}</DialogTitle>
        {description ? <DialogDescription>{description}</DialogDescription> : null}
      </DialogHeader>
      <form onSubmit={onSubmit} className="flex flex-col">
        <div className="px-4 sm:px-6 pb-3">{children}</div>
        <DialogFooter className="shrink-0 border-t px-4 sm:px-6 py-3 bg-background gap-2 sm:justify-end">
          {footer}
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
