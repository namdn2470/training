/**
 * Per-class tuition tiers (Tier-1 configuration): each applicant group can have
 * its own fee and contract requirement. Opened from the class list row actions.
 */

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Coins, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getRepositories } from "@/data/repository-provider";
import type {
  ApplicantType,
  ClassFeeTier,
} from "@/data/contracts/training-registration-repository";
import { APPLICANT_TYPE_LABEL, formatCurrencyVnd } from "@/features/registration/format";

const APPLICANT_TYPES: ApplicantType[] = ["STAFF_FEE", "FINAL_YEAR_STUDENT", "INTERN", "OTHER"];

export function ClassFeeDialog({
  classId,
  className,
  defaultFee,
}: {
  classId: string;
  className: string;
  defaultFee: number;
}) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const [tiers, setTiers] = useState<ClassFeeTier[]>([]);

  const feesQuery = useQuery({
    queryKey: ["class-fees", classId],
    enabled: open,
    queryFn: async () => {
      const res = await getRepositories().trainingRegistration.listClassFees(classId);
      if (!res.ok) throw new Error(res.error.code);
      return res.value;
    },
  });

  useEffect(() => {
    const saved = feesQuery.data ?? [];
    setTiers(
      APPLICANT_TYPES.map((type) => {
        const found = saved.find((s) => s.applicantType === type);
        return {
          applicantType: type,
          feeAmount: found ? found.feeAmount : defaultFee,
          contractRequired: found ? found.contractRequired : type === "STAFF_FEE",
          note: found?.note ?? null,
        };
      }),
    );
  }, [feesQuery.data, defaultFee]);

  const save = useMutation({
    mutationFn: async () => {
      const res = await getRepositories().trainingRegistration.saveClassFees(classId, tiers);
      if (!res.ok) throw new Error(res.error.code);
    },
    onSuccess: () => {
      toast.success("Đã lưu học phí theo nhóm đối tượng.");
      void queryClient.invalidateQueries({ queryKey: ["class-fees", classId] });
      void queryClient.invalidateQueries({ queryKey: ["registration-config", classId] });
      setOpen(false);
    },
    onError: () => toast.error("Không lưu được biểu học phí."),
  });

  function update(type: ApplicantType, patch: Partial<ClassFeeTier>) {
    setTiers((prev) => prev.map((t) => (t.applicantType === type ? { ...t, ...patch } : t)));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" title="Học phí theo nhóm đối tượng">
          <Coins className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Học phí theo nhóm đối tượng</DialogTitle>
          <DialogDescription>
            Lớp {className} · học phí gốc {formatCurrencyVnd(defaultFee)}. Mức riêng theo nhóm sẽ
            được ưu tiên khi học viên nộp hồ sơ.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-3">
          {tiers.map((t) => (
            <li
              key={t.applicantType}
              className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[1.2fr_1fr_auto] sm:items-end"
            >
              <div className="text-sm font-medium">{APPLICANT_TYPE_LABEL[t.applicantType]}</div>
              <div className="space-y-1.5">
                <Label htmlFor={`cfee-${classId}-${t.applicantType}`}>Học phí (VNĐ)</Label>
                <Input
                  id={`cfee-${classId}-${t.applicantType}`}
                  className="h-11"
                  inputMode="numeric"
                  value={String(t.feeAmount)}
                  onChange={(e) =>
                    update(t.applicantType, {
                      feeAmount: Number(e.target.value.replace(/[^\d]/g, "")) || 0,
                    })
                  }
                />
              </div>
              <div className="flex min-h-11 items-center gap-2">
                <Switch
                  id={`ccontract-${classId}-${t.applicantType}`}
                  checked={t.contractRequired}
                  onCheckedChange={(v) => update(t.applicantType, { contractRequired: v })}
                />
                <Label htmlFor={`ccontract-${classId}-${t.applicantType}`}>Cần hợp đồng</Label>
              </div>
            </li>
          ))}
        </ul>
        <Button className="h-11" disabled={save.isPending} onClick={() => save.mutate()}>
          <Save className="mr-2 size-4" /> Lưu biểu học phí
        </Button>
      </DialogContent>
    </Dialog>
  );
}
