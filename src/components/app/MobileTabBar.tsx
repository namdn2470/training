import { Link, useRouterState } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LayoutDashboard, ClipboardCheck, GraduationCap, FileBarChart, Menu } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = { id: string; labelKey: string; href: string; icon: LucideIcon };

const TABS: Tab[] = [
  { id: "dashboard", labelKey: "nav.dashboard", href: "/dashboard", icon: LayoutDashboard },
  { id: "classes", labelKey: "nav.classes", href: "/dao-tao/lop", icon: GraduationCap },
  { id: "attendance", labelKey: "nav.attendance", href: "/dao-tao/diem-danh", icon: ClipboardCheck },
  { id: "reports", labelKey: "nav.reports", href: "/bao-cao/dao-tao", icon: FileBarChart },
];

export function MobileTabBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useTranslation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 pb-[env(safe-area-inset-bottom)]"
      aria-label={t("app.name")}
    >
      <ul className="grid grid-cols-5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = pathname.startsWith(tab.href);
          return (
            <li key={tab.id}>
              <Link
                to={tab.href}
                className={cn(
                  "flex min-h-[3.5rem] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors active:bg-muted",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <Icon className={cn("size-5", active && "scale-110 transition-transform")} />
                <span className="w-full truncate text-center leading-none">{t(tab.labelKey)}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={onOpenMenu}
            className="flex w-full min-h-[3.5rem] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium text-muted-foreground transition-colors active:bg-muted"
          >
            <Menu className="size-5" />
            <span className="w-full truncate text-center leading-none">{t("app.more")}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
