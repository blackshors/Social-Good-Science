# true-size-map

真实大小地图：拖动国家到不同纬度，按球面刚体旋转 + Web Mercator 重新投影，比较真实面积。

- 纯静态 Astro 站，全部计算在浏览器端完成（`src/lib/truesize/geo.ts`、`app.ts`）。
- 边界数据：`public/data/world-110m.json`（world-atlas 2.0.2 / Natural Earth 1:110m，公有领域；ISC 许可见 `LICENSE-world-atlas.txt`），已附加 ISO alpha-2 与洲属性。
- 分享：URL `#c=id,lon,lat,rot;...` 与 1200×630 PNG 分享卡（canvas 本地生成）。
- 语言：zh（默认）/ en；壳层：Languages 下拉、三态主题、三态 Cookie 横幅、合规页。

```bash
pnpm install
pnpm build
```