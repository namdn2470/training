import { useEffect, useRef, useState } from "react";
import { getRepositories } from "@/data/repository-provider";
import { supabase } from "@/integrations/supabase/client";

type Theme = "light" | "dark";

const STORAGE_KEY = "app-theme";

function readLocal(): Theme {
  if (typeof window === "undefined") return "light";
  const stored = window.localStorage.getItem(STORAGE_KEY) as Theme | null;
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);
  const userIdRef = useRef<string | null>(null);
  const hydratedFromProfileRef = useRef(false);

  useEffect(() => {
    setTheme(readLocal());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme, mounted]);

  useEffect(() => {
    if (!mounted) return;
    const { profile } = getRepositories();

    const applyForUser = async (userId: string | null) => {
      userIdRef.current = userId;
      if (!userId) {
        hydratedFromProfileRef.current = false;
        return;
      }
      const remote = await profile.getThemePreference(userId).catch(() => null);
      if (remote === "light" || remote === "dark") {
        hydratedFromProfileRef.current = true;
        setTheme(remote);
      } else {
        hydratedFromProfileRef.current = true;
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      applyForUser(data.session?.user.id ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      applyForUser(session?.user.id ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [mounted]);

  useEffect(() => {
    if (!mounted || !hydratedFromProfileRef.current) return;
    const userId = userIdRef.current;
    if (!userId) return;
    // Fire-and-forget: theme persistence must not block UI. Errors are logged
    // (dev-visible) but not surfaced to the user — a failed remote sync leaves
    // the local theme intact, which is the desired behavior.
    getRepositories()
      .profile.setThemePreference(userId, theme)
      .catch((e) => {
        console.warn("[useTheme] failed to persist theme", e);
      });
  }, [theme, mounted]);

  const toggle = () => setTheme((prev) => (prev === "light" ? "dark" : "light"));
  const set = (value: Theme) => setTheme(value);

  return { theme, toggle, set, mounted };
}
