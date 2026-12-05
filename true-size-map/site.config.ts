/** 品牌与合规字段——新建站时由 Admin 替换占位符；联系方式以后台组织设置为准 */
export const siteConfig = {
  name: "真实大小地图",
  brandName: "真实大小地图",
  slug: "true-size-map",
  tagline: "拖动国家，看清墨卡托投影背后的真实面积。",
  legalName: "True Size Map",
  contactEmail: "blackshor4@gmail.com",
  supportEmail: "blackshor4@gmail.com",
  affiliateEmail: "blackshor4@gmail.com",
  governingLaw:
    "本条款的订立、效力、解释、履行与争议解决均适用中华人民共和国大陆地区法律（不含冲突法规范）。因本条款或本服务引起的争议，双方应先行友好协商；协商不成的，任何一方可向运营方主要经营地有管辖权的人民法院提起诉讼。若你所在司法辖区强制性消费者保护规定要求在当地解决争议，则以该等强制性规定为准。",
  lastUpdated: "2026-12-03",
  /** 联盟计划页与页脚链接：默认关闭，管理后台开启后为 true */
  affiliateEnabled: false,
  affiliate: {
    commissionRate: "25%",
    cookieDays: 30,
    minPayout: "$50",
    attribution: "last-click",
    exclusions: ["免费试用", "税费与手续费", "企业合同差额"],
  },
  /**
   * 隐私保留期限（天/年）——隐私政策表格读取；站点可覆盖。
   * 分析事件仅在 Cookie「全部允许」且 Umami 已配置时才会采集。
   */
  retention: {
    accessLogsDays: 30,
    analyticsDays: 90,
    emailListDaysAfterUnsub: 30,
    accountAfterCloseDays: 30,
    backupDays: 30,
    paymentYears: 7,
  },
  /**
   * 隐私 B 层：站点特殊数据处理说明。无则隐私页显示「暂无额外说明」。
   * 例：[{ title: "本站计算器", body: "输入仅在浏览器本地计算，不上传服务器。" }]
   */
  privacyExtras: [
    {
      title: "地图计算仅在浏览器本地进行",
      body: "国家边界数据（Natural Earth 1:110m，公有领域）随页面静态加载；拖动、旋转、面积计算与分享卡片生成均在你的浏览器内完成，不上传服务器。",
    },
    {
      title: "分享链接",
      body: "分享链接只在网址 # 片段中记录所选国家与位置，这部分不会发送到服务器。",
    },
  ] as { title?: string; body: string }[],
  locale: "zh-CN",
  defaultLocale: "zh",
  locales: ["zh", "en"],
  /** Umami：由 Admin「流量 → 同步站点」写入；须经 Cookie 同意后才注入脚本 */
  umamiWebsiteId: "",
  umamiScriptUrl: "https://umami.openbasegames.online/script.js",
  /**
   * 功能开关覆盖：键为 `section/id`，false=强制即将上线，true=允许就绪。
   * Admin 保存后写入此字段（或生成 features.override 再合并），经发布流水线生效。
   */
  featureOverrides: {} as Record<string, boolean>,
};
