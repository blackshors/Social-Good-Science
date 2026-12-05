import { siteConfig } from "../../../site.config";
import type { FeatureMeta, FeatureStatus, ResolvedFeature } from "./types";

type MetaMod = { meta: FeatureMeta };

const metaGlobs = import.meta.glob("../../features/**/meta.ts", {
  eager: true,
}) as Record<string, MetaMod>;

const toolGlobs = import.meta.glob("../../features/**/tool.ts");

function keyOf(section: string, id: string) {
  return `${section}/${id}`;
}

function loadOverrides(): Record<string, boolean> {
  const raw = (siteConfig as { featureOverrides?: Record<string, boolean> })
    .featureOverrides;
  return raw && typeof raw === "object" ? { ...raw } : {};
}

function pathToSectionId(globPath: string): { section: string; id: string } | null {
  const m = globPath.replace(/\\/g, "/").match(/\/features\/([^/]+)\/([^/]+)\/meta\.ts$/);
  if (!m) return null;
  return { section: m[1], id: m[2] };
}

function hasToolModule(section: string, id: string): boolean {
  return Object.keys(toolGlobs).some((p) =>
    p.replace(/\\/g, "/").endsWith(`/features/${section}/${id}/tool.ts`),
  );
}

/** 扫描 features/** ，合并 override，供导航 / 首页 / 动态路由使用 */
export function listFeatures(opts?: { section?: string }): ResolvedFeature[] {
  const overrides = loadOverrides();
  const out: ResolvedFeature[] = [];

  for (const [globPath, mod] of Object.entries(metaGlobs)) {
    const parsed = pathToSectionId(globPath);
    if (!parsed) continue;
    const meta = mod?.meta;
    if (!meta) continue;

    const section = parsed.section;
    const id = parsed.id;
    if (opts?.section && section !== opts.section) continue;

    const k = keyOf(section, id);
    const baseEnabled = meta.enabled !== false;
    const enabled = k in overrides ? Boolean(overrides[k]) : baseEnabled;
    const hasTool = hasToolModule(section, id);
    let status: FeatureStatus = meta.status || (hasTool ? "ready" : "coming");
    if (!enabled || !hasTool) status = "coming";

    out.push({
      ...meta,
      id,
      section,
      enabled,
      status,
      hasTool,
      href: `/tools/${section}/${id}/`,
      order: meta.order ?? 1000,
      title: meta.title || id,
    });
  }

  out.sort(
    (a, b) =>
      a.section.localeCompare(b.section) ||
      (a.order ?? 1000) - (b.order ?? 1000) ||
      a.title.localeCompare(b.title, "zh"),
  );
  return out;
}

export function getFeature(section: string, id: string): ResolvedFeature | undefined {
  return listFeatures().find((f) => f.section === section && f.id === id);
}

export function listSections(): { section: string; count: number; ready: number }[] {
  const map = new Map<string, { count: number; ready: number }>();
  for (const f of listFeatures()) {
    const cur = map.get(f.section) || { count: 0, ready: 0 };
    cur.count += 1;
    if (f.status === "ready" && f.enabled) cur.ready += 1;
    map.set(f.section, cur);
  }
  return [...map.entries()]
    .map(([section, v]) => ({ section, ...v }))
    .sort((a, b) => a.section.localeCompare(b.section));
}

export function toolImporter(section: string, id: string) {
  const hit = Object.entries(toolGlobs).find(([p]) =>
    p.replace(/\\/g, "/").endsWith(`/features/${section}/${id}/tool.ts`),
  );
  return hit?.[1] as (() => Promise<{ mount?: (el: HTMLElement) => void }>) | undefined;
}
