import type { APIRoute } from "astro";
import { siteConfig } from "../../site.config";
import { localePrefix } from "../lib/i18n";

const basePaths = [
  "/",
  "/about/",
  "/terms/",
  "/publishing-terms/",
  "/privacy/",
  "/security/",
];

export const GET: APIRoute = ({ site }) => {
  const origin = site?.origin || `https://${siteConfig.slug}.pages.dev`;
  const paths = [...basePaths];
  if (siteConfig.affiliateEnabled) paths.push("/affiliate/");

  for (const loc of siteConfig.locales || []) {
    if (loc === siteConfig.defaultLocale) continue;
    const p = localePrefix(loc, siteConfig.defaultLocale);
    for (const b of basePaths) paths.push(`${p}${b}`);
  }

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map((p) => `  <url><loc>${origin}${p}</loc><changefreq>weekly</changefreq></url>`)
  .join("\n")}
</urlset>`;
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
