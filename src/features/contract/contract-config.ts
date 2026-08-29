/**
 * Quản lý Thư viện Mẫu Hợp đồng Đào tạo & Lưu trữ Hợp đồng Đã ký
 * Hỗ trợ Đa Mẫu Hợp Đồng: Đào tạo liên tục (CME), Thực hành KBCB cấp GPHN, Chuyển giao kỹ thuật 1816, Viện - Trường...
 */

export type ContractTypeCategory =
  | "CME_CONTINUOUS" // Đào tạo liên tục ngành y tế (CME)
  | "PRACTICE_GPHN" // Thực hành tại cơ sở KBCB để cấp Giấy phép hành nghề (GPHN)
  | "TECH_TRANSFER_1816" // Chuyển giao gói kỹ thuật & Đề án 1816
  | "HOSPITAL_UNIVERSITY" // Hợp tác đào tạo lâm sàng Viện – Trường
  | "CUSTOM_ON_DEMAND"; // Đào tạo theo yêu cầu riêng / Kèm cặp cá thể hóa

export const CONTRACT_CATEGORY_LABELS: Record<ContractTypeCategory, string> = {
  CME_CONTINUOUS: "Đào tạo liên tục (CME)",
  PRACTICE_GPHN: "Thực hành KBCB cấp Giấy phép hành nghề",
  TECH_TRANSFER_1816: "Chuyển giao kỹ thuật & Đề án 1816",
  HOSPITAL_UNIVERSITY: "Hợp tác đào tạo Viện – Trường",
  CUSTOM_ON_DEMAND: "Đào tạo theo yêu cầu riêng",
};

export interface ContractClause {
  id: string;
  title: string;
  content: string;
  isEnabled?: boolean;
  order?: number;
}

export interface ProfessionFeePolicy {
  id: string;
  professionName: string;
  feePerMonth: number;
  note?: string;
}

export interface ContractConfig {
  // Tiêu đề & Quốc hiệu
  countryHeader: string;
  mottoHeader: string;
  contractTitle: string;
  contractSubtitle: string;
  contractNumberPrefix: string;

  // Căn cứ pháp lý
  legalBases: string[];

  // Bên A (Bên Đào tạo)
  hospitalName: string;
  centerName: string;
  hospitalAddress: string;
  hospitalPhone: string;
  hospitalRepName: string;
  hospitalRepTitle: string;
  hospitalStampUrl?: string;

  // Biểu phí chuẩn theo chức danh
  feeDoctorPerMonth: number;
  feeNursePerMonth: number;
  feePolicies: ProfessionFeePolicy[];

  // Tài khoản thanh toán
  bankName: string;
  bankAccount: string;
  accountHolder: string;
  paymentSyntaxNote: string;

  // Chính sách hủy & hoàn phí
  cancellationNoticeDays: number;
  cancellationRefundPercent: number;

  // Danh sách các điều khoản hợp đồng
  clauses: ContractClause[];

  // Tùy chọn hệ thống
  allowDigitalSignature: boolean;
  allowImageSignature: boolean;
  requireContractBeforePayment: boolean;
}

export interface ContractTemplate extends ContractConfig {
  id: string;
  code: string;
  name: string;
  category: ContractTypeCategory;
  description: string;
  isDefault?: boolean;
  isActive?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SignedContractRecord {
  id: string;
  contractNumber: string;
  applicationCode: string;
  templateId?: string;
  templateName?: string;
  classId: string;
  className: string;
  classCode?: string;

  // Thông tin học viên (Bên B)
  studentName: string;
  studentDob?: string;
  citizenId?: string;
  citizenIssuedOn?: string;
  citizenIssuedAt?: string;
  jobTitle?: string;
  specialty?: string;
  organization?: string;
  address?: string;
  phone: string;
  email?: string;
  targetGroup: string;

  // Thông tin khóa học & Học phí
  durationMonths: number;
  startDate?: string;
  endDate?: string;
  tuitionFee: number;
  tuitionFeeInWords: string;

  // Chữ ký điện tử
  signatureDataUrl?: string;
  signatureType: "CANVAS" | "IMAGE" | "OTP_CONFIRMED";
  signedAt: string;
  signerIp?: string;

  // Trạng thái
  status: "SIGNED" | "CANCELLED" | "PENDING";
  note?: string;
}

export interface ContractSignInput {
  applicationCode: string;
  templateId?: string;
  templateName?: string;
  classId: string;
  className: string;
  classCode?: string;
  studentName: string;
  studentDob?: string;
  citizenId?: string;
  citizenIssuedOn?: string;
  citizenIssuedAt?: string;
  jobTitle?: string;
  specialty?: string;
  organization?: string;
  address?: string;
  phone: string;
  email?: string;
  targetGroup?: string;
  durationMonths?: number;
  startDate?: string;
  endDate?: string;
  tuitionFee: number;
  signatureDataUrl?: string;
  signatureType?: "CANVAS" | "IMAGE" | "OTP_CONFIRMED";
}

// -------------------------------------------------------------
// 4 MẪU HỢP ĐỒNG TIÊU CHUẨN CỦA BỆNH VIỆN
// -------------------------------------------------------------

export const DEFAULT_CONTRACT_TEMPLATES: ContractTemplate[] = [
  // 1. MẪU HỢP ĐỒNG ĐÀO TẠO LIÊN TỤC (CME)
  {
    id: "tpl-cme-default",
    code: "HD-CME",
    name: "Hợp đồng Đăng ký học Đào tạo liên tục ngành y tế (CME)",
    category: "CME_CONTINUOUS",
    description: "Áp dụng cho các khóa đào tạo liên tục, bồi dưỡng chuyên môn kỹ thuật theo Thông tư 26/2020/TT-BYT.",
    isDefault: true,
    isActive: true,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-08-29T00:00:00Z",

    countryHeader: "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    mottoHeader: "Độc lập – Tự do – Hạnh phúc",
    contractTitle: "HỢP ĐỒNG ĐĂNG KÝ HỌC",
    contractSubtitle: "(Chương trình đào tạo liên tục ngành y tế)",
    contractNumberPrefix: "HĐĐK-TTĐT&CĐT",

    legalBases: [
      "Căn cứ Luật Khám bệnh, chữa bệnh và các văn bản hướng dẫn thi hành hiện hành;",
      "Căn cứ Thông tư số 26/2020/TT-BYT ngày 28/12/2020 của Bộ Y tế sửa đổi, bổ sung một số điều của Thông tư số 22/2013/TT-BYT hướng dẫn việc đào tạo liên tục đối với cán bộ y tế;",
      "Căn cứ Quyết định số 3043/QĐ-BYT ngày 14/8/2014 của Bộ Y tế về việc thành lập Trung tâm Đào tạo và Chỉ đạo tuyến thuộc Bệnh viện Đa khoa Trung ương Cần Thơ;",
      "Căn cứ Thông báo chiêu sinh số {{announcement_no}}/TB-TTĐT&CĐT của Trung tâm Đào tạo và Chỉ đạo tuyến – Bệnh viện Đa khoa Trung ương Cần Thơ;",
      "Căn cứ nhu cầu và sự tự nguyện thỏa thuận của hai bên,",
    ],

    hospitalName: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    centerName: "TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN",
    hospitalAddress: "Số 315 Nguyễn Văn Linh, phường Tân An, thành phố Cần Thơ",
    hospitalPhone: "0768 859 825",
    hospitalRepName: "BS. CKII. Nguyễn Văn A",
    hospitalRepTitle: "Giám đốc Trung tâm",

    feeDoctorPerMonth: 3000000,
    feeNursePerMonth: 2000000,
    feePolicies: [
      { id: "p1", professionName: "Bác sĩ, Dược sĩ đại học", feePerMonth: 3000000, note: "Khóa đào tạo liên tục CME" },
      { id: "p2", professionName: "Điều dưỡng, Kỹ thuật viên, Y sĩ", feePerMonth: 2000000, note: "Khóa đào tạo liên tục CME" },
      { id: "p3", professionName: "Bác sĩ Chuyên khoa / Thạc sĩ", feePerMonth: 3500000, note: "Khóa kỹ thuật chuyên sâu" },
    ],

    bankName: "Ngân hàng BIDV – Chi nhánh Cần Thơ",
    bankAccount: "7410504840",
    accountHolder: "Trung tâm Đào tạo và Chỉ đạo tuyến Bệnh viện Đa khoa Trung ương Cần Thơ",
    paymentSyntaxNote: "Họ tên - Tên lớp",

    cancellationNoticeDays: 5,
    cancellationRefundPercent: 80,

    clauses: [
      {
        id: "c1",
        title: "Điều 1. Nội dung đào tạo",
        isEnabled: true,
        order: 1,
        content: `1.1. Tên lớp đào tạo: {{class_name}}
1.2. Đối tượng tuyển sinh của lớp: {{target_audience}}
1.3. Thời gian đào tạo: {{duration_months}} tháng, dự kiến từ ngày {{start_date}} đến ngày {{end_date}}.
1.4. Hình thức đào tạo: Lý thuyết kết hợp thực hành lâm sàng tại bệnh viện.
1.5. Địa điểm học: Bệnh viện Đa khoa Trung ương Cần Thơ (Số 315 Nguyễn Văn Linh, P. Tân An, TP. Cần Thơ).`,
      },
      {
        id: "c2",
        title: "Điều 2. Học phí và phương thức thanh toán",
        isEnabled: true,
        order: 2,
        content: `2.1. Mức học phí áp dụng theo quy định hiện hành của Bên A: 3.000.000 đồng/tháng đối với Bác sĩ, Dược sĩ đại học; 2.000.000 đồng/tháng đối với Điều dưỡng, Kỹ thuật viên, Y sĩ và các chức danh khác.
2.2. Tổng học phí khóa học: {{tuition_fee}} đồng (bằng chữ: {{tuition_fee_in_words}}).
2.3. Học phí được đóng một lần cho toàn khóa học, bằng hình thức chuyển khoản hoặc nộp trực tiếp tại Phòng Đào tạo.
2.4. Thông tin chuyển khoản: {{bank_name}}; Tên tài khoản: {{account_holder}}; Số tài khoản: {{bank_account}}; Nội dung: "{{payment_syntax}}".
2.5. Trường hợp Bên B thuộc diện được miễn, giảm học phí theo chương trình hợp tác giữa Bên A với đơn vị/trường cử đi học, mức học phí cụ thể được ghi nhận tại Phụ lục kèm theo hợp đồng này.`,
      },
      {
        id: "c3",
        title: "Điều 3. Trách nhiệm và quyền hạn của Bên A",
        isEnabled: true,
        order: 3,
        content: `3.1. Trách nhiệm của Bên A:
a) Tổ chức đào tạo theo đúng chương trình, tài liệu và kế hoạch đào tạo đã được cấp có thẩm quyền phê duyệt.
b) Bố trí đội ngũ giảng viên, người hướng dẫn có trình độ chuyên môn và cơ sở vật chất, trang thiết bị phục vụ đào tạo.
c) Cung cấp tài liệu học tập, nội quy lớp học, lịch học cho Bên B.
d) Quản lý, theo dõi quá trình học tập và tổ chức đánh giá kết quả học tập của Bên B khách quan, công bằng.
đ) Cấp chứng chỉ hoặc giấy chứng nhận hoàn thành khóa học cho Bên B khi Bên B đáp ứng đủ các điều kiện tại Điều 7.

3.2. Quyền hạn của Bên A:
a) Thu học phí của Bên B theo đúng mức và thời hạn quy định.
b) Yêu cầu Bên B chấp hành nghiêm túc nội quy, quy chế đào tạo và an toàn bệnh viện.
c) Xử lý kỷ luật, đình chỉ học tập nếu Bên B vi phạm quy chế đào tạo hoặc vi phạm pháp luật.`,
      },
      {
        id: "c4",
        title: "Điều 4. Trách nhiệm và quyền lợi của Bên B",
        isEnabled: true,
        order: 4,
        content: `4.1. Trách nhiệm của Bên B:
a) Nộp đầy đủ học phí và hồ sơ nhập học theo đúng thời hạn.
b) Chấp hành nghiêm chỉnh nội quy đào tạo, an toàn lao động, kiểm soát nhiễm khuẩn tại bệnh viện.
c) Tôn trọng quyền của người bệnh, bảo mật tuyệt đối thông tin liên quan đến người bệnh và bệnh viện; không tự ý thực hiện thủ thuật khi chưa có sự giám sát của người hướng dẫn.
d) Giữ gìn tài sản, trang thiết bị của Bên A; bồi thường nếu làm hư hỏng do lỗi chủ quan.

4.2. Quyền lợi của Bên B:
a) Được tham gia học tập đầy đủ lý thuyết và thực hành lâm sàng.
b) Được sử dụng cơ sở vật chất, tài liệu học tập phục vụ khóa học.
c) Được cấp chứng chỉ đào tạo liên tục khi hoàn thành khóa học và đạt yêu cầu đánh giá.`,
      },
      {
        id: "c5",
        title: "Điều 5. Hồ sơ nhập học",
        isEnabled: true,
        order: 5,
        content: `5.1. Bên B nộp đầy đủ hồ sơ gồm:
a) Đơn đăng ký học theo mẫu;
b) Bản sao hợp lệ văn bằng chuyên môn, chứng chỉ hành nghề (nếu có);
c) Bản sao Căn cước công dân / Hộ chiếu;
d) 02 ảnh màu cỡ 3x4 cm hoặc 4x6 cm;
đ) Quyết định cử đi học của cơ quan (đối với học viên do cơ quan cử đi học).`,
      },
      {
        id: "c6",
        title: "Điều 6. Bảo lưu kết quả, hủy đăng ký và hoàn trả học phí",
        isEnabled: true,
        order: 6,
        content: `6.1. Hủy đăng ký và hoàn trả học phí:
a) Rút đăng ký trước khai giảng ít nhất {{cancellation_notice_days}} ngày: Hoàn trả {{cancellation_refund_percent}}% học phí đã nộp.
b) Rút đăng ký sát ngày khai giảng hoặc sau khai giảng: Không hoàn trả học phí, trừ trường hợp bất khả kháng được Giám đốc Trung tâm xem xét.
c) Trường hợp Bên A không mở được lớp: Hoàn trả 100% học phí cho Bên B.

6.2. Bảo lưu kết quả học tập: Thời gian bảo lưu tối đa 06 tháng kể từ ngày được chấp thuận.`,
      },
      {
        id: "c7",
        title: "Điều 7. Đánh giá kết quả và cấp chứng chỉ / chứng nhận",
        isEnabled: true,
        order: 7,
        content: `7.1. Tham gia tối thiểu 80% số tiết lý thuyết và 90% số buổi thực hành lâm sàng.
7.2. Điểm đánh giá kết thúc khóa học đạt từ 5,0/10 trở lên ở cả lý thuyết và thực hành.
7.3. Cấp Chứng chỉ đào tạo liên tục theo mẫu Bộ Y tế quy định và phôi của BVĐK Trung ương Cần Thơ, kèm mã tra cứu văn bằng điện tử.`,
      },
      {
        id: "c8",
        title: "Điều 8. Điều khoản chung và hiệu lực hợp đồng",
        isEnabled: true,
        order: 8,
        content: `8.1. Hợp đồng có hiệu lực kể từ ngày ký (hoặc xác nhận điện tử hợp lệ) cho đến khi hai bên hoàn tất quyền và nghĩa vụ.
8.2. Mọi sửa đổi, bổ sung phải được lập thành văn bản hoặc phụ lục hợp đồng.
8.3. Hai bên ưu tiên thương lượng, hòa giải khi có tranh chấp phát sinh.
8.4. Hợp đồng được lập thành 02 bản có giá trị pháp lý như nhau, mỗi bên giữ 01 bản.`,
      },
    ],

    allowDigitalSignature: true,
    allowImageSignature: true,
    requireContractBeforePayment: true,
  },

  // 2. MẪU HỢP ĐỒNG THỰC HÀNH KHÁM BỆNH, CHỮA BỆNH CẤP GIẤY PHÉP HÀNH NGHỀ (12 THÁNG / 9 THÁNG)
  {
    id: "tpl-practice-gphn",
    code: "HD-TH-KBCB",
    name: "Hợp đồng Thực hành khám bệnh, chữa bệnh để cấp Giấy phép hành nghề (GPHN)",
    category: "PRACTICE_GPHN",
    description: "Áp dụng cho Bác sĩ thực hành 12 tháng, Y sĩ / Điều dưỡng / Kỹ thuật viên thực hành 6–9 tháng theo Luật KBCB 2023 & Nghị định 96/2023/NĐ-CP.",
    isDefault: false,
    isActive: true,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-08-29T00:00:00Z",

    countryHeader: "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    mottoHeader: "Độc lập – Tự do – Hạnh phúc",
    contractTitle: "HỢP ĐỒNG THỰC HÀNH KHÁM BỆNH, CHỮA BỆNH",
    contractSubtitle: "(Để đủ điều kiện cấp Giấy phép hành nghề khám bệnh, chữa bệnh)",
    contractNumberPrefix: "HĐTH-KBCB",

    legalBases: [
      "Căn cứ Luật Khám bệnh, chữa bệnh số 15/2023/QH15 ngày 09/01/2023;",
      "Căn cứ Nghị định số 96/2023/NĐ-CP ngày 30/12/2023 của Chính phủ quy định chi tiết một số điều của Luật Khám bệnh, chữa bệnh;",
      "Căn cứ Quyết định công nhận cơ sở đủ điều kiện hướng dẫn thực hành khám bệnh, chữa bệnh của Bộ Y tế đối với Bệnh viện Đa khoa Trung ương Cần Thơ;",
      "Căn cứ Đơn đăng ký thực hành của người thực hành khám bệnh, chữa bệnh,",
    ],

    hospitalName: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    centerName: "TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN",
    hospitalAddress: "Số 315 Nguyễn Văn Linh, phường Tân An, thành phố Cần Thơ",
    hospitalPhone: "0768 859 825",
    hospitalRepName: "BS. CKII. Nguyễn Văn A",
    hospitalRepTitle: "Giám đốc Trung tâm",

    feeDoctorPerMonth: 2500000,
    feeNursePerMonth: 1500000,
    feePolicies: [
      { id: "p-th1", professionName: "Bác sĩ thực hành KBCB (Thời gian 12 tháng)", feePerMonth: 2500000, note: "Thực hành Đa khoa / Chuyên khoa" },
      { id: "p-th2", professionName: "Y sĩ / Điều dưỡng thực hành (Thời gian 9 tháng)", feePerMonth: 1500000, note: "Thực hành chuyên môn theo quy định" },
      { id: "p-th3", professionName: "Kỹ thuật y / Hộ sinh thực hành (Thời gian 6 tháng)", feePerMonth: 1500000, note: "Thực hành chuyên ngành xét nghiệm/CĐHA/hộ sinh" },
    ],

    bankName: "Ngân hàng BIDV – Chi nhánh Cần Thơ",
    bankAccount: "7410504840",
    accountHolder: "Trung tâm Đào tạo và Chỉ đạo tuyến Bệnh viện Đa khoa Trung ương Cần Thơ",
    paymentSyntaxNote: "Họ tên - Thuc hanh KBCB",

    cancellationNoticeDays: 7,
    cancellationRefundPercent: 80,

    clauses: [
      {
        id: "c-th1",
        title: "Điều 1. Phạm vi và thời gian thực hành",
        isEnabled: true,
        order: 1,
        content: `1.1. Chương trình thực hành: {{class_name}}
1.2. Chức danh văn bằng chuyên môn: {{target_audience}}
1.3. Thời gian thực hành: {{duration_months}} tháng liên tục tại các khoa lâm sàng/cận lâm sàng theo kế hoạch luân khoa của Bên A.
1.4. Địa điểm thực hành: Các Khoa, Phòng chuyên môn thuộc Bệnh viện Đa khoa Trung ương Cần Thơ.`,
      },
      {
        id: "c-th2",
        title: "Điều 2. Chi phí hướng dẫn thực hành và thanh toán",
        isEnabled: true,
        order: 2,
        content: `2.1. Chi phí hướng dẫn thực hành được thu theo quy chế chi tiêu nội bộ và mức thu được cấp có thẩm quyền phê duyệt: {{tuition_fee}} đồng/toàn bộ quá trình thực hành (bằng chữ: {{tuition_fee_in_words}}).
2.2. Phương thức thanh toán: Đóng trọn gói hoặc theo từng đợt 03 tháng/lần vào tài khoản: {{bank_name}} - STK: {{bank_account}} (Chủ TK: {{account_holder}}).`,
      },
      {
        id: "c-th3",
        title: "Điều 3. Phân công người hướng dẫn thực hành (Bên A)",
        isEnabled: true,
        order: 3,
        content: `3.1. Bên A có trách nhiệm phân công Người hướng dẫn thực hành có chứng chỉ hành nghề/giấy phép hành nghề với phạm vi hoạt động chuyên môn phù hợp và có ít nhất 03 năm kinh nghiệm khám bệnh, chữa bệnh.
3.2. Giám sát, hướng dẫn các thao tác kỹ thuật lâm sàng, kỹ năng giao tiếp và xử trí các tình huống cấp cứu, chẩn đoán, điều trị cho Bên B.
3.3. Tổ chức kiểm tra, đánh giá định kỳ và nhận xét quá trình thực hành của Bên B theo biểu mẫu quy định tại Nghị định 96/2023/NĐ-CP.`,
      },
      {
        id: "c-th4",
        title: "Điều 4. Trách nhiệm và quyền hạn của Người thực hành (Bên B)",
        isEnabled: true,
        order: 4,
        content: `4.1. Thực hiện nghiêm túc quy chế bệnh viện, quy chế chuyên môn, an toàn người bệnh và kiểm soát nhiễm khuẩn.
4.2. Chỉ được thực hiện khám bệnh, chỉ định thuốc, thủ thuật chuyên môn dưới sự hướng dẫn và giám sát trực tiếp của Người hướng dẫn thực hành.
4.3. Tuyệt đối bảo mật thông tin người bệnh và hồ sơ bệnh án theo Luật Khám bệnh, chữa bệnh 2023.
4.4. Bồi thường thiệt hại nếu để xảy ra mất mát, hư hỏng trang thiết bị y tế do lỗi bất cẩn chủ quan.`,
      },
      {
        id: "c-th5",
        title: "Điều 5. Đánh giá và Cấp Giấy xác nhận quá trình thực hành",
        isEnabled: true,
        order: 5,
        content: `5.1. Sau khi hoàn thành đủ thời gian thực hành và đạt kết quả kiểm tra đánh giá năng lực thực hành cuối đợt, Người đứng đầu Bên A (Giám đốc Bệnh viện) có trách nhiệm cấp Giấy xác nhận quá trình thực hành theo đúng Mẫu số 02 Phụ lục I ban hành kèm theo Nghị định số 96/2023/NĐ-CP.
5.2. Giấy xác nhận quá trình thực hành là văn bản pháp lý chính thức để Bên B nộp hồ sơ đề nghị cấp Giấy phép hành nghề khám bệnh, chữa bệnh tại cơ quan có thẩm quyền (Bộ Y tế / Sở Y tế).`,
      },
      {
        id: "c-th6",
        title: "Điều 6. Điều khoản thi hành",
        isEnabled: true,
        order: 6,
        content: `6.1. Hợp đồng có hiệu lực kể từ ngày ký và kết thúc khi Bên B được cấp Giấy xác nhận quá trình thực hành.
6.2. Mọi tranh chấp được ưu tiên giải quyết thông qua thương lượng trên tinh thần xây dựng và thượng tôn pháp luật.`,
      },
    ],

    allowDigitalSignature: true,
    allowImageSignature: true,
    requireContractBeforePayment: true,
  },

  // 3. MẪU HỢP ĐỒNG ĐÀO TẠO CHUYỂN GIAO GÓI KỸ THUẬT CAO & ĐỀ ÁN 1816
  {
    id: "tpl-tech-transfer-1816",
    code: "HD-1816",
    name: "Hợp đồng Đào tạo Chuyển giao gói kỹ thuật & Đề án 1816",
    category: "TECH_TRANSFER_1816",
    description: "Áp dụng cho đào tạo chuyển giao kỹ thuật chuyên sâu theo gói (Phẫu thuật nội soi, Tim mạch can thiệp, Lọc máu, Hồi sức cấp cứu...) theo Đề án 1816.",
    isDefault: false,
    isActive: true,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-08-29T00:00:00Z",

    countryHeader: "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    mottoHeader: "Độc lập – Tự do – Hạnh phúc",
    contractTitle: "HỢP ĐỒNG ĐÀO TẠO CHUYỂN GIAO GÓI KỸ THUẬT CHUYÊN MÔN",
    contractSubtitle: "(Chương trình Chỉ đạo tuyến và Đề án 1816 ngành y tế)",
    contractNumberPrefix: "HĐCG-KT1816",

    legalBases: [
      "Căn cứ Quyết định số 1816/QĐ-BYT của Bộ trưởng Bộ Y tế về việc phê duyệt Đề án 'Cử cán bộ chuyên môn luân phiên từ bệnh viện tuyến trên về hỗ trợ bệnh viện tuyến dưới';",
      "Căn cứ Quyết định số 4026/QĐ-BYT ngày 20/10/2010 của Bộ Y tế về việc ban hành Quy định chuyển giao kỹ thuật trong khám bệnh, chữa bệnh;",
      "Căn cứ Kế hoạch Chỉ đạo tuyến và Chuyển giao kỹ thuật hàng năm của Bệnh viện Đa khoa Trung ương Cần Thơ;",
      "Căn cứ Hợp đồng nguyên tắc chuyển giao kỹ thuật giữa Bệnh viện tuyến trên và Đơn vị cử đi học,",
    ],

    hospitalName: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    centerName: "TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN",
    hospitalAddress: "Số 315 Nguyễn Văn Linh, phường Tân An, thành phố Cần Thơ",
    hospitalPhone: "0768 859 825",
    hospitalRepName: "BS. CKII. Nguyễn Văn A",
    hospitalRepTitle: "Giám đốc Trung tâm",

    feeDoctorPerMonth: 5000000,
    feeNursePerMonth: 3000000,
    feePolicies: [
      { id: "p-cg1", professionName: "Bác sĩ tiếp nhận gói kỹ thuật loại 1 (Cầm tay chỉ việc)", feePerMonth: 5000000, note: "Phẫu thuật can thiệp kỹ thuật cao" },
      { id: "p-cg2", professionName: "Kíp kỹ thuật viên / Điều dưỡng phòng mổ", feePerMonth: 3000000, note: "Phối hợp thực hiện kỹ thuật" },
    ],

    bankName: "Ngân hàng BIDV – Chi nhánh Cần Thơ",
    bankAccount: "7410504840",
    accountHolder: "Trung tâm Đào tạo và Chỉ đạo tuyến Bệnh viện Đa khoa Trung ương Cần Thơ",
    paymentSyntaxNote: "Họ tên - Goi ky thuat 1816",

    cancellationNoticeDays: 10,
    cancellationRefundPercent: 90,

    clauses: [
      {
        id: "c-cg1",
        title: "Điều 1. Nội dung gói kỹ thuật chuyển giao",
        isEnabled: true,
        order: 1,
        content: `1.1. Tên gói kỹ thuật chuyển giao: {{class_name}}
1.2. Mục tiêu đào tạo: Bên B sau khi hoàn thành khóa đào tạo có khả năng thực hiện độc lập, an toàn kỹ thuật được chuyển giao tại đơn vị công tác.
1.3. Phương thức đào tạo: Đào tạo tập trung tại Bên A (kèm cặp 1-1 / cầm tay chỉ việc) kết hợp chuyên gia Bên A trực tiếp xuống hỗ trợ tại Bên B (nếu có thỏa thuận).`,
      },
      {
        id: "c-cg2",
        title: "Điều 2. Kinh phí chuyển giao kỹ thuật",
        isEnabled: true,
        order: 2,
        content: `2.1. Tổng kinh phí đào tạo chuyển giao gói kỹ thuật: {{tuition_fee}} đồng (bằng chữ: {{tuition_fee_in_words}}).
2.2. Kinh phí bao gồm chi phí giảng viên hướng dẫn chuyên sâu, vật tư tiêu hao thực hành, cơ sở vật chất và cấp chứng nhận chuyển giao kỹ thuật.`,
      },
      {
        id: "c-cg3",
        title: "Điều 3. Trách nhiệm của Bên A và Bên B",
        isEnabled: true,
        order: 3,
        content: `3.1. Bên A cử chuyên gia đầu ngành có chứng chỉ đào tạo giảng viên lâm sàng trực tiếp kèm cặp và chuyển giao quy trình kỹ thuật chuẩn.
3.2. Bên B chuẩn bị đầy đủ hồ sơ, bảo đảm thời gian tham gia liên tục và chuẩn bị cơ sở vật chất, trang thiết bị tại đơn vị để tiếp nhận kỹ thuật sau đào tạo.`,
      },
      {
        id: "c-cg4",
        title: "Điều 4. Đánh giá độc lập và Cấp Chứng nhận chuyển giao kỹ thuật",
        isEnabled: true,
        order: 4,
        content: `4.1. Hội đồng chuyên môn của Bên A tổ chức kiểm tra, đánh giá quy trình thực hành độc lập của Bên B trên lâm sàng.
4.2. Cấp Giấy chứng nhận hoàn thành gói chuyển giao kỹ thuật cho học viên/kíp kỹ thuật đạt tiêu chuẩn chuyên môn.`,
      },
    ],

    allowDigitalSignature: true,
    allowImageSignature: true,
    requireContractBeforePayment: true,
  },

  // 4. MẪU HỢP ĐỒNG THỰC TẬP LÂM SÀNG LIÊN KẾT VIỆN – TRƯỜNG
  {
    id: "tpl-hospital-university",
    code: "HD-VIENTRUONG",
    name: "Hợp đồng Thực tập lâm sàng liên kết Viện – Trường",
    category: "HOSPITAL_UNIVERSITY",
    description: "Áp dụng cho Sinh viên y khoa, Học viên Sau đại học (BSNT, CKI, CKII, Thạc sĩ) thực hành lâm sàng theo Nghị định 111/2017/NĐ-CP.",
    isDefault: false,
    isActive: true,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-08-29T00:00:00Z",

    countryHeader: "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    mottoHeader: "Độc lập – Tự do – Hạnh phúc",
    contractTitle: "HỢP ĐỒNG ĐÀO TẠO THỰC HÀNH LÂM SÀNG",
    contractSubtitle: "(Chương trình liên kết Viện – Trường ngành y tế)",
    contractNumberPrefix: "HĐTT-VIENTRUONG",

    legalBases: [
      "Căn cứ Nghị định số 111/2017/NĐ-CP ngày 05/10/2017 của Chính phủ quy định về tổ chức đào tạo thực hành trong đào tạo khối ngành sức khỏe;",
      "Căn cứ Hợp đồng nguyên tắc về việc phối hợp đào tạo thực hành giữa Bệnh viện Đa khoa Trung ương Cần Thơ và Trường Đại học Y Dược;",
      "Căn cứ Quyết định cử sinh viên/học viên đi thực tập lâm sàng của Cơ sở đào tạo,",
    ],

    hospitalName: "BỆNH VIỆN ĐA KHOA TRUNG ƯƠNG CẦN THƠ",
    centerName: "TRUNG TÂM ĐÀO TẠO VÀ CHỈ ĐẠO TUYẾN",
    hospitalAddress: "Số 315 Nguyễn Văn Linh, phường Tân An, thành phố Cần Thơ",
    hospitalPhone: "0768 859 825",
    hospitalRepName: "BS. CKII. Nguyễn Văn A",
    hospitalRepTitle: "Giám đốc Trung tâm",

    feeDoctorPerMonth: 1000000,
    feeNursePerMonth: 800000,
    feePolicies: [
      { id: "p-vt1", professionName: "Sinh viên y đa khoa / RHM / YHCT (Diện Viện - Trường)", feePerMonth: 1000000, note: "Theo hợp đồng nguyên tắc Viện - Trường" },
      { id: "p-vt2", professionName: "Sinh viên Điều dưỡng / Kỹ thuật y học", feePerMonth: 800000, note: "Theo hợp đồng nguyên tắc Viện - Trường" },
      { id: "p-vt3", professionName: "Học viên Sau đại học (BSNT, CKI, CKII, ThS)", feePerMonth: 1500000, note: "Thực hành chuyên khoa sâu" },
    ],

    bankName: "Ngân hàng BIDV – Chi nhánh Cần Thơ",
    bankAccount: "7410504840",
    accountHolder: "Trung tâm Đào tạo và Chỉ đạo tuyến Bệnh viện Đa khoa Trung ương Cần Thơ",
    paymentSyntaxNote: "Họ tên - Truong DH - Mon hoc",

    cancellationNoticeDays: 5,
    cancellationRefundPercent: 100,

    clauses: [
      {
        id: "c-vt1",
        title: "Điều 1. Chương trình thực hành lâm sàng",
        isEnabled: true,
        order: 1,
        content: `1.1. Học phần thực hành: {{class_name}}
1.2. Khóa học / Trường cử đi: {{target_audience}}
1.3. Thời gian thực tập: Từ {{start_date}} đến {{end_date}} tại các khoa lâm sàng của Bên A.`,
      },
      {
        id: "c-vt2",
        title: "Điều 2. Kinh phí đào tạo thực hành",
        isEnabled: true,
        order: 2,
        content: `2.1. Mức phí thực hành: Thực hiện theo Hợp đồng nguyên tắc giữa Trường cử đi học và Bên A: {{tuition_fee}} đồng.
2.2. Trường hợp được Trường/Cơ sở đào tạo thanh toán trọn gói, học viên không phải đóng phí trực tiếp tại viện.`,
      },
      {
        id: "c-vt3",
        title: "Điều 3. Trách nhiệm của sinh viên / học viên",
        isEnabled: true,
        order: 3,
        content: `3.1. Đeo thẻ học viên, mặc trang phục y tế đúng quy định khi vào bệnh viện.
3.2. Chấp hành phân công của Giảng viên kiêm nhiệm và Bác sĩ hướng dẫn của Bệnh viện.
3.3. Bảo mật hồ sơ bệnh án và giữ gìn y đức, an toàn người bệnh.`,
      },
    ],

    allowDigitalSignature: true,
    allowImageSignature: true,
    requireContractBeforePayment: false,
  },
];

// -------------------------------------------------------------
// LOCALSTORAGE PERSISTENCE & API HELPERS
// -------------------------------------------------------------

const CONTRACT_TEMPLATES_KEY = "hospital_contract_templates_v2";
const CONTRACT_CONFIG_KEY = "hospital_training_contract_config_v1";
const SIGNED_CONTRACTS_KEY = "hospital_signed_contracts_v1";

export function getContractTemplates(): ContractTemplate[] {
  try {
    const raw = localStorage.getItem(CONTRACT_TEMPLATES_KEY);
    if (!raw) {
      localStorage.setItem(CONTRACT_TEMPLATES_KEY, JSON.stringify(DEFAULT_CONTRACT_TEMPLATES));
      return DEFAULT_CONTRACT_TEMPLATES;
    }
    const parsed: ContractTemplate[] = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_CONTRACT_TEMPLATES;
    }
    return parsed;
  } catch {
    return DEFAULT_CONTRACT_TEMPLATES;
  }
}

export function saveContractTemplates(templates: ContractTemplate[]): void {
  try {
    localStorage.setItem(CONTRACT_TEMPLATES_KEY, JSON.stringify(templates));
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("hospital_contract_config_updated", { detail: templates }),
      );
    }
  } catch (err) {
    console.error("Lỗi khi lưu danh sách mẫu hợp đồng:", err);
  }
}

export function getContractTemplateById(id: string): ContractTemplate {
  const list = getContractTemplates();
  const found = list.find((t) => t.id === id);
  if (found) return found;
  const def = list.find((t) => t.isDefault) || list[0] || DEFAULT_CONTRACT_TEMPLATES[0];
  return def;
}

export function saveContractTemplate(template: ContractTemplate): void {
  const list = getContractTemplates();
  const existingIdx = list.findIndex((t) => t.id === template.id);
  let updatedList: ContractTemplate[];

  const now = new Date().toISOString();
  const prepared: ContractTemplate = {
    ...template,
    updatedAt: now,
    clauses: Array.isArray(template.clauses)
      ? template.clauses.map((c, idx) => ({ ...c, isEnabled: c.isEnabled !== false, order: c.order ?? idx + 1 }))
      : [],
  };

  if (existingIdx >= 0) {
    updatedList = list.map((t, idx) => (idx === existingIdx ? prepared : t));
  } else {
    updatedList = [...list, { ...prepared, createdAt: now }];
  }

  // If this template is marked as default, unmark others
  if (prepared.isDefault) {
    updatedList = updatedList.map((t) => ({ ...t, isDefault: t.id === prepared.id }));
  }

  saveContractTemplates(updatedList);
}

export function deleteContractTemplate(id: string): boolean {
  const list = getContractTemplates();
  if (list.length <= 1) {
    return false; // Cannot delete the only template
  }
  const filtered = list.filter((t) => t.id !== id);
  // Ensure there is at least one default
  if (!filtered.some((t) => t.isDefault) && filtered.length > 0) {
    filtered[0].isDefault = true;
  }
  saveContractTemplates(filtered);
  return true;
}

export function setDefaultContractTemplate(id: string): void {
  const list = getContractTemplates();
  const updated = list.map((t) => ({
    ...t,
    isDefault: t.id === id,
  }));
  saveContractTemplates(updated);
}

export function duplicateContractTemplate(id: string): ContractTemplate {
  const source = getContractTemplateById(id);
  const newId = `tpl-${Date.now()}`;
  const duplicated: ContractTemplate = {
    ...source,
    id: newId,
    code: `${source.code}-COPY`,
    name: `(Bản sao) ${source.name}`,
    isDefault: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const list = getContractTemplates();
  saveContractTemplates([...list, duplicated]);
  return duplicated;
}

// Backward compatibility helper
export const DEFAULT_CONTRACT_CONFIG: ContractConfig = DEFAULT_CONTRACT_TEMPLATES[0];

export function getContractConfig(templateId?: string): ContractConfig {
  if (templateId) {
    return getContractTemplateById(templateId);
  }
  const list = getContractTemplates();
  const def = list.find((t) => t.isDefault) || list[0] || DEFAULT_CONTRACT_TEMPLATES[0];
  return def;
}

export function saveContractConfig(config: ContractConfig, templateId?: string): void {
  const list = getContractTemplates();
  const targetId = templateId || list.find((t) => t.isDefault)?.id || list[0]?.id || "tpl-cme-default";
  const existing = list.find((t) => t.id === targetId) || DEFAULT_CONTRACT_TEMPLATES[0];

  const updatedTemplate: ContractTemplate = {
    ...existing,
    ...config,
    updatedAt: new Date().toISOString(),
  };

  saveContractTemplate(updatedTemplate);
}

export function resetContractConfig(templateId?: string): ContractConfig {
  const templates = DEFAULT_CONTRACT_TEMPLATES;
  saveContractTemplates(templates);
  return templateId ? getContractTemplateById(templateId) : templates[0];
}

// -------------------------------------------------------------
// SỔ QUẢN LÝ HỢP ĐỒNG ĐÃ KÝ (SIGNED CONTRACTS)
// -------------------------------------------------------------

export function getSignedContracts(): SignedContractRecord[] {
  try {
    const raw = localStorage.getItem(SIGNED_CONTRACTS_KEY);
    if (!raw) return getInitialSeedContracts();
    return JSON.parse(raw);
  } catch {
    return getInitialSeedContracts();
  }
}

export function getSignedContractByCode(applicationCode: string): SignedContractRecord | undefined {
  const list = getSignedContracts();
  return list.find(
    (c) => c.applicationCode.toUpperCase() === applicationCode.trim().toUpperCase(),
  );
}

export function saveSignedContract(input: ContractSignInput): SignedContractRecord {
  const list = getSignedContracts();
  const existingIdx = list.findIndex(
    (c) => c.applicationCode.toUpperCase() === input.applicationCode.trim().toUpperCase(),
  );

  const tpl = input.templateId
    ? getContractTemplateById(input.templateId)
    : getContractTemplateById("tpl-cme-default");
  const contractNo =
    input.applicationCode.replace(/^APP-/, "") ||
    String(Math.floor(1000 + Math.random() * 9000));

  const newRecord: SignedContractRecord = {
    id: existingIdx >= 0 ? list[existingIdx].id : `cnt-${Date.now()}`,
    contractNumber: `${contractNo}/${tpl.contractNumberPrefix}`,
    applicationCode: input.applicationCode,
    templateId: tpl.id,
    templateName: tpl.name,
    classId: input.classId,
    className: input.className,
    classCode: input.classCode,
    studentName: input.studentName,
    studentDob: input.studentDob,
    citizenId: input.citizenId,
    citizenIssuedOn: input.citizenIssuedOn,
    citizenIssuedAt: input.citizenIssuedAt,
    jobTitle: input.jobTitle,
    specialty: input.specialty,
    organization: input.organization,
    address: input.address,
    phone: input.phone,
    email: input.email,
    targetGroup: input.targetGroup || "Học viên tự do",
    durationMonths: input.durationMonths || 1,
    startDate: input.startDate,
    endDate: input.endDate,
    tuitionFee: input.tuitionFee,
    tuitionFeeInWords: numberToVietnameseWords(input.tuitionFee),
    signatureDataUrl: input.signatureDataUrl,
    signatureType: input.signatureType || "CANVAS",
    signedAt: new Date().toISOString(),
    status: "SIGNED",
  };

  let updated: SignedContractRecord[];
  if (existingIdx >= 0) {
    updated = list.map((item, idx) => (idx === existingIdx ? newRecord : item));
  } else {
    updated = [newRecord, ...list];
  }

  try {
    localStorage.setItem(SIGNED_CONTRACTS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("Lỗi khi lưu hợp đồng:", err);
  }

  return newRecord;
}

export function deleteSignedContract(id: string): void {
  const list = getSignedContracts();
  const filtered = list.filter((c) => c.id !== id);
  try {
    localStorage.setItem(SIGNED_CONTRACTS_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.error("Lỗi khi xóa hợp đồng:", err);
  }
}

function getInitialSeedContracts(): SignedContractRecord[] {
  const seeds: SignedContractRecord[] = [
    {
      id: "cnt-seed-1",
      contractNumber: "2026-0812/HĐĐK-TTĐT&CĐT",
      applicationCode: "APP-2026-0812",
      templateId: "tpl-cme-default",
      templateName: "Hợp đồng Đăng ký học Đào tạo liên tục ngành y tế (CME)",
      classId: "CCBD-K01",
      className: "CCBD-K01 — Kỹ thuật cấp cứu ngưng tuần hoàn hô hấp nâng cao (ACLS)",
      classCode: "CCBD-K01",
      studentName: "Nguyễn Văn Nam",
      studentDob: "15/08/1992",
      citizenId: "092092001889",
      citizenIssuedOn: "20/05/2021",
      citizenIssuedAt: "Cục Cảnh sát QLHC về TTXH",
      jobTitle: "Bác sĩ Đa khoa",
      specialty: "Hồi sức cấp cứu",
      organization: "Bệnh viện Đa khoa Tỉnh",
      address: "315 Nguyễn Văn Linh, P. An Khánh, TP. Cần Thơ",
      phone: "0901234567",
      email: "namnv@unicomhub.com",
      targetGroup: "Bác sĩ, Dược sĩ đại học",
      durationMonths: 1,
      tuitionFee: 3000000,
      tuitionFeeInWords: "Ba triệu đồng chẵn",
      signatureType: "CANVAS",
      signedAt: "2026-08-28T09:30:00.000Z",
      status: "SIGNED",
    },
    {
      id: "cnt-seed-2",
      contractNumber: "2026-0814/HĐTH-KBCB",
      applicationCode: "APP-2026-0814",
      templateId: "tpl-practice-gphn",
      templateName: "Hợp đồng Thực hành khám bệnh, chữa bệnh để cấp Giấy phép hành nghề (GPHN)",
      classId: "TH-KBCB12",
      className: "TH-KBCB12 — Thực hành khám bệnh, chữa bệnh 12 tháng (Nội - Ngoại - Sản - Nhi)",
      classCode: "TH-KBCB12",
      studentName: "Trần Thị Mai Lan",
      studentDob: "10/02/1996",
      citizenId: "094196000214",
      citizenIssuedOn: "12/10/2022",
      citizenIssuedAt: "Cục Cảnh sát QLHC về TTXH",
      jobTitle: "Bác sĩ Y khoa",
      specialty: "Đa khoa",
      organization: "Tự do",
      address: "Quận Ninh Kiều, TP. Cần Thơ",
      phone: "0918765432",
      email: "mailan.tran@gmail.com",
      targetGroup: "Bác sĩ thực hành KBCB (Thời gian 12 tháng)",
      durationMonths: 12,
      tuitionFee: 30000000,
      tuitionFeeInWords: "Ba mươi triệu đồng chẵn",
      signatureType: "OTP_CONFIRMED",
      signedAt: "2026-08-28T14:15:00.000Z",
      status: "SIGNED",
    },
  ];

  try {
    localStorage.setItem(SIGNED_CONTRACTS_KEY, JSON.stringify(seeds));
  } catch {
    // ignore
  }

  return seeds;
}

// -------------------------------------------------------------
// VIETNAMESE NUMBER TO WORDS UTILITY
// -------------------------------------------------------------

export function numberToVietnameseWords(n: number): string {
  if (!n || n === 0) return "Không đồng";

  const defaultNumbers = " không một hai ba bốn năm sáu bảy tám chín";
  const units = ["", " nghìn", " triệu", " tỷ", " nghìn tỷ", " triệu tỷ"];

  function readThreeDigits(threeDigits: number, showZeroHundred: boolean): string {
    let hundred = Math.floor(threeDigits / 100);
    let remainder = threeDigits % 100;
    let ten = Math.floor(remainder / 10);
    let unit = remainder % 10;
    let result = "";

    if (hundred > 0 || showZeroHundred) {
      result += defaultNumbers.substr(hundred * 5 + 1, 4) + " trăm";
    }

    if (ten > 1) {
      result += defaultNumbers.substr(ten * 5 + 1, 4) + " mươi";
      if (unit === 1) result += " mốt";
      else if (unit === 5) result += " lăm";
      else if (unit > 0) result += defaultNumbers.substr(unit * 5 + 1, 4);
    } else if (ten === 1) {
      result += " mười";
      if (unit === 5) result += " lăm";
      else if (unit > 0) result += defaultNumbers.substr(unit * 5 + 1, 4);
    } else if (ten === 0 && unit > 0) {
      if (hundred > 0 || showZeroHundred) result += " lẻ";
      result += defaultNumbers.substr(unit * 5 + 1, 4);
    }

    return result;
  }

  let str = "";
  let i = 0;
  let remaining = n;

  do {
    let group = remaining % 1000;
    if (group > 0) {
      let groupStr = readThreeDigits(group, remaining > 1000);
      str = groupStr + units[i] + str;
    }
    i++;
    remaining = Math.floor(remaining / 1000);
  } while (remaining > 0);

  str = str.trim();
  if (!str) return "Không đồng";
  const capitalized = str.charAt(0).toUpperCase() + str.slice(1) + " đồng chẵn";
  return capitalized.replace(/\s+/g, " ");
}
