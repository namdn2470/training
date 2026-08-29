/**
 * Intake-stage edit dialog: only the information the applicant declared.
 * Deliberately contains no approval / contract / payment control — those
 * belong to the staff review dialog (application-review-form.tsx).
 */

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getRepositories } from "@/data/repository-provider";
import type {
  ApplicantType,
  ApplicationRecord,
} from "@/data/contracts/training-registration-repository";
import { APPLICANT_TYPE_LABEL } from "@/features/registration/format";
import { useReferralUnits } from "@/features/referral/use-referral";
import { ApplicationAttachments } from "@/features/registration/ApplicationAttachments";

const APPLICANT_TYPES: ApplicantType[] = ["STAFF_FEE", "FINAL_YEAR_STUDENT", "INTERN", "OTHER"];

/** Sentinel for "no organisation selected" — Radix Select forbids empty values. */
const NO_ORG = "__NONE__";


export function ApplicantEditDialog({
  application,
  open,
  onOpenChange,
}: {
  application: ApplicationRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState("");
  const [citizenId, setCitizenId] = useState("");
  const [applicantType, setApplicantType] = useState<ApplicantType>("STAFF_FEE");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [organization, setOrganization] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [internalNote, setInternalNote] = useState("");

  const units = useReferralUnits(application?.tenantId ?? null);
  const organizationOptions = useMemo(() => {
    const names = (units.data ?? []).map((u) => u.name).filter(Boolean);
    const current = application?.organization?.trim();
    if (current && !names.includes(current)) names.unshift(current);
    return Array.from(new Set(names));
  }, [units.data, application?.organization]);

  useEffect(() => {
    if (!application) return;
    setFullName(application.fullName ?? "");
    setCitizenId(application.citizenId ?? "");
    setApplicantType(application.applicantType);
    setEmail(application.email ?? "");
    setPhone(application.phone ?? "");
    setOrganization(application.organization ?? "");
    setJobTitle(application.jobTitle ?? "");
    setAddress(application.address ?? "");
    setNote(application.note ?? "");
    setInternalNote(application.internalNote ?? "");
  }, [application]);


  const save = useMutation({
    mutationFn: async () => {
      if (!application) return;
      if (!fullName.trim()) {
        throw new Error("VALIDATION_ERROR");
      }
      const res = await getRepositories().trainingRegistration.updateApplicantInfo({
        applicationId: application.id,
        fullName: fullName.trim(),
        citizenId: citizenId.trim() || null,
        applicantType,
        email: email.trim() || null,
        phone: phone.trim() || null,
        organization: organization === NO_ORG ? null : organization.trim() || null,
        jobTitle: jobTitle.trim() || null,
        address: address.trim() || null,
        note: note.trim() || null,
        internalNote: internalNote.trim() || null,
      });
      if (!res.ok) throw new Error(res.error.code);
    },
    onSuccess: () => {
      toast.success("Đã cập nhật thông tin hồ sơ.");
      void queryClient.invalidateQueries({ queryKey: ["training-applications"] });
      onOpenChange(false);
    },
    onError: () => toast.error("Không lưu được. Kiểm tra họ tên và số CCCD."),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Sửa thông tin hồ sơ</DialogTitle>
          <DialogDescription>
            {application ? `${application.code} · ${application.classCode ?? ""}` : ""} — chỉnh sửa
            thông tin do người nộp khai báo.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="edit-fullname">Họ và tên *</Label>
            <Input
              id="edit-fullname"
              className="h-11"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-cccd">Số CCCD</Label>
            <Input
              id="edit-cccd"
              className="h-11"
              value={citizenId}
              onChange={(e) => setCitizenId(e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Loại đối tượng</Label>
            <Select
              value={applicantType}
              onValueChange={(v) => setApplicantType(v as ApplicantType)}
            >
              <SelectTrigger className="h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {APPLICANT_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {APPLICANT_TYPE_LABEL[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Đơn vị công tác</Label>
            <Select value={organization || NO_ORG} onValueChange={setOrganization}>
              <SelectTrigger className="h-11">
                <SelectValue placeholder="Chọn đơn vị trong danh mục" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_ORG}>Chưa xác định</SelectItem>
                {organizationOptions.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-job">Chức danh</Label>
            <Input
              id="edit-job"
              className="h-11"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-email">Email</Label>
            <Input
              id="edit-email"
              className="h-11"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-phone">Số điện thoại</Label>
            <Input
              id="edit-phone"
              className="h-11"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="edit-address">Địa chỉ</Label>
            <Input
              id="edit-address"
              className="h-11"
              placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="edit-note">Ghi chú của người nộp</Label>
            <Textarea
              id="edit-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="edit-internal-note">Ghi chú nội bộ (không hiển thị cho học viên)</Label>
            <Textarea
              id="edit-internal-note"
              rows={3}
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
            />
          </div>
          {application ? (
            <div className="sm:col-span-2">
              <ApplicationAttachments application={application} />
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          <Button className="h-11" disabled={save.isPending} onClick={() => save.mutate()}>
            <Save className="mr-2 size-4" /> Lưu thông tin
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
