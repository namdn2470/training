import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  crumbs = [],
  actions,
}: {
  title: string;
  crumbs?: { label: string; to?: string }[];
  actions?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
      <div className="min-w-0">
        <nav className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground mb-1.5 overflow-x-auto whitespace-nowrap [-ms-overflow-style:none] [scrollbar-width:none]">

          <Link to="/dashboard" className="hover:text-foreground">
            {t("app.home")}
          </Link>
          {crumbs.map((c, i) => (
            <span
              key={`${typeof c.label === "string" ? c.label : "crumb"}-${i}`}
              className="flex items-center gap-1.5"
            >
              <ChevronRight className="size-3.5" />
              {c.to ? (
                <Link to={c.to} className="hover:text-foreground">
                  {c.label}
                </Link>
              ) : (
                <span className="text-foreground/80">{c.label}</span>
              )}
            </span>
          ))}
        </nav>
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight break-words">
          {title}
        </h1>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 [&_button]:min-h-9">{actions}</div>
      )}

    </div>
  );
}
