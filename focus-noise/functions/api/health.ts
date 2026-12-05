/**
 * Cloudflare Pages Function 示例：GET /api/health
 * 部署随 Pages 发布；本地可用 `wrangler pages dev dist` 验证。
 */
export const onRequestGet: PagesFunction = async () => {
  return Response.json({
    ok: true,
    service: "__CF_PROJECT__",
    runtime: "pages-functions",
    ts: new Date().toISOString(),
  });
};
