/** 单个工具能力的元数据（每个 features/<section>/<id>/meta.ts 导出） */
export type FeatureStatus = "ready" | "coming";

export interface FeatureMeta {
  /** 与文件夹名一致，全局唯一建议 section-id */
  id: string;
  /** 板块目录名，如 pdf / crypto */
  section: string;
  /** 中文标题（locales 可后补 feature.<section>.<id>.title） */
  title: string;
  description?: string;
  /** 默认是否对外可用；可被 features.override.json 覆盖 */
  enabled?: boolean;
  /** ready=可交互；coming=即将上线占位 */
  status?: FeatureStatus;
  /** 排序，越小越靠前 */
  order?: number;
  /** 目录分组（CPBOX 式分栏用），如「页面操作」 */
  group?: string;
  keywords?: string[];
}

export interface ResolvedFeature extends FeatureMeta {
  enabled: boolean;
  status: FeatureStatus;
  /** 相对站点根路径，无 locale 前缀 */
  href: string;
  /** 是否存在 tool.ts 挂载模块 */
  hasTool: boolean;
}
