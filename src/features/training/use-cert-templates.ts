import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getRepositories } from "@/data/repository-provider";
import type {
  CertTemplateRecord,
  CertTemplateValues,
} from "@/data/contracts/training-certificate-repository";

export type CertTemplate = CertTemplateRecord;
export type CertTemplateInput = CertTemplateValues;

export function useCertTemplates(tenantId: string | null) {
  return useQuery({
    queryKey: ["cert-templates", tenantId],
    enabled: !!tenantId,
    queryFn: async (): Promise<CertTemplate[]> =>
      getRepositories().trainingCertificate.listTemplates(tenantId!),
  });
}

export function useDefaultCertTemplate(tenantId: string | null) {
  return useQuery({
    queryKey: ["cert-template-default", tenantId],
    enabled: !!tenantId,
    queryFn: async (): Promise<CertTemplate | null> =>
      getRepositories().trainingCertificate.getDefaultTemplate(tenantId!),
  });
}

export function useSaveCertTemplate(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: { id?: string; values: CertTemplateInput }) => {
      if (!tenantId) throw new Error("Thiếu tenant");
      return getRepositories().trainingCertificate.saveTemplate({
        tenantId,
        id: p.id,
        values: p.values,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cert-templates", tenantId] });
      qc.invalidateQueries({ queryKey: ["cert-template-default", tenantId] });
    },
  });
}

export function useDeleteCertTemplate(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await getRepositories().trainingCertificate.deleteTemplate(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cert-templates", tenantId] });
      qc.invalidateQueries({ queryKey: ["cert-template-default", tenantId] });
    },
  });
}

export function useSetDefaultCertTemplate(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await getRepositories().trainingCertificate.setDefaultTemplate(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cert-templates", tenantId] });
      qc.invalidateQueries({ queryKey: ["cert-template-default", tenantId] });
    },
  });
}

export const DEFAULT_CERT_TEMPLATE: CertTemplateInput = {
  name: "Mẫu mặc định",
  is_default: true,
  logo_url: null,
  header_title: "CHỨNG NHẬN",
  subtitle: "HOÀN THÀNH CHƯƠNG TRÌNH ĐÀO TẠO",
  intro_text: "Chứng nhận này được cấp cho",
  body_text: "đã hoàn thành lớp",
  footer_note: null,
  issuer_name: null,
  issuer_title: null,
  signer_name: null,
  signer_title: "Đại diện đơn vị",
  signer_location: null,
  primary_color: "#0f4c81",
};

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("read error"));
    reader.readAsDataURL(file);
  });
}
