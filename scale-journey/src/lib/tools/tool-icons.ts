/**
 * 工具/分类独立小图标（内联 SVG，通常 <500B）
 * 规则：确定性哈希 + 关键词匹配；同 id 永远同图标。见 docs/工具箱通用MD/工具箱壳层与通用板块.md
 * 本文件由 scripts/gen-tool-icons.mjs 生成，勿手改。
 */

const C = [
  "#3b82f6",
  "#0f766e",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#10b981",
  "#f97316",
  "#ec4899",
  "#6366f1",
  "#14b8a6",
  "#e11d48",
  "#2563eb",
  "#ca8a04",
  "#7c3aed"
] as const;

const G: Record<string, string> = {
  "doc": "<path d=\"M9 6h9l5 5v15H9V6zm9 1.5V12h4.5\"/>",
  "pages": "<rect x=\"8\" y=\"7\" width=\"11\" height=\"14\" rx=\"1.5\"/><rect x=\"13\" y=\"11\" width=\"11\" height=\"14\" rx=\"1.5\" fill-opacity=\".55\"/>",
  "merge": "<path d=\"M8 8h6v6H8zm10 0h6v6h-6zM11 16h10v2H11zm3 2h4v6h-4z\"/>",
  "split": "<path d=\"M15 6h2v8h-2zm0 12h2v8h-2z\"/><path d=\"M8 14h16v4H8z\" fill-opacity=\".5\"/>",
  "trash": "<path d=\"M12 8h8l1 2h4v2H7v-2h4l1-2zm1 6h2v9h-2zm4 0h2v9h-2zm4 0h2v9h-2z\"/>",
  "extract": "<path d=\"M10 7h12v4H10zm0 7h7v11H10zm9 0h3v5h3v3h-6z\"/>",
  "reorder": "<path d=\"M10 9h12v3H10zm0 6h12v3H10zm0 6h12v3H10z\"/><circle cx=\"8\" cy=\"10.5\" r=\"1.4\"/><circle cx=\"8\" cy=\"16.5\" r=\"1.4\"/><circle cx=\"8\" cy=\"22.5\" r=\"1.4\"/>",
  "edit": "<path d=\"M9 22l1.2-4.5L20 7.7l3.3 3.3L13.5 21 9 22zm12.2-12.8l1.6-1.6 2.4 2.4-1.6 1.6z\"/>",
  "nup": "<rect x=\"7\" y=\"7\" width=\"8\" height=\"8\" rx=\"1\"/><rect x=\"17\" y=\"7\" width=\"8\" height=\"8\" rx=\"1\"/><rect x=\"7\" y=\"17\" width=\"8\" height=\"8\" rx=\"1\"/><rect x=\"17\" y=\"17\" width=\"8\" height=\"8\" rx=\"1\"/>",
  "rotate": "<path d=\"M22 12a8 8 0 1 1-2.3-5.7\"/><path d=\"M22 5v7h-7\"/>",
  "crop": "<path d=\"M10 6v4H6v2h4v12h12v4h2v-4h4v-2H22V10H10V6h0zm2 6h10v10H12V12z\" fill-rule=\"evenodd\"/>",
  "watermark": "<path d=\"M8 22L16 8l8 14H8zm4.2-2h7.6L16 12.8 12.2 20z\"/>",
  "text": "<path d=\"M9 8h14v3h-5.5v13h-3V11H9V8z\"/>",
  "image": "<rect x=\"7\" y=\"9\" width=\"18\" height=\"14\" rx=\"2\"/><circle cx=\"12\" cy=\"14\" r=\"2\"/><path d=\"M7 20l5-4 4 3 3-2 4 3v2H7z\"/>",
  "lock": "<path d=\"M11 14V11a5 5 0 0 1 10 0v3h2v12H9V14h2zm2 0h6v-3a3 3 0 0 0-6 0v3z\"/>",
  "unlock": "<path d=\"M11 14V11a5 5 0 0 1 9.5-2.1l-1.8.9A3 3 0 0 0 13 11v3h10v12H9V14h2z\"/>",
  "zip": "<path d=\"M12 6h8v4h-3v2h3v3h-3v2h3v3h-3v4h-5V6zm2 4h2v2h-2zm0 5h2v2h-2z\"/>",
  "meta": "<path d=\"M9 7h14v4H9zm0 7h10v3H9zm0 6h14v3H9z\"/>",
  "info": "<circle cx=\"16\" cy=\"16\" r=\"10\" fill-opacity=\".25\"/><circle cx=\"16\" cy=\"11\" r=\"1.6\"/><path d=\"M14.5 15h3v8h-3z\"/>",
  "hash": "<path d=\"M12 7l-1 5H7v2h3.6l-.8 4H6v2h3.4l-1 5h2l1-5h4l-1 5h2l1-5H26v-2h-3.4l.8-4H28v-2h-3.2l1-5h-2l-1 5h-4l1-5h-2zm1.6 7h4l-.8 4h-4l.8-4z\"/>",
  "code": "<path d=\"M12 10l-5 6 5 6 1.5-1.5L9.5 16l4-4.5L12 10zm8 0l-1.5 1.5 4 4.5-4 4.5L20 22l5-6-5-6z\"/>",
  "key": "<path d=\"M14 18a6 6 0 1 1 4.9-2.6L26 22v4h-4v-2h-2v-2h-2l-3.1-3.1A6 6 0 0 1 14 18zm-2-6a2 2 0 1 0 0-4 2 2 0 0 0 0 4z\"/>",
  "chart": "<path d=\"M7 24V12h3v12H7zm7 0V8h3v16h-3zm7 0V15h3v9h-3z\"/>",
  "pie": "<path d=\"M16 6v10h10A10 10 0 1 1 16 6zm2 0a8 8 0 0 1 8 8H18V6z\"/>",
  "qr": "<path d=\"M7 7h8v8H7V7zm2 2v4h4V9H9zm8-2h8v8h-8V7zm2 2v4h4V9h-4zM7 17h8v8H7v-8zm2 2v4h4v-4H9zm12 0h2v2h-2zm4 0h2v2h-2zm-4 4h2v2h-2zm4 0h2v4h-4v-2h2v-2z\"/>",
  "link": "<path d=\"M13 18l6-6a3.5 3.5 0 0 0-5-5l-1 1 1.4 1.4 1-1a1.5 1.5 0 1 1 2.1 2.1l-6 6a1.5 1.5 0 1 1-2.1-2.1l.7-.7L9 12.3l-.7.7a3.5 3.5 0 0 0 5 5z\"/>",
  "globe": "<circle cx=\"16\" cy=\"16\" r=\"10\" fill-opacity=\".3\"/><path d=\"M6 16h20M16 6c3 3.5 3 12.5 0 20M16 6c-3 3.5-3 12.5 0 20\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.6\"/>",
  "clock": "<circle cx=\"16\" cy=\"16\" r=\"10\" fill-opacity=\".3\"/><path d=\"M16 9v8l5 3\" stroke=\"#fff\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/>",
  "calc": "<rect x=\"8\" y=\"6\" width=\"16\" height=\"20\" rx=\"2\"/><path d=\"M11 10h10v3H11zm0 6h3v3h-3zm5 0h3v3h-3zm-5 5h3v3h-3zm5 0h3v3h-3z\"/>",
  "percent": "<path d=\"M10 22L22 10\"/><circle cx=\"11\" cy=\"11\" r=\"3\"/><circle cx=\"21\" cy=\"21\" r=\"3\"/>",
  "money": "<circle cx=\"16\" cy=\"16\" r=\"10\" fill-opacity=\".3\"/><path d=\"M16 8v2.2m0 11.6V24m-4-10c0-2 1.8-3.5 4-3.5s4 1.2 4 3.2-1.5 2.8-4 3.3-4 1.4-4 3.5 1.8 3.5 4 3.5 4-1.5 4-3.5\" stroke=\"#fff\" stroke-width=\"1.7\" fill=\"none\"/>",
  "color": "<circle cx=\"12\" cy=\"14\" r=\"5\"/><circle cx=\"20\" cy=\"14\" r=\"5\" fill-opacity=\".7\"/><circle cx=\"16\" cy=\"20\" r=\"5\" fill-opacity=\".55\"/>",
  "gradient": "<path d=\"M7 8h18v16H7z\"/><path d=\"M7 8h18v16H7z\" fill=\"#fff\" fill-opacity=\".35\"/>",
  "shadow": "<rect x=\"9\" y=\"9\" width=\"12\" height=\"12\" rx=\"2\"/><rect x=\"13\" y=\"13\" width=\"12\" height=\"12\" rx=\"2\" fill-opacity=\".4\"/>",
  "flex": "<rect x=\"6\" y=\"10\" width=\"6\" height=\"12\" rx=\"1\"/><rect x=\"13\" y=\"10\" width=\"6\" height=\"12\" rx=\"1\"/><rect x=\"20\" y=\"10\" width=\"6\" height=\"12\" rx=\"1\"/>",
  "svg": "<path d=\"M8 16c0-4 3-7 8-7s6 2 6 4-2 3-5 3h-2c-2 0-3 1-3 2.5S14 22 17 22c3 0 5-1.2 6-3\"/><circle cx=\"11\" cy=\"12\" r=\"1.5\"/>",
  "video": "<rect x=\"6\" y=\"9\" width=\"14\" height=\"14\" rx=\"2\"/><path d=\"M20 13l6-3v12l-6-3v-6z\"/>",
  "audio": "<path d=\"M8 12h3l5-4v16l-5-4H8v-8zm14 1a5 5 0 0 1 0 6\"/><path d=\"M24 10a8 8 0 0 1 0 12\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.6\"/>",
  "table": "<rect x=\"7\" y=\"8\" width=\"18\" height=\"16\" rx=\"1.5\"/><path d=\"M7 13h18M7 18h18M13 8v16M19 8v16\" stroke=\"#fff\" stroke-width=\"1.4\" fill=\"none\"/>",
  "search": "<circle cx=\"14\" cy=\"14\" r=\"6\" fill-opacity=\".35\"/><circle cx=\"14\" cy=\"14\" r=\"6\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2\"/><path d=\"M19 19l5 5\" stroke=\"#fff\" stroke-width=\"2.2\" stroke-linecap=\"round\"/>",
  "seo": "<path d=\"M8 22V10h4v12H8zm6 0V6h4v16h-4zm6 0v-8h4v8h-4z\"/>",
  "terminal": "<rect x=\"6\" y=\"8\" width=\"20\" height=\"16\" rx=\"2\"/><path d=\"M9 13l3 3-3 3M14 19h7\" stroke=\"#fff\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\"/>",
  "json": "<path d=\"M11 8c-2 0-3 1.5-3 4v2c0 1-.4 2-1.5 2v2c1.1 0 1.5 1 1.5 2v2c0 2.5 1 4 3 4\"/><path d=\"M21 8c2 0 3 1.5 3 4v2c0 1 .4 2 1.5 2v2c-1.1 0-1.5 1-1.5 2v2c0 2.5-1 4-3 4\"/>",
  "shield": "<path d=\"M16 5l9 4v7c0 6-4 9-9 11-5-2-9-5-9-11V9l9-4z\"/>",
  "star": "<path d=\"M16 6l2.4 5.4 5.8.6-4.4 3.9 1.3 5.7L16 18.8 10.9 21.6l1.3-5.7L7.8 12l5.8-.6z\"/>",
  "heart": "<path d=\"M16 26s-10-6.2-10-13a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6.8-10 13-10 13z\"/>",
  "bolt": "<path d=\"M18 5L9 18h6l-1 9 10-14h-6l1-8z\"/>",
  "gear": "<path d=\"M14 6h4l1 3 3 1 2-2 3 3-2 2 1 3 3 1v4l-3 1-1 3 2 2-3 3-2-2-3 1-1 3h-4l-1-3-3-1-2 2-3-3 2-2-1-3-3-1v-4l3-1 1-3-2-2 3-3 2 2 3-1 1-3zm2 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z\"/>",
  "folder": "<path d=\"M6 10h8l2 2h10v12H6V10z\"/>",
  "cloud": "<path d=\"M10 22h12a5 5 0 0 0 .3-10 7 7 0 0 0-13.3 2A4.5 4.5 0 0 0 10 22z\"/>",
  "map": "<path d=\"M6 8l7-2 6 2 7-2v18l-7 2-6-2-7 2V8z\"/><path d=\"M13 6v18M19 8v18\" stroke=\"#fff\" stroke-width=\"1.3\" fill=\"none\"/>",
  "user": "<circle cx=\"16\" cy=\"11\" r=\"5\"/><path d=\"M7 26c1.5-5 5-7 9-7s7.5 2 9 7\"/>",
  "game": "<rect x=\"5\" y=\"12\" width=\"22\" height=\"12\" rx=\"4\"/><circle cx=\"11\" cy=\"18\" r=\"2\"/><path d=\"M20 16h4M22 14v4\"/>",
  "book": "<path d=\"M8 6h7a4 4 0 0 1 4 4v16a3 3 0 0 0-3-3H8V6zm16 0h-7a4 4 0 0 0-4 4v16a3 3 0 0 1 3-3h8V6z\"/>",
  "wand": "<path d=\"M14 18L24 8l2 2-10 10-2-2z\"/><path d=\"M8 24l4-1 1-4\"/><path d=\"M18 6l1-2M22 10l2-1M20 4l2 1\"/>",
  "layers": "<path d=\"M16 6l12 6-12 6L4 12l12-6zm0 10l12 6-12 6L4 22l12-6z\"/>",
  "filter": "<path d=\"M7 7h18l-7 9v7l-4 2v-9L7 7z\"/>",
  "spark": "<path d=\"M16 5l1.5 6.5L24 13l-6.5 1.5L16 21l-1.5-6.5L8 13l6.5-1.5z\"/>",
  "grid": "<rect x=\"7\" y=\"7\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"18\" y=\"7\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"7\" y=\"18\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"18\" y=\"18\" width=\"7\" height=\"7\" rx=\"1\"/>",
  "brush": "<path d=\"M18 6l8 8-3 3-8-8 3-3zM14 14l-7 3 2 2-3 5 5-3 2 2 3-7z\"/>"
};

const GLYPH_KEYS = [
  "doc",
  "pages",
  "merge",
  "split",
  "trash",
  "extract",
  "reorder",
  "edit",
  "nup",
  "rotate",
  "crop",
  "watermark",
  "text",
  "image",
  "lock",
  "unlock",
  "zip",
  "meta",
  "info",
  "hash",
  "code",
  "key",
  "chart",
  "pie",
  "qr",
  "link",
  "globe",
  "clock",
  "calc",
  "percent",
  "money",
  "color",
  "gradient",
  "shadow",
  "flex",
  "svg",
  "video",
  "audio",
  "table",
  "search",
  "seo",
  "terminal",
  "json",
  "shield",
  "star",
  "heart",
  "bolt",
  "gear",
  "folder",
  "cloud",
  "map",
  "user",
  "game",
  "book",
  "wand",
  "layers",
  "filter",
  "spark",
  "grid",
  "brush"
] as const;

const KEYWORD_RULES: Array<[RegExp, string]> = [
  [/合并|merge|stitch|拼接/, "merge"],
  [/拆分|split|切割|九宫/, "split"],
  [/删除|trash|清空|redact|涂黑/, "trash"],
  [/旋转|rotate|翻转|mirror/, "rotate"],
  [/裁剪|crop/, "crop"],
  [/压缩|zip|compress|gzip/, "zip"],
  [/水印|watermark/, "watermark"],
  [/加密|lock|密码|password|jwt|token|密钥|key|rsa|aes|des|sm[234]/i, "lock"],
  [/解密|unlock|验签/, "unlock"],
  [/哈希|hash|md5|sha|hmac|crc|摘要/, "hash"],
  [/二维码|qrcode|barcode|条码/, "qr"],
  [/图表|chart|折线|柱状|饼图|radar|scatter/, "chart"],
  [/饼|pie/, "pie"],
  [/颜色|color|调色|色板|hex|rgb/, "color"],
  [/渐变|gradient/, "gradient"],
  [/阴影|shadow/, "shadow"],
  [/圆角|radius|flex|布局/, "flex"],
  [/svg|路径|path|矢量/, "svg"],
  [/图片|image|img|拍照|截图|avatar|favicon|canvas/, "image"],
  [/视频|video|gif/, "video"],
  [/音频|audio|noise|音/, "audio"],
  [/时间|date|clock|时区|日历|cron/, "clock"],
  [/贷款|利率|税|货币|汇率|金额|money|loan|interest|tax|bmi/, "money"],
  [/百分|percent|比例/, "percent"],
  [/计算|calc|数学|方程|单位|换算/, "calc"],
  [/json|yaml|yml|xml|csv/, "json"],
  [/代码|code|格式化|美化|混淆|正则|regex|sql|html|css|js/, "code"],
  [/终端|terminal|shell|linux|命令/, "terminal"],
  [/网络|http|ip|dns|cdn|whois|端口|url|uri/, "globe"],
  [/链接|短链|link/, "link"],
  [/搜索|seo|meta|robots|sitemap/, "seo"],
  [/盾|安全|ssl|证书|shield|sanitize/, "shield"],
  [/用户|user|头像/, "user"],
  [/游戏|娱乐|game/, "game"],
  [/地图|地铁|城市|map/, "map"],
  [/书|对照|手册|book|cheatsheet/, "book"],
  [/云|cloud/, "cloud"],
  [/文件夹|目录|folder/, "folder"],
  [/设置|齿轮|gear|配置/, "gear"],
  [/表格|table|excel/, "table"],
  [/编辑|edit|文本|text|字数/, "text"],
  [/信息|info|元数据|exif|dpi/, "info"],
  [/图层|layer|叠加|grid/, "layers"],
  [/滤镜|filter|灰|反色|invert/, "filter"],
  [/画笔|brush|签名|手写/, "brush"],
  [/魔法|wand|生成/, "wand"],
  [/星|收藏|star/, "star"],
  [/闪电|bolt|加速/, "bolt"],
  [/搜索|search/, "search"],
  [/文档|pdf|doc|page/, "doc"]
];

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function svg(bg: string, body: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="22" height="22" aria-hidden="true"><rect width="32" height="32" rx="7" fill="${bg}"/><g fill="#fff" fill-opacity=".95">${body}</g></svg>`;
}

function pickGlyph(seed: string, title = "") {
  const blob = `${seed} ${title}`.toLowerCase();
  for (const [re, key] of KEYWORD_RULES) {
    if (re.test(blob) && G[key]) return key;
  }
  return GLYPH_KEYS[hashStr(seed) % GLYPH_KEYS.length]!;
}

function pickColor(seed: string) {
  return C[hashStr(seed + ":c") % C.length]!;
}



export function toolIconSvg(id: string, title = ""): string {
  const g = pickGlyph(id, title);
  return svg(pickColor(id), G[g] || G.doc);
}

export function groupIconSvg(group: string): string {
  const g = pickGlyph(`group:${group}`, group);
  return svg(pickColor(`group:${group}`), G[g] || G.folder);
}
