import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { vi } from "./locales/vi";
import { en } from "./locales/en";

const isBrowser = typeof window !== "undefined";
const isDev = (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV ?? false;

type MissingKeyEntry = { key: string; lngs: string[]; ns: string; count: number; lastSeen: number };
const missingKeys = new Map<string, MissingKeyEntry>();
const RATE_LIMIT_MS = 2000;
const lastLogged = new Map<string, number>();

function reportMissing(lngs: readonly string[], ns: string, key: string, fallback: string) {
  const id = `${ns}:${key}`;
  const prev = missingKeys.get(id);
  const entry: MissingKeyEntry = {
    key,
    ns,
    lngs: [...lngs],
    count: (prev?.count ?? 0) + 1,
    lastSeen: Date.now(),
  };
  missingKeys.set(id, entry);

  if (!isDev || !isBrowser) return;
  const now = Date.now();
  const last = lastLogged.get(id) ?? 0;
  if (now - last < RATE_LIMIT_MS) return;
  lastLogged.set(id, now);

  const route = window.location?.pathname ?? "-";
  // eslint-disable-next-line no-console
  console.warn(
    `[i18n] Missing key "${key}" (ns=${ns}, lngs=[${lngs.join(",")}], route=${route}, count=${entry.count}) → fallback="${fallback}"`,
  );
}

export function getMissingI18nKeys(): MissingKeyEntry[] {
  return Array.from(missingKeys.values()).sort((a, b) => b.count - a.count);
}

if (isBrowser) {
  (window as unknown as { __i18nMissing?: () => MissingKeyEntry[] }).__i18nMissing = getMissingI18nKeys;
}

if (!i18n.isInitialized) {
  const chain = i18n.use(initReactI18next);
  if (isBrowser) chain.use(LanguageDetector);

  chain.init({
    resources: {
      vi: { translation: vi },
      en: { translation: en },
    },
    lng: isBrowser ? undefined : "vi",
    fallbackLng: "vi",
    supportedLngs: ["vi", "en"],
    nonExplicitSupportedLngs: true,
    load: "languageOnly",
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
    detection: {
      // Chỉ đọc lựa chọn đã lưu; mặc định luôn là Tiếng Việt.
      order: ["localStorage"],
      caches: ["localStorage"],
      lookupLocalStorage: "app.lang",
    },

    saveMissing: true,
    missingKeyHandler: (lngs, ns, key, fallbackValue) => {
      reportMissing(lngs, ns, key, fallbackValue ?? "");
    },
    parseMissingKeyHandler: (key) => {
      // Surface the raw key visibly in dev so it's obvious in the UI.
      return isDev ? `⟪${key}⟫` : key;
    },
  });
}


export default i18n;
