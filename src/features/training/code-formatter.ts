/**
 * Hàm chuẩn hóa mã Khóa học / Lớp học y tế tuân thủ nghiêm ngặt Check Constraint của PostgreSQL:
 * CONSTRAINT training_classes_code_format CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$')
 */

export function removeVietnameseTones(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

export function normalizeClassOrCourseCode(raw: string, defaultPrefix = "LOP"): string {
  if (!raw || !raw.trim()) {
    return `${defaultPrefix}-${Date.now().toString().slice(-4)}`;
  }

  let clean = removeVietnameseTones(raw.trim())
    .toUpperCase()
    .replace(/[\s./\\:;+*?^$()|[\]{}@#%&!=~`'"<>]+/g, "-")
    .replace(/[^A-Z0-9_-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^[-_]+/, "")
    .replace(/[-_]+$/, "");

  if (!clean) {
    clean = `${defaultPrefix}-${Date.now().toString().slice(-4)}`;
  }

  // Đảm bảo ký tự đầu tiên luôn là chữ cái hoặc số [A-Z0-9]
  if (!/^[A-Z0-9]/.test(clean)) {
    clean = `${defaultPrefix}-${clean}`;
  }

  // Đảm bảo độ dài tối thiểu là 2 ký tự (theo constraint {1,31} sau ký tự đầu => tổng min = 2)
  if (clean.length === 1) {
    clean = `${clean}1`;
  }

  // Đảm bảo độ dài tối đa là 32 ký tự
  if (clean.length > 32) {
    clean = clean.slice(0, 32).replace(/[-_]+$/, "");
  }

  return clean;
}

/**
 * Kiểm tra xem mã có hợp lệ theo chuẩn database hay không
 */
export function isValidClassCode(code: string): boolean {
  return /^[A-Z0-9][A-Z0-9_-]{1,31}$/.test(code);
}

/**
 * Tự động sinh mã lớp học gợi ý từ tên lớp hoặc mã khóa
 */
export function generateSuggestedClassCode(className?: string, courseCode?: string): string {
  if (courseCode && courseCode.trim()) {
    const cleanCourse = normalizeClassOrCourseCode(courseCode);
    const suffix = `K${String(Math.floor(Math.random() * 90) + 10)}`;
    const base = cleanCourse.startsWith("K-") ? cleanCourse.replace(/^K-/, "") : cleanCourse;
    return normalizeClassOrCourseCode(`${base}-${suffix}`);
  }

  if (className && className.trim()) {
    // Lấy các chữ cái đầu tiên của các từ
    const words = removeVietnameseTones(className.trim()).toUpperCase().split(/\s+/);
    const initials = words
      .map((w) => w.replace(/[^A-Z0-9]/g, "").slice(0, 4))
      .filter(Boolean)
      .join("-");
    if (initials && initials.length >= 2) {
      return normalizeClassOrCourseCode(`${initials.slice(0, 20)}-01`);
    }
  }

  return `LOP-${Date.now().toString().slice(-6)}`;
}
