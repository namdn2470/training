/**
 * Staff-side review form — deliberately separate from the learner-facing
 * RegistrationForm. Learners only declare their profile; staff verify the
 * contract, adjust the tuition fee, confirm the transfer and decide.
 */

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, FileSignature, Save, Wallet, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getRepositories } from "@/data/repository-provider";
import type { ApplicationRecord } from "@/data/contracts/training-registration-repository";
import {
  APPLICANT_TYPE_SHORT,
  APPLICATION_STATUS_LABEL,
  formatCurrencyVnd,
  PAYMENT_STATUS_LABEL,
} from "@/features/registration/format";

export function ApplicationReviewDialog({
  application,
  open,
  onOpenChange,
}: {
  application: ApplicationRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [fee, setFee] = useState("0");
  const [contractRequired, setContractRequired] = useState(false);
  const [contractSigned, setContractSigned] = useState(false);
  const [contractNote, setContractNote] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [externalId, setExternalId] = useState("");

  useEffect(() => {
    if (!application) return;
    setFee(String(application.feeAmount ?? 0));
    setContractRequired(application.contractRequired);
    setContractSigned(application.contractSigned);
    setContractNote(application.contractNote ?? "");
    setReviewNote(application.reviewNote ?? "");
    setExternalId("");
  }, [application]);

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ["training-applications"] });
  }

  const repo = () => getRepositories().trainingRegistration;

  const saveReview = useMutation({
    mutationFn: async () => {
      if (!application) return;
      const amount = Number(fee.replace(/[^\d]/g, "")) || 0;
      const res = await repo().updateApplicationReview({
        applicationId: application.id,
        feeAmount: amount,
        contractRequired,
        contractNote: contractNote.trim() || null,
        reviewNote: reviewNote.trim() || null,
      });
      if (!res.ok) throw new Error(res.error.code);
      if (contractSigned !== application.contractSigned) {
        const r2 = await repo().setContractSigned(
          application.id,
          contractSigned,
          contractNote.trim() || null,
        );
        if (!r2.ok) throw new Error(r2.error.code);
      }
    },
    onSuccess: () => {
      toast.success("Đã lưu kết quả thẩm định hồ sơ.");
      invalidate();
    },
    onError: () => toast.error("Không lưu được thẩm định. Kiểm tra lại học phí và trạng thái."),
  });

  const confirmPayment = useMutation({
    mutationFn: async () => {
      if (!application) return;
      const res = await repo().confirmPayment(application.id, externalId.trim() || null);
      if (!res.ok) throw new Error(res.error.code);
    },
    onSuccess: () => {
      toast.success("Đã xác nhận nhận đủ học phí.");
      invalidate();
    },
    onError: () => toast.error("Không xác nhận được thanh toán."),
  });

  const approve = useMutation({
    mutationFn: async () => {
      if (!application) return;
      const res = await repo().approveApplication(application.id, reviewNote.trim() || null);
      if (!res.ok) throw new Error(res.error.code);
    },
    onSuccess: () => {
      toast.success("Đã duyệt hồ sơ và ghi danh học viên vào lớp.");
      invalidate();
      onOpenChange(false);
    },
    onError: () => toast.error("Không duyệt được hồ sơ. Kiểm tra hợp đồng và thanh toán."),
  });

  const reject = useMutation({
    mutationFn: async () => {
      if (!application) return;
      const res = await repo().rejectApplication(
        application.id,
        reviewNote.trim() || "Không đủ điều kiện",
      );
      if (!res.ok) throw new Error(res.error.code);
    },
    onSuccess: () => {
      toast.success("Đã từ chối hồ sơ.");
      invalidate();
      onOpenChange(false);
    },
    onError: () => toast.error("Không từ chối được hồ sơ."),
  });

  const busy =
    saveReview.isPending || confirmPayment.isPending || approve.isPending || reject.isPending;
  const locked =
    application?.status === "APPROVED" ||
    application?.status === "REJECTED" ||
    application?.status === "CANCELLED";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Thẩm định hồ sơ đăng ký</DialogTitle>
          <DialogDescription>
            {application
              ? `${application.code} · ${application.fullName} · ${APPLICANT_TYPE_SHORT[application.applicantType]}`
              : ""}
          </DialogDescription>
        </DialogHeader>

        {application ? (
          <div className="space-y-5">
            <dl className="grid gap-1 rounded-lg border border-border bg-muted/40 p-3 text-sm">
              <Row label="Lớp" value={`${application.classCode} — ${application.className}`} />
              <Row label="CCCD" value={application.citizenId ?? "—"} />
              <Row
                label="Liên hệ"
                value={[application.email, application.phone].filter(Boolean).join(" · ") || "—"}
              />
              <Row label="Trạng thái" value={APPLICATION_STATUS_LABEL[application.status]} />
              <Row
                label="Thanh toán"
                value={
                  application.paymentStatus
                    ? `${PAYMENT_STATUS_LABEL[application.paymentStatus]}${application.paymentReference ? ` · ${application.paymentReference}` : ""}`
                    : "Không có khoản thu"
                }
              />
            </dl>

            <section className="space-y-2">
              <Label htmlFor="review-fee">Học phí áp dụng (VNĐ)</Label>
              <Input
                id="review-fee"
                className="h-11"
                inputMode="numeric"
                value={fee}
                disabled={locked}
                onChange={(e) => setFee(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Mức hiện tại: {formatCurrencyVnd(application.feeAmount)}. Cán bộ có thể điều chỉnh
                theo ngành học/nhóm đối tượng trước khi học viên chuyển khoản.
              </p>
            </section>

            <section className="space-y-3 rounded-lg border border-border p-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <FileSignature className="size-4" /> Hợp đồng đào tạo
              </h3>
              <div className="flex min-h-11 items-center justify-between gap-3">
                <Label htmlFor="contract-required">Yêu cầu hợp đồng</Label>
                <Switch
                  id="contract-required"
                  checked={contractRequired}
                  disabled={locked}
                  onCheckedChange={setContractRequired}
                />
              </div>
              <div className="flex min-h-11 items-center justify-between gap-3">
                <Label htmlFor="contract-signed">Đã ký hợp đồng</Label>
                <Switch
                  id="contract-signed"
                  checked={contractSigned}
                  disabled={locked || !contractRequired}
                  onCheckedChange={setContractSigned}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contract-note">Ghi chú hợp đồng</Label>
                <Input
                  id="contract-note"
                  className="h-11"
                  maxLength={300}
                  value={contractNote}
                  disabled={locked}
                  onChange={(e) => setContractNote(e.target.value)}
                  placeholder="VD: Hợp đồng số 12/HĐĐT ngày 20/08"
                />
              </div>
            </section>

            <section className="space-y-2 rounded-lg border border-border p-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Wallet className="size-4" /> Đối soát thanh toán
              </h3>
              <Label htmlFor="external-id">Mã giao dịch / chứng từ</Label>
              <Input
                id="external-id"
                className="h-11"
                maxLength={120}
                value={externalId}
                disabled={locked}
                onChange={(e) => setExternalId(e.target.value)}
                placeholder="VD: FT2608271234"
              />
              <Button
                variant="outline"
                className="h-11 w-full"
                disabled={busy || locked || application.paymentStatus === "PAID"}
                onClick={() => confirmPayment.mutate()}
              >
                <Wallet className="mr-2 size-4" /> Xác nhận đã nhận đủ học phí
              </Button>
            </section>

            <section className="space-y-1.5">
              <Label htmlFor="review-note">Ý kiến thẩm định</Label>
              <Textarea
                id="review-note"
                rows={3}
                maxLength={500}
                value={reviewNote}
                disabled={locked}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Ghi nhận kết quả kiểm tra hồ sơ, lý do duyệt hoặc từ chối…"
              />
            </section>
          </div>
        ) : null}

        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button
            variant="outline"
            className="h-11"
            disabled={busy || locked}
            onClick={() => saveReview.mutate()}
          >
            <Save className="mr-2 size-4" /> Lưu thẩm định
          </Button>
          <Button
            variant="ghost"
            className="h-11 text-destructive"
            disabled={busy || locked}
            onClick={() => reject.mutate()}
          >
            <XCircle className="mr-2 size-4" /> Từ chối
          </Button>
          <Button className="h-11" disabled={busy || locked} onClick={() => approve.mutate()}>
            <CheckCircle2 className="mr-2 size-4" /> Duyệt &amp; ghi danh
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
