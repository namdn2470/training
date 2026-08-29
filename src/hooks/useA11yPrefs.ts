import { useEffect, useState } from "react";

type Bool = boolean;

function readStored(key: string, mediaQuery: string): boolean {
  if (typeof window === "undefined") return false;
  const v = window.localStorage.getItem(key);
  if (v === "true") return true;
  if (v === "false") return false;
  return window.matchMedia(mediaQuery).matches;
}

export function useA11yPrefs() {
  const [highContrast, setHighContrast] = useState<Bool>(false);
  const [reduceMotion, setReduceMotion] = useState<Bool>(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setHighContrast(readStored("a11y-contrast", "(prefers-contrast: more)"));
    setReduceMotion(readStored("a11y-reduce-motion", "(prefers-reduced-motion: reduce)"));
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle("high-contrast", highContrast);
    window.localStorage.setItem("a11y-contrast", String(highContrast));
  }, [highContrast, mounted]);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle("reduce-motion", reduceMotion);
    window.localStorage.setItem("a11y-reduce-motion", String(reduceMotion));
  }, [reduceMotion, mounted]);

  return {
    highContrast,
    reduceMotion,
    toggleHighContrast: () => setHighContrast((v) => !v),
    toggleReduceMotion: () => setReduceMotion((v) => !v),
    mounted,
  };
}
