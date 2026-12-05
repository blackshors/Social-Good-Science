/** POST /api/echo — 工具站服务端逻辑占位 */
export const onRequestPost: PagesFunction = async (context) => {
  let body: unknown = null;
  try {
    body = await context.request.json();
  } catch {
    body = null;
  }
  return Response.json({
    ok: true,
    received: body,
    method: context.request.method,
  });
};
