/** 浏览器侧：按 section/id 动态加载 tool.ts 并 mount（Vite glob，禁止手写 import 表） */
const tools = import.meta.glob<{ mount?: (el: HTMLElement) => void }>(
  "../../features/**/tool.ts",
);

export async function loadTool(
  section: string,
  id: string,
  el: HTMLElement,
): Promise<void> {
  const key = Object.keys(tools).find((p) =>
    p.replace(/\\/g, "/").endsWith(`/features/${section}/${id}/tool.ts`),
  );
  if (!key) {
    el.innerHTML = "<p class='tool-error'>未找到工具模块</p>";
    return;
  }
  const mod = await tools[key]();
  if (typeof mod.mount !== "function") {
    el.innerHTML = "<p class='tool-error'>工具模块缺少 mount 导出</p>";
    return;
  }
  mod.mount(el);
}
