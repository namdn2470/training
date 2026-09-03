import { useEffect, useState } from "react";

export interface PortalStatItem {
  id: string;
  number: string;
  label: string;
}

export interface PortalHighlightItem {
  id: string;
  title: string;
  subtitle: string;
}

export interface PortalProgramItem {
  id: string;
  title: string;
  description: string;
  feeNote: string;
}

export interface PortalDossierItem {
  id: string;
  title: string;
  description: string;
}

export interface PortalStepItem {
  id: string;
  stepNumber: string;
  title: string;
  description: string;
}

export interface PublicPortalConfig {
  hospitalName: string;
  subTitle: string;
  facilityCode: string;
  tagline: string;
  websiteUrl: string;
  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  hospitalOverview: string;
  bannerAnnouncement: string;
  hotline: string;
  email: string;
  address: string;
  workingHours: string;
  showStatsBanner: boolean;
  stats: PortalStatItem[];
  showHospitalIntro: boolean;
  highlights: PortalHighlightItem[];
  showProgramsSection: boolean;
  programs: PortalProgramItem[];
  showDossierSection: boolean;
  dossierItems: PortalDossierItem[];
  showAdmissionSteps: boolean;
  steps: PortalStepItem[];
  primaryColor: string;
}

export const DEFAULT_PORTAL_CONFIG: PublicPortalConfig = {
  hospitalName: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
  subTitle: "TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN",
  facilityCode: "Mã cơ sở đào tạo liên tục Bộ Y tế: C01.27",
  tagline: "Đơn vị hạt nhân y tế chuyên sâu vùng Đồng bằng sông Cửu Long",
  websiteUrl: "http://bvtwct.vn/",
  heroBadge: "Cơ Sở Đào Tạo Y Khoa Liên Tục Chuẩn Bộ Y Tế",
  heroTitle: "CỔNG TUYỂN SINH & TIẾP NHẬN HỒ SƠ ĐÀO TẠO Y KHOA TRỰC TUYẾN",
  heroDescription:
    "Bệnh viện Đa khoa Trung ương Cần Thơ thông báo tuyển sinh liên tục các khóa đào tạo thực hành khám bệnh, chữa bệnh cấp Giấy phép hành nghề, đào tạo y khoa liên tục (CME) cấp chứng chỉ chuẩn Bộ Y tế và chuyển giao gói kỹ thuật chuyên sâu Đề án 1816 cho cán bộ y tế khu vực Đồng bằng sông Cửu Long và toàn quốc.",
  hospitalOverview:
    "Bệnh viện Đa khoa Trung ương Cần Thơ là bệnh viện chuyên khoa - đa khoa hạng I trực thuộc Bộ Y tế, giữ vai trò hạt nhân y tế chuyên sâu của vùng Đồng bằng sông Cửu Long với quy mô hơn 1.200 giường bệnh nội trú, hệ thống trang thiết bị chẩn đoán & điều trị tối tân (MRI 3.0T, CT 128 lát cắt, Cathlab can thiệp tim mạch, phòng mổ Hybrid...). Trung tâm Đào tạo và Chỉ đạo tuyến của Bệnh viện là cơ sở đào tạo liên tục uy tín hàng đầu, được Bộ Y tế cấp mã C01.27.",
  bannerAnnouncement:
    "🔔 Tuyển sinh các lớp đào tạo chuyên môn y khoa & cấp chứng chỉ CME năm 2026. Học viên nộp hồ sơ, ký hợp đồng và thanh toán trực tuyến 100%.",
  hotline: "0292.3820.071 — 0918.247.000",
  email: "daotao.bvtwct@gmail.com",
  address: "Số 315 Nguyễn Văn Linh, Phường An Khánh, Quận Ninh Kiều, TP. Cần Thơ",
  workingHours: "Thứ 2 – Thứ 6: 07:00 – 17:00 (Nghỉ Thứ 7, Chủ Nhật)",
  showStatsBanner: true,
  stats: [
    { id: "stat-1", number: "15.000+", label: "Học viên & Bác sĩ tốt nghiệp" },
    { id: "stat-2", number: "120+", label: "Chuyên đề CME & Gói kỹ thuật" },
    { id: "stat-3", number: "100%", label: "Chứng chỉ chuẩn Bộ Y tế (C01.27)" },
    { id: "stat-4", number: "50+", label: "Bệnh viện tuyến dưới tiếp nhận" },
  ],
  showHospitalIntro: true,
  highlights: [
    { id: "hl-1", title: "Quy mô 1.200+ Giường bệnh", subtitle: "Hơn 40 khoa phòng lâm sàng" },
    { id: "hl-2", title: "Trang thiết bị hiện đại bậc nhất", subtitle: "Cathlab, MRI 3.0T, Phòng mổ Hybrid" },
    { id: "hl-3", title: "Giảng viên chuyên gia đầu ngành", subtitle: "Tiến sĩ, BSCKII, Thầy thuốc ưu tú" },
  ],
  showProgramsSection: true,
  programs: [
    {
      id: "prog-1",
      title: "Thực Hành Khám Chữa Bệnh Cấp GPHN",
      description: "Đào tạo thực hành lâm sàng cho Bác sĩ (18 tháng), Điều dưỡng & KTV (06 - 09 tháng) theo Luật Khám bệnh, chữa bệnh 2023.",
      feeNote: "Đơn giá: 3.000.000 đ/tháng",
    },
    {
      id: "prog-2",
      title: "Đào Tạo Y Khoa Liên Tục (CME Ngắn Hạn)",
      description: "Cập nhật kiến thức y khoa, kiểm soát nhiễm khuẩn, cấp cứu phản vệ, siêu âm bụng, nội soi khớp (Cấp chứng chỉ CME C01.27).",
      feeNote: "Thời lượng: 24 - 240 tiết CME",
    },
    {
      id: "prog-3",
      title: "Điều Dưỡng, Y Sĩ & Kỹ Thuật Viên",
      description: "Gây mê hồi sức, lọc máu hấp phụ Resin, kỹ thuật bó bột bất động, phục hồi chức năng và chăm sóc người bệnh toàn diện.",
      feeNote: "Đơn giá: 2.000.000 đ/tháng",
    },
    {
      id: "prog-4",
      title: "Chuyển Giao Gói Kỹ Thuật (Đề Án 1816)",
      description: "Can thiệp tim mạch (Cathlab), phẫu thuật thay khớp, nội soi can thiệp đường tiêu hóa cho bệnh viện tuyến dưới ĐBSCL.",
      feeNote: "Chỉ đạo tuyến & Cầm tay chỉ việc",
    },
  ],
  showDossierSection: true,
  dossierItems: [
    { id: "dos-1", title: "1. Đơn đăng ký học", description: "Điền trực tuyến và ký chữ ký điện tử trực tiếp trên hệ thống." },
    { id: "dos-2", title: "2. Bằng tốt nghiệp chuyên môn", description: "Bản sao công chứng bằng Bác sĩ, Dược sĩ, Cử nhân điều dưỡng, KTV..." },
    { id: "dos-3", title: "3. Căn cước công dân (CCCD)", description: "Bản sao công chứng CCCD gắn chip còn thời hạn sử dụng." },
    { id: "dos-4", title: "4. Quyết định cử đi học (nếu có)", description: "Giấy giới thiệu hoặc Quyết định cử đi học của cơ quan công tác." },
    { id: "dos-5", title: "5. Ảnh thẻ 3x4 (Áo blouse)", description: "02 ảnh 3x4 nền trắng, trang phục y tế blouse trắng chụp trong 06 tháng." },
    { id: "dos-6", title: "6. Chứng chỉ hành nghề (nếu có)", description: "Bản sao Giấy phép hành nghề đã được cấp đối với học viên học CME nâng cao." },
  ],
  showAdmissionSteps: true,
  steps: [
    { id: "step-1", stepNumber: "01", title: "Chọn Lớp & Điền Hồ Sơ", description: "Lựa chọn lớp đào tạo phù hợp, điền thông tin cá nhân và thông tin chuyên môn." },
    { id: "step-2", stepNumber: "02", title: "Ký Hợp Đồng Điện Tử", description: "Xem hợp đồng đào tạo chuẩn BV và ký chữ ký điện tử trực tiếp trên màn hình." },
    { id: "step-3", stepNumber: "03", title: "Thanh Toán Học Phí Online", description: "Quét mã VietQR tự động để nộp học phí và nhận biên lai điện tử tức thì." },
    { id: "step-4", stepNumber: "04", title: "Nhận Giấy Báo Nhập Học", description: "Hệ thống cấp Giấy báo nhập học có mã QR xác thực và hướng dẫn tham gia khai giảng." },
  ],
  primaryColor: "#0d5c91",
};

const STORAGE_KEY = "hospital_public_portal_config_v4";

export function getPortalConfig(): PublicPortalConfig {
  if (typeof window === "undefined") return DEFAULT_PORTAL_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PORTAL_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PORTAL_CONFIG,
      ...parsed,
      stats: parsed.stats && Array.isArray(parsed.stats) && parsed.stats.length > 0 ? parsed.stats : DEFAULT_PORTAL_CONFIG.stats,
      highlights: parsed.highlights && Array.isArray(parsed.highlights) && parsed.highlights.length > 0 ? parsed.highlights : DEFAULT_PORTAL_CONFIG.highlights,
      programs: parsed.programs && Array.isArray(parsed.programs) && parsed.programs.length > 0 ? parsed.programs : DEFAULT_PORTAL_CONFIG.programs,
      dossierItems: parsed.dossierItems && Array.isArray(parsed.dossierItems) && parsed.dossierItems.length > 0 ? parsed.dossierItems : DEFAULT_PORTAL_CONFIG.dossierItems,
      steps: parsed.steps && Array.isArray(parsed.steps) && parsed.steps.length > 0 ? parsed.steps : DEFAULT_PORTAL_CONFIG.steps,
    };
  } catch {
    return DEFAULT_PORTAL_CONFIG;
  }
}

export function savePortalConfig(config: PublicPortalConfig): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  window.dispatchEvent(new CustomEvent("portal-config-updated", { detail: config }));
}

export function resetPortalConfig(): PublicPortalConfig {
  if (typeof window === "undefined") return DEFAULT_PORTAL_CONFIG;
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new CustomEvent("portal-config-updated", { detail: DEFAULT_PORTAL_CONFIG }));
  return DEFAULT_PORTAL_CONFIG;
}

export function usePortalConfig() {
  const [config, setConfig] = useState<PublicPortalConfig>(getPortalConfig);

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<PublicPortalConfig>;
      setConfig(customEvent.detail || getPortalConfig());
    };
    window.addEventListener("portal-config-updated", handler);
    return () => window.removeEventListener("portal-config-updated", handler);
  }, []);

  return config;
}
