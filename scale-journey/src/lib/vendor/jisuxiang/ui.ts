/** 通用 DOM 辅助（工具壳，不含业务算法） */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, string> = {},
  kids: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "className") n.className = v;
    else if (k === "text") n.textContent = v;
    else n.setAttribute(k, v);
  }
  for (const c of kids) n.append(typeof c === "string" ? document.createTextNode(c) : c);
  return n;
}

export function shell(title: string, _source?: string) {
  const root = el("div", { className: "tool-ui" });
  // 仅保留功能说明位：由调用方追加控件；禁止展示源码路径 log
  if (title) {
    root.append(el("p", { className: "msg", text: title }));
  }
  return root;
}

export function setMsg(node: HTMLElement, text: string, err = false) {
  node.textContent = text;
  node.classList.toggle("is-err", err);
}

export function ta(ph = "") {
  return el("textarea", { rows: "10", placeholder: ph }) as HTMLTextAreaElement;
}

export function btn(label: string) {
  return el("button", { type: "button", text: label });
}
