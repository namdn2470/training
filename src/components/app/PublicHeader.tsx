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
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/useTheme";

const PUBLIC_MENU = [
  { to: "/dang-ky", label: "Đăng ký trực tuyến", icon: ClipboardList, exact: true },
  { to: "/certificate/verify", label: "Chứng chỉ", icon: Award, exact: false },
  { to: "/dang-ky/tra-cuu", label: "Tra cứu thông tin khóa học", icon: Search, exact: false },
] as const;

function isActivePath(pathname: string, to: string, exact: boolean) {
  if (to === "/dang-ky" && pathname === "/dang-ky/truc-tuyen") return true;
  return exact ? pathname === to : pathname.startsWith(to);
}

function PublicSidebarInner({ collapsed }: { collapsed: boolean }) {
  const { t } = useTranslation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hasActive = PUBLIC_MENU.some((m) => isActivePath(pathname, m.to, m.exact));
  const [open, setOpen] = useState<boolean>(hasActive);

  return (
    <>
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-sidebar-border",
          collapsed ? "justify-center px-2" : "gap-2.5 px-4",
        )}
      >
        <Link to="/dang-ky" className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <HeartPulse className="size-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-semibold text-sidebar-foreground">
                {t("app.name")}
              </div>
              <div className="truncate text-[11px] text-muted-foreground">
                Cổng đào tạo trực tuyến
              </div>
            </div>
          )}
        </Link>
      </div>
      <nav className={cn("flex-1 space-y-1 overflow-y-auto", collapsed ? "p-2" : "p-3")}>
        {collapsed ? (
          <div className="group/menu relative">
            <button
              className={cn(
                "flex w-full items-center justify-center rounded-md px-3 py-2.5 transition-colors",
                hasActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent",
              )}
              aria-label="Đào tạo"
            >
              <GraduationCap className="size-5" />
            </button>
            <div className="absolute left-full top-0 z-50 ml-1.5 hidden min-w-[13rem] flex-col rounded-lg border border-border bg-popover p-1.5 shadow-lg group-hover/menu:flex">
              <div className="px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Đào tạo
              </div>
              {PUBLIC_MENU.map((m) => {
                const active = isActivePath(pathname, m.to, m.exact);
                return (
                  <Link
                    key={m.to}
                    to={m.to}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors",
                      active
                        ? "bg-primary/10 font-medium text-primary"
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
          <div>
            <button
              onClick={() => setOpen(!open)}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent"
            >
              <GraduationCap className="size-4" />
              <span className="flex-1 text-left">Đào tạo</span>
              <ChevronDown
                className={cn("size-4 transition-transform", open ? "rotate-0" : "-rotate-90")}
              />
            </button>
            {open && (
              <div className="ml-3 mt-1 space-y-0.5 border-l border-sidebar-border pl-3">
                {PUBLIC_MENU.map((m) => {
                  const active = isActivePath(pathname, m.to, m.exact);
                  return (
                    <Link
                      key={m.to}
                      to={m.to}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                        active
                          ? "bg-primary/10 font-medium text-primary"
                          : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                      )}
                    >
                      <m.icon className="size-4" />
                      <span>{m.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </nav>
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
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    onOpenChange(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      <SheetContent side="left" className="flex w-[17rem] flex-col gap-0 bg-sidebar p-0">
        <SheetTitle className="sr-only">{t("app.name")}</SheetTitle>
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
  const { theme, toggle, mounted } = useTheme();
  const setLang = (lng: string) => i18n.changeLanguage(lng);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-1.5 border-b border-border bg-card/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-card/80 sm:gap-3 md:px-6 lg:h-16">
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
      <div className="min-w-0 flex-1 truncate text-sm font-semibold lg:hidden">{t("app.name")}</div>
      <div className="hidden flex-1 lg:block" />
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

/** @deprecated kept for backwards-compat imports */
export function PublicHeader() {
  return null;
}
