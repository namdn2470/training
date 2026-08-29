import { Link, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  Building2,
  ChevronDown,
  Search,
  Languages,
  HeartPulse,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Accessibility,
  Contrast,
  Zap,
  Check,
} from "lucide-react";
import { Menu } from "lucide-react";
import { NotificationBell } from "@/features/notifications";
import { MobileTabBar } from "@/components/app/MobileTabBar";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "@/hooks/useTheme";
import { useA11yPrefs } from "@/hooks/useA11yPrefs";
import { useAuth } from "@/features/auth/use-auth";
import { toast } from "sonner";
import {
  NAVIGATION,
  filterNavigation,
  findRouteRule,
  type NavigationItem,
} from "@/config/navigation";
import { RoutePermissionGuard, usePermissionEvaluator } from "@/features/authorization";

function SidebarGroup({
  item,
  pathname,
  collapsed,
}: {
  item: NavigationItem;
  pathname: string;
  collapsed: boolean;
}) {
  const { t } = useTranslation();
  const hasActive = item.children?.some((c) => c.href && pathname.startsWith(c.href));
  const [open, setOpen] = useState<boolean>(hasActive ?? true);
  const Icon = item.icon;

  if (collapsed) {
    return (
      <div className="relative group/menu">
        <button
          className={cn(
            "w-full flex items-center justify-center px-3 py-2.5 rounded-md transition-colors",
            hasActive
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-sidebar-foreground/80 hover:bg-sidebar-accent",
          )}
          aria-label={t(item.labelKey)}
        >
          <Icon className="size-5" />
        </button>
        <div className="absolute left-full top-0 ml-1.5 hidden group-hover/menu:flex flex-col min-w-[11rem] bg-popover border border-border rounded-lg shadow-lg p-1.5 z-50">
          <div className="px-2.5 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            {t(item.labelKey)}
          </div>
          {item.children?.map((c) => {
            const CIcon = c.icon;
            const active =
              c.href && (c.href === "/" ? pathname === "/" : pathname.startsWith(c.href));
            return (
              <Link
                key={c.id}
                to={c.href!}
                className={cn(
                  "flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm transition-colors",
                  active
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-popover-foreground hover:bg-muted",
                )}
              >
                <CIcon className="size-4" />
                <span>{t(c.labelKey)}</span>
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent transition-colors"
      >
        <Icon className="size-4" />
        <span className="flex-1 text-left">{t(item.labelKey)}</span>
        <ChevronDown
          className={cn("size-4 transition-transform", open ? "rotate-0" : "-rotate-90")}
        />
      </button>
      {open && (
        <div className="mt-1 ml-3 pl-3 border-l border-sidebar-border space-y-0.5">
          {item.children?.map((c) => {
            const CIcon = c.icon;
            const active =
              c.href && (c.href === "/" ? pathname === "/" : pathname.startsWith(c.href));
            return (
              <Link
                key={c.id}
                to={c.href!}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
                  active
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                )}
              >
                <CIcon className="size-4" />
                <span>{t(c.labelKey)}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SidebarInner({ collapsed }: { collapsed: boolean }) {
  const { t } = useTranslation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const evaluator = usePermissionEvaluator();
  const items = useMemo(() => filterNavigation(NAVIGATION, evaluator), [evaluator]);
  return (
    <>
      <div
        className={cn(
          "h-16 flex items-center border-b border-sidebar-border shrink-0",
          collapsed ? "justify-center px-2" : "px-4 gap-2.5",
        )}
      >
        <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <HeartPulse className="size-5" />
        </div>
        {!collapsed && (
          <div className="leading-tight overflow-hidden min-w-0">
            <div className="text-sm font-semibold text-sidebar-foreground truncate">
              {t("app.name")}
            </div>
            <div className="text-[11px] text-muted-foreground truncate">{t("app.tagline")}</div>
          </div>
        )}
      </div>
      <nav className={cn("flex-1 overflow-y-auto space-y-1", collapsed ? "p-2" : "p-3")}>
        {items.map((item) => {
          if (item.children)
            return (
              <SidebarGroup key={item.id} item={item} pathname={pathname} collapsed={collapsed} />
            );
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href!);
          return (
            <Link
              key={item.id}
              to={item.href!}
              className={cn(
                "flex rounded-md text-sm font-medium transition-colors",
                collapsed
                  ? "items-center justify-center px-3 py-2.5"
                  : "items-center gap-3 px-3 py-2.5",
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent",
              )}
              aria-label={collapsed ? t(item.labelKey) : undefined}
            >
              <Icon className={collapsed ? "size-5" : "size-4"} />
              {!collapsed && <span>{t(item.labelKey)}</span>}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

function Sidebar({ collapsed }: { collapsed: boolean }) {
  return (
    <aside
      className={cn(
        "hidden lg:flex shrink-0 flex-col bg-sidebar border-r border-sidebar-border transition-[width] duration-300 ease-in-out",
        collapsed ? "w-16" : "w-64",
      )}
    >
      <SidebarInner collapsed={collapsed} />
    </aside>
  );
}

function MobileNav({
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
          className="lg:hidden size-10 shrink-0"
          aria-label={t("app.expandMenu")}
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[17rem] p-0 bg-sidebar flex flex-col gap-0">
        <SheetTitle className="sr-only">{t("app.name")}</SheetTitle>
        <SidebarInner collapsed={false} />
      </SheetContent>
    </Sheet>
  );
}



function Topbar({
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
    <header className="h-14 lg:h-16 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 border-b border-border flex items-center gap-1.5 sm:gap-3 px-3 md:px-6 sticky top-0 z-30 pt-[env(safe-area-inset-top)] h-[calc(3.5rem+env(safe-area-inset-top))] lg:h-16 lg:pt-0">
      <MobileNav open={menuOpen} onOpenChange={onMenuOpenChange} />

      <Button
        variant="ghost"
        size="icon"
        onClick={onToggle}
        aria-label={collapsed ? t("app.expandMenu") : t("app.collapseMenu")}
        className="hidden lg:inline-flex"
      >
        {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
      </Button>
      <div className="flex-1 min-w-0 max-w-2xl hidden sm:block">
        <div className="relative">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder={t("app.search")} className="pl-9 bg-background" />
        </div>
      </div>
      <div className="flex-1 sm:hidden min-w-0 truncate text-sm font-semibold">{t("app.name")}</div>
      <Button variant="outline" size="sm" className="hidden md:inline-flex gap-2">
        <Building2 className="size-4" />
        {t("app.hospital")}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={toggle}
        aria-label={theme === "dark" ? t("common.light") : t("common.dark")}
        className="hidden sm:inline-flex"
      >
        {mounted && theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
      </Button>
      <div className="hidden sm:contents">
        <A11yMenu />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("common.lang")}
            className="hidden sm:inline-flex"
          >
            <Languages className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setLang("vi")}>🇻🇳 {t("common.vi")}</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setLang("en")}>🇬🇧 {t("common.en")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <NotificationBell />
      <AccountMenu onToggleTheme={toggle} theme={theme} mounted={mounted} setLang={setLang} />
    </header>
  );
}


function AccountMenu({
  onToggleTheme,
  theme,
  mounted,
  setLang,
}: {
  onToggleTheme: () => void;
  theme: string;
  mounted: boolean;
  setLang: (lng: string) => void;
}) {
  const { t } = useTranslation();
  const { user, status, signOut } = useAuth();
  const navigate = useNavigate();

  const displayName = user?.displayName || user?.email || "";
  const initials = displayName
    .split(/\s+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(-2)
    .join("")
    .toUpperCase();

  if (status === "loading") {
    return <div className="h-9 w-24 rounded-md bg-muted animate-pulse" aria-hidden="true" />;
  }

  if (!user) {
    return (
      <Button variant="default" size="sm" onClick={() => navigate({ to: "/auth/login" })}>
        {t("common.signIn")}
      </Button>
    );
  }

  const handleSignOut = async () => {
    await signOut();
    toast.success(t("auth.signedOut"));
    navigate({ to: "/auth/login", replace: true });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2.5 pl-2 border-l border-border cursor-pointer">
          <Avatar className="size-9">
            {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={displayName} /> : null}
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
              {initials || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="hidden md:block leading-tight text-left">
            <div className="text-sm font-semibold truncate max-w-[9rem]">{displayName}</div>
            <div className="text-xs text-muted-foreground">{t("app.role")}</div>
          </div>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => navigate({ to: "/tai-khoan/ho-so" })}>
          {t("auth.profile")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate({ to: "/tai-khoan/doi-mat-khau" })}>
          {t("auth.changePassword")}
        </DropdownMenuItem>
        <DropdownMenuSeparator className="sm:hidden" />
        <DropdownMenuItem
          className="sm:hidden gap-2"
          onSelect={(e) => {
            e.preventDefault();
            onToggleTheme();
          }}
        >
          {mounted && theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          {mounted && theme === "dark" ? t("common.light") : t("common.dark")}
        </DropdownMenuItem>
        <DropdownMenuItem className="sm:hidden gap-2" onClick={() => setLang("vi")}>
          🇻🇳 {t("common.vi")}
        </DropdownMenuItem>
        <DropdownMenuItem className="sm:hidden gap-2" onClick={() => setLang("en")}>
          🇬🇧 {t("common.en")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleSignOut}>{t("common.signOut")}</DropdownMenuItem>
      </DropdownMenuContent>

    </DropdownMenu>
  );
}

function A11yMenu() {
  const { t } = useTranslation();
  const { highContrast, reduceMotion, toggleHighContrast, toggleReduceMotion, mounted } =
    useA11yPrefs();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("a11y.title")}>
          <Accessibility className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          {t("a11y.title")}
        </div>
        <DropdownMenuItem
          onSelect={(e) => {
            e.preventDefault();
            toggleHighContrast();
          }}
          aria-pressed={highContrast}
          className="gap-2"
        >
          <Contrast className="size-4" />
          <span className="flex-1">{t("a11y.highContrast")}</span>
          {mounted && highContrast && <Check className="size-4 text-primary" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={(e) => {
            e.preventDefault();
            toggleReduceMotion();
          }}
          aria-pressed={reduceMotion}
          className="gap-2"
        >
          <Zap className="size-4" />
          <span className="flex-1">{t("a11y.reduceMotion")}</span>
          {mounted && reduceMotion && <Check className="size-4 text-primary" />}
        </DropdownMenuItem>
        <div className="px-2 py-1.5 text-[11px] text-muted-foreground border-t border-border mt-1">
          {t("a11y.hint")}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RouteContent({ children }: { children?: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const rule = findRouteRule(pathname);
  const content = children ?? <Outlet />;
  if (!rule) return <>{content}</>;
  return (
    <RoutePermissionGuard permission={rule.permission} anyOf={rule.anyOf}>
      {content}
    </RoutePermissionGuard>
  );
}

export function AppLayout({ children }: { children?: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="min-h-screen flex bg-background text-foreground">
      <Sidebar collapsed={collapsed} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          collapsed={collapsed}
          onToggle={() => setCollapsed((v) => !v)}
          menuOpen={menuOpen}
          onMenuOpenChange={setMenuOpen}
        />
        <main className="flex-1 min-w-0 p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-6">
          <RouteContent>{children}</RouteContent>
        </main>
      </div>
      <MobileTabBar onOpenMenu={() => setMenuOpen(true)} />
    </div>
  );
}

