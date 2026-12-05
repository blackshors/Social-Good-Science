import zh from "../locales/zh.json";
import en from "../locales/en.json";

export const LOCALES = ["zh", "en", "ja", "ko"] as const;
export type Locale = (typeof LOCALES)[number];

const catalog: Record<string, Record<string, unknown>> = { zh, en };

export function isLocale(code: string): code is Locale {
  return (LOCALES as readonly string[]).includes(code);
}

export async function loadMessages(locale: string): Promise<Record<string, unknown>> {
  if (catalog[locale]) return catalog[locale]!;
  try {
    const mod = await import(`../locales/${locale}.json`);
    catalog[locale] = mod.default ?? mod;
    return catalog[locale]!;
  } catch {
    return zh as Record<string, unknown>;
  }
}

export function t(messages: Record<string, unknown>, path: string): string {
  const parts = path.split(".");
  let cur: unknown = messages;
  for (const p of parts) {
    if (!cur || typeof cur !== "object") return path;
    cur = (cur as Record<string, unknown>)[p];
  }
  return typeof cur === "string" ? cur : path;
}

/** 替换文案中的 {brand}/{legal}/{law} 等占位 */
export function tf(
  messages: Record<string, unknown>,
  path: string,
  vars: Record<string, string>,
): string {
  let out = t(messages, path);
  for (const [k, v] of Object.entries(vars)) {
    out = out.split(`{${k}}`).join(v);
  }
  return out;
}

export function localePrefix(locale: string, defaultLocale = "zh"): string {
  return locale === defaultLocale ? "" : `/${locale}`;
}

/**
 * 切换语言时保留当前路径（去掉旧语言前缀，加上新前缀）。
 * 例：/ko/security/ + en → /en/security/；/en/about/ + zh → /about/
 */
export function switchLocalePath(
  pathname: string,
  targetLocale: string,
  defaultLocale = "zh",
  locales: string[] = [...LOCALES],
): string {
  let rest = (pathname || "/").split("?")[0] || "/";
  const others = locales.filter((l) => l && l !== defaultLocale);
  for (const l of others) {
    if (rest === `/${l}` || rest === `/${l}/`) {
      rest = "/";
      break;
    }
    if (rest.startsWith(`/${l}/`)) {
      rest = rest.slice(l.length + 1);
      if (!rest.startsWith("/")) rest = `/${rest}`;
      break;
    }
  }
  if (!rest.startsWith("/")) rest = `/${rest}`;
  const prefix = localePrefix(targetLocale, defaultLocale);
  if (rest === "/") return prefix ? `${prefix}/` : "/";
  const joined = `${prefix}${rest}`.replace(/\/{2,}/g, "/");
  return joined.endsWith("/") ? joined : `${joined}/`;
}
