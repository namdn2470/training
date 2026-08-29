import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  UserCog,
  ClipboardCheck,
  BarChart3,
  BadgeCheck,
  Network,
  Building2,
  CalendarRange,
  Calendar,
  Activity,
  MessageSquareWarning,
  FileBarChart,
  FileText,
  Database,
  Settings2,
  Target,
  FileSignature,
} from "lucide-react";
import { PERMISSIONS, type PermissionCode } from "@/features/authorization";
import type { PermissionEvaluator } from "@/features/authorization";

export interface NavigationItem {
  id: string;
  labelKey: string;
  href?: string;
  icon: LucideIcon;
  permission?: PermissionCode;
  anyOf?: PermissionCode[];
  children?: NavigationItem[];
}

export const NAVIGATION: ReadonlyArray<NavigationItem> = [
  {
    id: "dashboard",
    labelKey: "nav.dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    permission: PERMISSIONS.DASHBOARD_VIEW,
  },
  {
    id: "training",
    labelKey: "nav.training",
    icon: GraduationCap,
    children: [
      {
        id: "training.classes",
        labelKey: "nav.classes",
        href: "/dao-tao/lop",
        icon: ClipboardCheck,
        permission: PERMISSIONS.TRAINING_CLASSES_VIEW,
      },
      {
        id: "training.sessions",
        labelKey: "nav.sessions",
        href: "/dao-tao/buoi-hoc",
        icon: Calendar,
        permission: PERMISSIONS.TRAINING_CLASSES_VIEW,
      },
      {
        id: "training.registration_config",
        labelKey: "nav.registrationConfig",
        href: "/dao-tao/cau-hinh-dang-ky",
        icon: ClipboardCheck,
        permission: PERMISSIONS.ENROLLMENT_MANAGE,
      },
      {
        id: "training.online_applicants",
        labelKey: "nav.onlineApplicants",
        href: "/dao-tao/hoc-vien-dang-ky",
        icon: Users,
        permission: PERMISSIONS.ENROLLMENT_MANAGE,
      },
      {
        id: "training.students",
        labelKey: "nav.students",
        href: "/dao-tao/hoc-vien",
        icon: Users,
        permission: PERMISSIONS.STUDENTS_VIEW,
      },
      {
        id: "training.lecturers",
        labelKey: "nav.lecturers",
        href: "/dao-tao/giang-vien",
        icon: UserCog,
        permission: PERMISSIONS.INSTRUCTORS_VIEW,
      },
      {
        id: "training.attendance",
        labelKey: "nav.attendance",
        href: "/dao-tao/diem-danh",
        icon: ClipboardCheck,
        permission: PERMISSIONS.ATTENDANCE_VIEW,
      },
      {
        id: "training.results",
        labelKey: "nav.results",
        href: "/dao-tao/ket-qua",
        icon: BarChart3,
        permission: PERMISSIONS.RESULTS_VIEW,
      },
      {
        id: "training.contracts",
        labelKey: "nav.contracts",
        href: "/dao-tao/hop-dong",
        icon: FileSignature,
        permission: PERMISSIONS.ENROLLMENT_MANAGE,
      },
      {
        id: "training.certificates",
        labelKey: "nav.certificates",
        href: "/dao-tao/chung-nhan",
        icon: BadgeCheck,
        permission: PERMISSIONS.CERTIFICATES_VIEW,
      },
      {
        id: "training.certificate-templates",
        labelKey: "nav.certificateTemplates",
        href: "/dao-tao/mau-chung-nhan",
        icon: BadgeCheck,
        permission: PERMISSIONS.CERTIFICATES_ISSUE,
      },
    ],
  },
  {
    id: "referral",
    labelKey: "nav.referral",
    icon: Network,
    children: [
      {
        id: "referral.units",
        labelKey: "nav.units",
        href: "/chi-dao-tuyen/don-vi",
        icon: Building2,
        permission: PERMISSIONS.REFERRAL_UNITS_VIEW,
      },
      {
        id: "referral.plans",
        labelKey: "nav.plans",
        href: "/chi-dao-tuyen/ke-hoach",
        icon: CalendarRange,
        permission: PERMISSIONS.REFERRAL_PLANS_VIEW,
      },
      {
        id: "referral.activities",
        labelKey: "nav.activities",
        href: "/chi-dao-tuyen/hoat-dong",
        icon: Activity,
        permission: PERMISSIONS.REFERRAL_ACTIVITIES_VIEW,
      },
      {
        id: "referral.recommendations",
        labelKey: "nav.recommendations",
        href: "/chi-dao-tuyen/kien-nghi",
        icon: MessageSquareWarning,
        permission: PERMISSIONS.RECOMMENDATIONS_VIEW,
      },
      {
        id: "referral.calendar",
        labelKey: "nav.referralCalendar",
        href: "/chi-dao-tuyen/lich",
        icon: CalendarRange,
        permission: PERMISSIONS.REFERRAL_PLANS_VIEW,
      },
    ],
  },
  {
    id: "reports",
    labelKey: "nav.reports",
    icon: FileBarChart,
    children: [
      {
        id: "reports.training",
        labelKey: "nav.reportTraining",
        href: "/bao-cao/dao-tao",
        icon: FileBarChart,
        permission: PERMISSIONS.REPORTS_TRAINING_VIEW,
      },
      {
        id: "reports.referral",
        labelKey: "nav.reportReferral",
        href: "/bao-cao/chi-dao-tuyen",
        icon: FileBarChart,
        permission: PERMISSIONS.REPORTS_REFERRAL_VIEW,
      },
    ],
  },
  {
    id: "documents",
    labelKey: "nav.documents",
    href: "/tai-lieu",
    icon: FileText,
    permission: PERMISSIONS.DOCUMENTS_VIEW,
  },
  {
    id: "idp",
    labelKey: "nav.idp",
    href: "/tai-khoan/idp",
    icon: Target,
    permission: PERMISSIONS.IDP_VIEW,
  },
  {
    id: "reports.idp",
    labelKey: "nav.reportIdp",
    href: "/bao-cao/idp",
    icon: FileBarChart,
    permission: PERMISSIONS.IDP_MANAGE,
  },
  {
    id: "catalog",
    labelKey: "nav.catalog",
    href: "/danh-muc",
    icon: Database,
    permission: PERMISSIONS.MASTER_DATA_VIEW,
  },
  {
    id: "admin",
    labelKey: "nav.admin",
    href: "/quan-tri",
    icon: Settings2,
    anyOf: [
      PERMISSIONS.USERS_VIEW,
      PERMISSIONS.USERS_MANAGE,
      PERMISSIONS.ROLES_VIEW,
      PERMISSIONS.ROLES_MANAGE,
      PERMISSIONS.AUDIT_LOGS_VIEW,
    ],
  },
  {
    id: "admin.members",
    labelKey: "nav.adminMembers",
    href: "/quan-tri/thanh-vien",
    icon: Settings2,
    anyOf: [PERMISSIONS.USERS_MANAGE, PERMISSIONS.ROLES_MANAGE, PERMISSIONS.ORG_MEMBERSHIP_MANAGE],
  },
  {
    id: "admin.tenant",
    labelKey: "nav.adminTenant",
    href: "/quan-tri/tenant",
    icon: Settings2,
    anyOf: [PERMISSIONS.USERS_MANAGE, PERMISSIONS.ROLES_MANAGE, PERMISSIONS.ORG_TENANT_READ],
  },
];

function itemAllowed(item: NavigationItem, ev: PermissionEvaluator): boolean {
  if (item.permission && !ev.hasPermission(item.permission)) return false;
  if (item.anyOf && !ev.hasAnyPermission(item.anyOf)) return false;
  return true;
}

/**
 * Filter the navigation registry against a permission evaluator.
 * - Leaf items without permission pass through.
 * - Groups (with `children`) render only if at least one child is visible.
 * - Original arrays are not mutated.
 */
export function filterNavigation(
  items: ReadonlyArray<NavigationItem>,
  evaluator: PermissionEvaluator,
): NavigationItem[] {
  const out: NavigationItem[] = [];
  for (const item of items) {
    if (item.children && item.children.length > 0) {
      const visibleChildren = filterNavigation(item.children, evaluator).filter((c) =>
        itemAllowed(c, evaluator),
      );
      if (visibleChildren.length === 0) continue;
      out.push({ ...item, children: visibleChildren });
      continue;
    }
    if (!itemAllowed(item, evaluator)) continue;
    out.push(item);
  }
  return out;
}

/** Route → required permission(s). Used by AppLayout to gate route content. */
export interface RoutePermissionRule {
  prefix: string;
  permission?: PermissionCode;
  anyOf?: PermissionCode[];
}

export const ROUTE_PERMISSION_RULES: ReadonlyArray<RoutePermissionRule> = [
  { prefix: "/dashboard", permission: PERMISSIONS.DASHBOARD_VIEW },
  { prefix: "/dao-tao/lop", permission: PERMISSIONS.TRAINING_CLASSES_VIEW },
  { prefix: "/dao-tao/buoi-hoc", permission: PERMISSIONS.TRAINING_CLASSES_VIEW },
  
  { prefix: "/dao-tao/dang-ky-moi", permission: PERMISSIONS.ENROLLMENT_INTAKE },
  
  { prefix: "/dao-tao/cau-hinh-dang-ky", permission: PERMISSIONS.ENROLLMENT_MANAGE },
  { prefix: "/dao-tao/hoc-vien-dang-ky", permission: PERMISSIONS.ENROLLMENT_MANAGE },
  { prefix: "/dao-tao/hoc-vien", permission: PERMISSIONS.STUDENTS_VIEW },
  { prefix: "/dao-tao/giang-vien", permission: PERMISSIONS.INSTRUCTORS_VIEW },
  { prefix: "/dao-tao/diem-danh", permission: PERMISSIONS.ATTENDANCE_VIEW },
  { prefix: "/dao-tao/ket-qua", permission: PERMISSIONS.RESULTS_VIEW },
  { prefix: "/dao-tao/chung-nhan", permission: PERMISSIONS.CERTIFICATES_VIEW },
  { prefix: "/dao-tao/mau-chung-nhan", permission: PERMISSIONS.CERTIFICATES_ISSUE },
  { prefix: "/chi-dao-tuyen/don-vi", permission: PERMISSIONS.REFERRAL_UNITS_VIEW },
  { prefix: "/chi-dao-tuyen/ke-hoach", permission: PERMISSIONS.REFERRAL_PLANS_VIEW },
  { prefix: "/chi-dao-tuyen/hoat-dong", permission: PERMISSIONS.REFERRAL_ACTIVITIES_VIEW },
  { prefix: "/chi-dao-tuyen/kien-nghi", permission: PERMISSIONS.RECOMMENDATIONS_VIEW },
  { prefix: "/chi-dao-tuyen/lich", permission: PERMISSIONS.REFERRAL_PLANS_VIEW },
  { prefix: "/bao-cao/dao-tao", permission: PERMISSIONS.REPORTS_TRAINING_VIEW },
  { prefix: "/bao-cao/chi-dao-tuyen", permission: PERMISSIONS.REPORTS_REFERRAL_VIEW },
  { prefix: "/tai-lieu", permission: PERMISSIONS.DOCUMENTS_VIEW },
  { prefix: "/danh-muc", permission: PERMISSIONS.MASTER_DATA_VIEW },
  {
    prefix: "/quan-tri",
    anyOf: [
      PERMISSIONS.USERS_VIEW,
      PERMISSIONS.USERS_MANAGE,
      PERMISSIONS.ROLES_VIEW,
      PERMISSIONS.ROLES_MANAGE,
      PERMISSIONS.AUDIT_LOGS_VIEW,
    ],
  },
  {
    prefix: "/quan-tri/thanh-vien",
    anyOf: [PERMISSIONS.USERS_MANAGE, PERMISSIONS.ROLES_MANAGE, PERMISSIONS.ORG_MEMBERSHIP_MANAGE],
  },
  {
    prefix: "/quan-tri/tenant",
    anyOf: [PERMISSIONS.USERS_MANAGE, PERMISSIONS.ROLES_MANAGE, PERMISSIONS.ORG_TENANT_READ],
  },
  { prefix: "/tai-khoan/idp", permission: PERMISSIONS.IDP_VIEW },
  { prefix: "/quan-tri/idp", permission: PERMISSIONS.IDP_MANAGE },
  { prefix: "/bao-cao/idp", permission: PERMISSIONS.IDP_MANAGE },
];

export function findRouteRule(pathname: string): RoutePermissionRule | null {
  let best: RoutePermissionRule | null = null;
  for (const rule of ROUTE_PERMISSION_RULES) {
    if (pathname === rule.prefix || pathname.startsWith(rule.prefix + "/")) {
      if (!best || rule.prefix.length > best.prefix.length) best = rule;
    }
  }
  return best;
}
