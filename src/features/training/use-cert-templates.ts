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

export const HOSPITAL_CERT_TEMPLATES: CertTemplateInput[] = [
  {
    name: "Giấy Chứng Nhận Đào Tạo Liên Tục (CME) - Chuẩn BVĐK Trung ương Cần Thơ",
    is_default: true,
    logo_url: null,
    header_title: "GIẤY CHỨNG NHẬN",
    subtitle: "ĐÀO TẠO Y KHOA LIÊN TỤC (CME)",
    intro_text: "GIÁM ĐỐC BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ CHỨNG NHẬN",
    body_text: "Đã hoàn thành khóa đào tạo bồi dưỡng chuyên môn:",
    footer_note:
      "Chứng nhận được cấp theo Thông tư số 22/2013/TT-BYT và Thông tư số 26/2020/TT-BYT của Bộ Y tế. Mã cơ sở đào tạo liên tục: C01.27. Có giá trị duy trì Giấy phép hành nghề khám bệnh, chữa bệnh trên toàn quốc.",
    issuer_name: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    issuer_title: "BỘ Y TẾ — TRUNG TÂM ĐÀO TẠO & CHỈ ĐẠO TUYẾN (MÃ C01.27)",
    signer_name: "BS.CKII. NGUYỄN TRI THỨC",
    signer_title: "GIÁM ĐỐC BỆNH VIỆN",
    signer_location: "Cần Thơ",
    primary_color: "#0d5c91",

    agency_name: "BỘ Y TẾ",
    hospital_name: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    center_name: "TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN",
    facility_code: "Mã cơ sở đào tạo liên tục: C01.27",
    national_title: "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    national_motto: "Độc lập – Tự do – Hạnh phúc",
    show_national_header: true,
    student_info_format: "Mã học viên: {{student_code}} · Đơn vị công tác: Ngành Y tế / Tự do",
    course_detail_format: "Mã lớp: {{class_code}} · Thời lượng: 120 tiết (24 tín chỉ CME) · Xếp loại: GIỎI",
    second_signer_enabled: true,
    second_signer_title: "TRƯỞNG TRUNG TÂM ĐÀO TẠO & CĐT",
    second_signer_name: "BS.CKII. HUỲNH VĂN DŨNG",
    show_red_seal: true,
    seal_text: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    show_qr_code: true,
    qr_note: "Quét mã QR để xác thực văn bằng gốc",
    cert_number_prefix: "BVCT-CME-{{year}}",
    log_book_prefix: "C01.27/{{year}}/CN-{{number}}",
    secondary_color: "#b45309",
    border_style: "DOUBLE_GOLD",
    bg_pattern: "GUILLOCHE",
  },
  {
    name: "Giấy Xác Nhận Thực Hành Khám Bệnh, Chữa Bệnh Cấp Giấy Phép Hành Nghề (NĐ 96/2023/NĐ-CP)",
    is_default: false,
    logo_url: null,
    header_title: "GIẤY XÁC NHẬN",
    subtitle: "HOÀN THÀNH QUÁ TRÌNH THỰC HÀNH KHÁM BỆNH, CHỮA BỆNH",
    intro_text: "GIÁM ĐỐC BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ XÁC NHẬN",
    body_text: "Đã hoàn thành thời gian thực hành chuyên môn khám bệnh, chữa bệnh tại bệnh viện:",
    footer_note:
      "Xác nhận theo Luật Khám bệnh, chữa bệnh số 15/2023/QH15 và Nghị định số 96/2023/NĐ-CP phục vụ hồ sơ đề nghị cấp mới / gia hạn Giấy phép hành nghề khám bệnh, chữa bệnh.",
    issuer_name: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    issuer_title: "BỘ Y TẾ — HỘI ĐỒNG ĐÀO TẠO & THỰC HÀNH Y KHOA",
    signer_name: "BS.CKII. NGUYỄN TRI THỨC",
    signer_title: "GIÁM ĐỐC BỆNH VIỆN",
    signer_location: "Cần Thơ",
    primary_color: "#065f46",

    agency_name: "BỘ Y TẾ",
    hospital_name: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    center_name: "HỘI ĐỒNG ĐÀO TẠO VÀ THỰC HÀNH LÂM SÀNG",
    facility_code: "Cơ sở thực hành KBCB mã số: C01.27",
    national_title: "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    national_motto: "Độc lập – Tự do – Hạnh phúc",
    show_national_header: true,
    student_info_format: "Mã bác sĩ/học viên: {{student_code}} · Nơi tốt nghiệp: Đại học Y Dược",
    course_detail_format: "Thời gian thực hành: 12 tháng (Bác sĩ Y khoa) · Đánh giá năng lực: ĐẠT YÊU CẦU",
    second_signer_enabled: true,
    second_signer_title: "CHỦ TỊCH HỘI ĐỒNG THỰC HÀNH",
    second_signer_name: "TS.BS. NGUYỄN VĂN THÀNH",
    show_red_seal: true,
    seal_text: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    show_qr_code: true,
    qr_note: "Quét mã QR để tra cứu quá trình thực hành",
    cert_number_prefix: "XN-THKBCB-{{year}}",
    log_book_prefix: "BVCT/{{year}}/TH-{{number}}",
    secondary_color: "#b45309",
    border_style: "DOUBLE_GOLD",
    bg_pattern: "GUILLOCHE",
  },
  {
    name: "Chứng Chỉ Chuyển Giao Gói Kỹ Thuật & Đề Án 1816",
    is_default: false,
    logo_url: null,
    header_title: "CHỨNG CHỈ ĐÀO TẠO",
    subtitle: "CHUYỂN GIAO GÓI KỸ THUẬT CHUYÊN SÂU & ĐỀ ÁN 1816",
    intro_text: "GIÁM ĐỐC BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ CHỨNG NHẬN",
    body_text: "Đã hoàn thành tiếp nhận và thực hành độc lập gói kỹ thuật chuyên môn:",
    footer_note:
      "Chứng chỉ cấp theo Quyết định giao nhiệm vụ Đề án 1816 và Chỉ đạo tuyến khám chữa bệnh của Bộ Y tế cho Bệnh viện Đa khoa Trung ương Cần Thơ.",
    issuer_name: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    issuer_title: "BỘ Y TẾ — PHÒNG CHỈ ĐẠO TUYẾN & ĐÀO TẠO",
    signer_name: "BS.CKII. NGUYỄN TRI THỨC",
    signer_title: "GIÁM ĐỐC BỆNH VIỆN",
    signer_location: "Cần Thơ",
    primary_color: "#991b1b",

    agency_name: "BỘ Y TẾ",
    hospital_name: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    center_name: "PHÒNG CHỈ ĐẠO TUYẾN & ĐÀO TẠO",
    facility_code: "Đơn vị chuyển giao tuyến cuối Đồng bằng Sông Cửu Long",
    national_title: "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    national_motto: "Độc lập – Tự do – Hạnh phúc",
    show_national_header: true,
    student_info_format: "Cán bộ y tế: {{student_name}} · Đơn vị cử đi học: Bệnh viện Tuyến dưới",
    course_detail_format: "Gói kỹ thuật: {{class_name}} · Thời lượng: 03 tháng thực hành chuyển giao",
    second_signer_enabled: true,
    second_signer_title: "TRƯỞNG PHÒNG CHỈ ĐẠO TUYẾN",
    second_signer_name: "BS.CKII. PHẠM THANH PHONG",
    show_red_seal: true,
    seal_text: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    show_qr_code: true,
    qr_note: "Quét mã QR để xác thực chứng chỉ chuyển giao",
    cert_number_prefix: "CC-1816-{{year}}",
    log_book_prefix: "1816/{{year}}/CC-{{number}}",
    secondary_color: "#b45309",
    border_style: "DOUBLE_GOLD",
    bg_pattern: "GUILLOCHE",
  },
  {
    name: "Giấy Chứng Nhận Tham Gia Hội Nghị / Tập Huấn Khoa Học Y Dược",
    is_default: false,
    logo_url: null,
    header_title: "GIẤY CHỨNG NHẬN",
    subtitle: "THAM GIA HỘI NGHỊ KHOA HỌC & TẬP HUẤN Y KHOA",
    intro_text: "BAN TỔ CHỨC HỘI NGHỊ BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ CHỨNG NHẬN",
    body_text: "Đã tham dự và hoàn thành chương trình tập huấn khoa học:",
    footer_note:
      "Cấp tích lũy giờ tín chỉ đào tạo liên tục (CME) theo quy định đào tạo y khoa liên tục của Bộ Y tế.",
    issuer_name: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    issuer_title: "BỘ Y TẾ — BAN TỔ CHỨC HỘI THẢO KHOA HỌC",
    signer_name: "BS.CKII. NGUYỄN TRI THỨC",
    signer_title: "CHỦ TỊCH HỘI ĐỒNG KHOA HỌC / GIÁM ĐỐC",
    signer_location: "Cần Thơ",
    primary_color: "#6b21a8",

    agency_name: "BỘ Y TẾ",
    hospital_name: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    center_name: "HỘI ĐỒNG KHOA HỌC CÔNG NGHỆ BỆNH VIỆN",
    facility_code: "Hội thảo khoa học y khoa khu vực ĐBSCL",
    national_title: "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    national_motto: "Độc lập – Tự do – Hạnh phúc",
    show_national_header: true,
    student_info_format: "Đại biểu: {{student_name}} · Mã đại biểu: {{student_code}}",
    course_detail_format: "Chương trình: {{class_name}} · Thời lượng: 08 tiết CME",
    second_signer_enabled: true,
    second_signer_title: "TRƯỞNG BAN TỔ CHỨC",
    second_signer_name: "TS.BS. LÊ HOÀNG TÚ",
    show_red_seal: true,
    seal_text: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    show_qr_code: true,
    qr_note: "Quét mã QR để xác thực chứng nhận tham dự",
    cert_number_prefix: "CN-HN-{{year}}",
    log_book_prefix: "HN/{{year}}/CN-{{number}}",
    secondary_color: "#b45309",
    border_style: "DOUBLE_GOLD",
    bg_pattern: "GUILLOCHE",
  },
];

export const DEFAULT_CERT_TEMPLATE: CertTemplateInput = HOSPITAL_CERT_TEMPLATES[0];

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("read error"));
    reader.readAsDataURL(file);
  });
}
