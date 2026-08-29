/**
 * Block A of the "Đăng ký khóa học" desk: a collapsible card grid of classes
 * currently open for registration. Each card opens the shared registration
 * form in a modal with the class pre-selected, so staff never leave the page.
 */

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronDown, ChevronUp, Clock, Inbox, MapPin, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getRepositories } from "@/data/repository-provider";
import type {
  OpenClassRecord,
  SubmitApplicationResult,
} from "@/data/contracts/training-registration-repository";
import { formatCurrencyVnd, formatDateVn } from "@/features/registration/format";
import { RegistrationForm, useOpenClasses } from "@/features/registration/registration-form";

function isClosed(c: OpenClassRecord): boolean {
  const full = c.quota > 0 && c.registered >= c.quota;
  const expired = Boolean(
    c.registrationDeadline && c.registrationDeadline.slice(0, 10) < new Date().toISOString().slice(0, 10),
  );
  return full || expired;
}

function useFeeRange(classId: string, fallback: number) {
  return useQuery({
    queryKey: ["registration-config", classId],
    queryFn: async () => {
      const res = await getRepositories().trainingRegistration.getRegistrationConfig(classId);
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
    select: (config) => {
      const fees = config.fees.map((f) => f.feeAmount);
      if (fees.length === 0) return { min: fallback, max: fallback };
      return { min: Math.min(...fees), max: Math.max(...fees) };
    },
  });
}

function FeeLabel({ classId, fallback }: { classId: string; fallback: number }) {
  const { data } = useFeeRange(classId, fallback);
  const min = data?.min ?? fallback;
  const max = data?.max ?? fallback;
  if (max <= 0) return <span className="text-sm font-semibold">Miễn phí</span>;
  return (
    <span className="text-sm font-semibold">
      {min === max
        ? formatCurrencyVnd(max)
        : `${formatCurrencyVnd(min)} – ${formatCurrencyVnd(max)}`}
      {min !== max ? (
        <span className="ml-1 text-xs font-normal text-muted-foreground">theo nhóm đối tượng</span>
      ) : null}
    </span>
  );
}

export function OpenClassCatalog({ onCreated }: { onCreated: (code: string) => void }) {
  const [open, setOpen] = useState(true);
  const [registering, setRegistering] = useState<OpenClassRecord | null>(null);
  const classesQuery = useOpenClasses();
  const classes = classesQuery.data ?? [];

  function handleSubmitted(result: SubmitApplicationResult) {
    setRegistering(null);
    onCreated(result.applicationCode);
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Khóa học đang mở đăng ký</h2>
          <p className="text-xs text-muted-foreground">
            Chọn khóa học và bấm “Đăng ký” để nhập hồ sơ ngay trên trang này.
          </p>
        </div>
        <Button variant="ghost" size="sm" className="h-9" onClick={() => setOpen((v) => !v)}>
          {open ? (
            <>
              Thu gọn <ChevronUp className="ml-1 size-4" />
            </>
          ) : (
            <>
              Mở rộng ({classes.length}) <ChevronDown className="ml-1 size-4" />
            </>
          )}
        </Button>
      </div>

      {open ? (
        classesQuery.isLoading ? (
          <p className="text-sm text-muted-foreground">Đang tải danh sách khóa học…</p>
        ) : classes.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
              <Inbox className="size-6" />
              Không có khóa học mới đang mở đăng ký.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {classes.map((c) => {
              const closed = isClosed(c);
              const remaining = c.quota > 0 ? Math.max(0, c.quota - c.registered) : null;
              return (
                <Card key={c.id} className="flex flex-col">
                  <CardContent className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">{c.code}</span>
                      <Badge variant={closed ? "secondary" : "outline"}>
                        {closed
                          ? "Đã đóng đăng ký"
                          : c.status === "IN_PROGRESS"
                            ? "Đang diễn ra"
                            : "Đang mở đăng ký"}
                      </Badge>
                    </div>
                    <h3 className="text-sm font-semibold leading-snug">{c.name}</h3>
                    <ul className="space-y-1.5 text-xs text-muted-foreground">
                      <li className="flex items-center gap-2">
                        <CalendarDays className="size-3.5 shrink-0" />
                        {formatDateVn(c.startDate)} – {formatDateVn(c.endDate)} · {c.totalHours} giờ
                      </li>
                      {c.location ? (
                        <li className="flex items-center gap-2">
                          <MapPin className="size-3.5 shrink-0" />
                          {c.location}
                        </li>
                      ) : null}
                      <li className="flex items-center gap-2">
                        <Users className="size-3.5 shrink-0" />
                        {c.quota > 0
                          ? `Còn ${remaining}/${c.quota} chỗ`
                          : `${c.registered} học viên đã đăng ký`}
                      </li>
                      <li className="flex items-center gap-2">
                        <Clock className="size-3.5 shrink-0" />
                        Hạn đăng ký:{" "}
                        {c.registrationDeadline ? formatDateVn(c.registrationDeadline) : "Không giới hạn"}
                      </li>
                    </ul>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <FeeLabel classId={c.id} fallback={c.tuitionFee} />
                      {closed ? null : (
                        <Button size="sm" onClick={() => setRegistering(c)}>
                          Đăng ký
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )
      ) : null}

      <Dialog
        open={Boolean(registering)}
        onOpenChange={(isOpen) => !isOpen && setRegistering(null)}
      >
        <DialogContent className="max-h-[88vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Đăng ký khóa học</DialogTitle>
          </DialogHeader>

          {registering ? (
            <RegistrationForm
              key={registering.id}
              classId={registering.id}
              submitLabel="Gửi đăng ký"
              onSubmitted={handleSubmitted}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
