import { useEffect, useState } from "react";

export interface PublicPortalConfig {
  hospitalName: string;
  subTitle: string;
  facilityCode: string;
  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  bannerAnnouncement: string;
  hotline: string;
  email: string;
  address: string;
  workingHours: string;
  showStatsBanner: boolean;
  stat1Number: string;
  stat1Label: string;
  stat2Number: string;
  stat2Label: string;
  stat3Number: string;
  stat3Label: string;
  stat4Number: string;
  stat4Label: string;
  showAdmissionSteps: boolean;
  primaryColor: string;
}

export const DEFAULT_PORTAL_CONFIG: PublicPortalConfig = {
  hospitalName: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
  subTitle: "Trung Tâm Đào Tạo & Chỉ Đạo Tuyến",
  facilityCode: "Mã cơ sở đào tạo liên tục Bộ Y tế: C01.27",
  heroBadge: "Cơ Sở Đào Tạo Y Khoa Liên Tục Chuẩn Bộ Y Tế",
  heroTitle: "Cổng Tuyển Sinh & Đào Tạo Y Khoa Trực Tuyến",
  heroDescription:
    "Tiếp nhận hồ sơ đăng ký đào tạo y khoa liên tục (CME), đào tạo thực hành khám bệnh chữa bệnh cấp Giấy phép hành nghề (Nghị định 96/2023/NĐ-CP) và chuyển giao gói kỹ thuật chuyên sâu Đề án 1816.",
  bannerAnnouncement:
    "🔔 Tuyển sinh các lớp đào tạo chuyên môn y khoa & cấp chứng chỉ CME năm 2026. Học viên nộp hồ sơ, ký hợp đồng và thanh toán trực tuyến 100%.",
  hotline: "0292.3820.071 — 0918.247.000",
  email: "daotao.bvtwct@gmail.com",
  address: "Số 315 Nguyễn Văn Linh, Phường An Khánh, Quận Ninh Kiều, TP. Cần Thơ",
  workingHours: "Thứ 2 – Thứ 6: 07:00 – 17:00 (Nghỉ Thứ 7, Chủ Nhật)",
  showStatsBanner: true,
  stat1Number: "15.000+",
  stat1Label: "Học viên & Y Bác sĩ đã tốt nghiệp",
  stat2Number: "120+",
  stat2Label: "Chuyên đề CME & Gói kỹ thuật",
  stat3Number: "100%",
  stat3Label: "Chứng chỉ cấp chuẩn Bộ Y tế (C01.27)",
  stat4Number: "50+",
  stat4Label: "Bệnh viện tuyến dưới tiếp nhận kỹ thuật",
  showAdmissionSteps: true,
  primaryColor: "#0d5c91",
};

const STORAGE_KEY = "hospital_public_portal_config_v1";

export function getPortalConfig(): PublicPortalConfig {
  if (typeof window === "undefined") return DEFAULT_PORTAL_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PORTAL_CONFIG;
    return { ...DEFAULT_PORTAL_CONFIG, ...JSON.parse(raw) };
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
