/** 长度与倍数的本地化格式化，页面服务端渲染与客户端脚本共用。 */
const SUP: Record<string, string> = {
  "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
};
export const toSup = (s: string) => s.split("").map((c) => SUP[c] ?? c).join("");

export function makeFormat(lang: string) {
  const num = (x: number, digits = 3) =>
    new Intl.NumberFormat(lang, { maximumSignificantDigits: digits }).format(x);
  const compact = (x: number) =>
    new Intl.NumberFormat(lang, { notation: "compact", maximumSignificantDigits: 3 }).format(x);

  /** HTML：1.7 × 10<sup>0</sup> m */
  function sci(m: number) {
    const e = Math.floor(Math.log10(m));
    const c = m / Math.pow(10, e);
    const cs = c.toFixed(c < 9.95 ? 1 : 0).replace(/\.0$/, "");
    return `${cs === "1" ? "" : `${cs} × `}10<sup>${e}</sup> m`;
  }
  function fmtRatio(x: number) {
    if (x >= 1e9) return `10${toSup(String(Math.floor(Math.log10(x))))}`;
    return x >= 1e4 ? compact(x) : num(x, 2);
  }
  function formatLen(m: number): string {
    const LY = 9.461e15;
    const lyUnit = lang === "zh" ? "光年" : "ly";
    if (m >= LY * 0.1) {
      const ly = m / LY;
      return `${ly >= 1e4 ? compact(ly) : num(ly)} ${lyUnit}`;
    }
    if (m >= 1e3) return `${m >= 1e7 ? compact(m / 1e3) : num(m / 1e3)} km`;
    const units: [number, string][] = [
      [1, "m"], [1e-2, "cm"], [1e-3, "mm"], [1e-6, "µm"],
      [1e-9, "nm"], [1e-12, "pm"], [1e-15, "fm"],
    ];
    for (const [f, u] of units) if (m >= f) return `${num(m / f)} ${u}`;
    const e = Math.floor(Math.log10(m));
    return `${num(m / Math.pow(10, e), 3)} × 10${toSup(String(e))} m`;
  }
  return { sci, fmtRatio, formatLen };
}
