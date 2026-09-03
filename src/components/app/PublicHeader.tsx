import { Link, useRouterState } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  HeartPulse,
  GraduationCap,
  ClipboardList,
  Award,
  Search,
  Menu,
  ChevronDown,
  Sun,
  Moon,
  Languages,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  ShieldCheck,
  Building2,
  FileCheck2,
  ExternalLink,
  Globe,
  Info,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/useTheme";
import { usePortalConfig } from "@/features/portal/portal-config";
import { HospitalLogo } from "@/components/app/HospitalLogo";

const PUBLIC_MENU = [
  { to: "/dang-ky", label: "Đăng ký khóa đào tạo", icon: ClipboardList, exact: true },
  { to: "/certificate/verify", label: "Tra cứu chứng nhận", icon: Award, exact: false },
  { to: "/dang-ky/tra-cuu", label: "Tra cứu hồ sơ & Học phí", icon: Search, exact: false },
] as const;

function isActivePath(pathname: string, to: string, exact: boolean) {
  if (to === "/dang-ky" && pathname === "/dang-ky/truc-tuyen") return true;
  return exact ? pathname === to : pathname.startsWith(to);
}

function PublicSidebarInner({ collapsed }: { collapsed: boolean }) {
  const { t } = useTranslation();
  const config = usePortalConfig();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hasActive = PUBLIC_MENU.some((m) => isActivePath(pathname, m.to, m.exact));

  return (
    <>
      {/* Brand Header with Authentic Hospital Logo */}
      <div
        className={cn(
          "flex h-20 shrink-0 items-center border-b border-sidebar-border bg-sidebar/95 px-3 backdrop-blur",
          collapsed ? "justify-center px-2" : "gap-2.5 px-3",
        )}
      >
        <Link to="/dang-ky" className="flex min-w-0 items-center gap-2.5 group">
          <HospitalLogo className="size-11 shrink-0 group-hover:scale-105 transition-transform" />
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-xs font-black uppercase tracking-tight text-sidebar-foreground">
                {config.hospitalName || "BV Đa Khoa TW Cần Thơ"}
              </div>
              <div className="truncate text-[10.5px] font-bold text-primary">
                {config.subTitle || "Trung Tâm Đào Tạo & CĐT"}
              </div>
              <div className="truncate text-[9px] font-mono text-muted-foreground mt-0.5">
                {config.facilityCode || "Mã BYT: C01.27"}
              </div>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation Menu */}
      <nav className={cn("flex-1 space-y-1 overflow-y-auto", collapsed ? "p-2" : "p-3")}>
        {collapsed ? (
          <div className="group/menu relative">
            <button
              className={cn(
                "flex w-full items-center justify-center rounded-lg px-3 py-2.5 transition-colors",
                hasActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent",
              )}
              aria-label="Đào tạo"
            >
              <GraduationCap className="size-5" />
            </button>
            <div className="absolute left-full top-0 z-50 ml-1.5 hidden min-w-[14rem] flex-col rounded-xl border border-border bg-popover p-2 shadow-xl group-hover/menu:flex">
              <div className="px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Cổng Đào Tạo Y Khoa
              </div>
              {PUBLIC_MENU.map((m) => {
                const active = isActivePath(pathname, m.to, m.exact);
                return (
                  <Link
                    key={m.to}
                    to={m.to}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                      active
                        ? "bg-primary/10 font-bold text-primary"
                        : "text-popover-foreground hover:bg-muted",
                    )}
                  >
                    <m.icon className="size-4" />
                    <span>{m.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="px-2 pt-1 pb-0 text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              Dịch vụ đào tạo trực tuyến
            </div>

            <div className="space-y-1">
              {PUBLIC_MENU.map((m) => {
                const active = isActivePath(pathname, m.to, m.exact);
                return (
                  <Link
                    key={m.to}
                    to={m.to}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all",
                      active
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                    )}
                  >
                    <m.icon className="size-4 shrink-0" />
                    <span>{m.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* Link Trang Chủ Bệnh Viện ĐKTW Cần Thơ */}
            <div className="pt-2 border-t border-sidebar-border">
              <a
                href={config.websiteUrl || "https://bvcantho.vn/"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Globe className="size-3.5" /> Website Bệnh Viện
                </span>
                <ExternalLink className="size-3" />
              </a>
            </div>

            {/* Banner hỗ trợ trong Sidebar */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs space-y-2 mt-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-primary">
                <Phone className="size-3.5" /> Hotline Tuyển Sinh:
              </div>
              <a
                href={`tel:${config.hotline.split("—")[0].trim()}`}
                className="font-bold text-foreground hover:underline block font-mono text-xs"
              >
                {config.hotline}
              </a>
              <div className="text-[10px] text-muted-foreground">
                Tư vấn hồ sơ CME, hợp đồng & học phí 24/7
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Footer Sidebar */}
      {!collapsed && (
        <div className="p-3 border-t border-sidebar-border bg-sidebar/50 text-center">
          <Link
            to="/auth/login"
            className="text-[11px] font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
          >
            Đăng nhập cán bộ / Giảng viên →
          </Link>
        </div>
      )}
    </>
  );
}

function PublicMobileNav({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { t } = useTranslation();
  const config = usePortalConfig();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    onOpenChange(false);
  }, [pathname]);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-10 shrink-0 lg:hidden"
          aria-label={t("app.expandMenu")}
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="flex w-[18rem] flex-col gap-0 bg-sidebar p-0">
        <SheetTitle className="sr-only">{config.hospitalName}</SheetTitle>
        <PublicSidebarInner collapsed={false} />
      </SheetContent>
    </Sheet>
  );
}

function PublicTopbar({
  collapsed,
  onToggle,
  menuOpen,
  onMenuOpenChange,
}: {
  collapsed: boolean;
  onToggle: () => void;
  menuOpen: boolean;
  onMenuOpenChange: (v: boolean) => void;
}) {
  const { t, i18n } = useTranslation();
  const config = usePortalConfig();
  const { theme, toggle, mounted } = useTheme();
  const setLang = (lng: string) => i18n.changeLanguage(lng);
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border bg-card/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-card/80 sm:gap-3 md:px-6">
      <PublicMobileNav open={menuOpen} onOpenChange={onMenuOpenChange} />
      <Button
        variant="ghost"
        size="icon"
        onClick={onToggle}
        aria-label={collapsed ? t("app.expandMenu") : t("app.collapseMenu")}
        className="hidden lg:inline-flex"
      >
        {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
      </Button>

      {/* Hospital Brand & Official Link on Topbar */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <HospitalLogo className="size-9 shrink-0 hidden sm:block" />
        <div className="min-w-0">
          <div className="truncate text-xs md:text-sm font-black uppercase text-foreground tracking-tight">
            {config.hospitalName}
          </div>
          <div className="truncate text-[10px] md:text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span>{config.subTitle}</span>
            <span>·</span>
            <span className="text-primary font-semibold">{config.facilityCode}</span>
          </div>
        </div>
      </div>

      {/* Direct Link to Hospital Official Portal (bvcantho.vn) */}
      <a
        href={config.websiteUrl || "https://bvcantho.vn/"}
        target="_blank"
        rel="noopener noreferrer"
        className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-bold transition-all border border-blue-500/20"
        title="Truy cập Trang chủ Bệnh viện Đa khoa Trung ương Cần Thơ"
      >
        <Globe className="size-3.5" />
        <span>Trang chủ bvcantho.vn</span>
        <ExternalLink className="size-3" />
      </a>

      {/* Hotline Badge on Topbar */}
      <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold">
        <Phone className="size-3.5" />
        <span>Hotline: {config.hotline.split("—")[0].trim()}</span>
      </div>

      <Button
        variant="ghost"
        size="icon"
        onClick={toggle}
        aria-label={theme === "dark" ? t("common.light") : t("common.dark")}
      >
        {mounted && theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t("common.lang")}>
            <Languages className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setLang("vi")}>🇻🇳 {t("common.vi")}</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setLang("en")}>🇬🇧 {t("common.en")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

export function PublicPage({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-300 ease-in-out lg:flex",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <PublicSidebarInner collapsed={collapsed} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <PublicTopbar
          collapsed={collapsed}
          onToggle={() => setCollapsed((v) => !v)}
          menuOpen={menuOpen}
          onMenuOpenChange={setMenuOpen}
        />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

export function PublicHeader() {
  return null;
}
