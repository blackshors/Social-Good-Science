import {
  W,
  basePath,
  decodeCountries,
  graticule,
  invMerc,
  mercK,
  mercX,
  mercY,
  movedPath,
  type Country,
} from "./geo";
import { ambientLayer, installSprites, overlayBadge } from "./flair";

type Dict = Record<string, string>;

interface Overlay {
  uid: number;
  c: Country;
  lon: number;
  lat: number;
  rot: number;
  color: string;
  path: SVGPathElement;
  label: SVGGElement;
}

const SVGNS = "http://www.w3.org/2000/svg";
const PALETTE = ["#38c8f0", "#4ade80", "#f5b83d", "#f472a6", "#5b8cff", "#2dd4bf", "#fb7660", "#e5e7eb"];
const MAX_OVERLAYS = 8;
const ZH_FALLBACK: Dict = { "N. Cyprus": "北塞浦路斯", Somaliland: "索马里兰" };
const LOCKED = new Set(["AQ"]); // pole-wrapping shapes are not movable

interface Preset {
  key: string;
  items: { a2: string; to?: [number, number] | string }[];
}
const PRESETS: Preset[] = [
  { key: "p1", items: [{ a2: "CD" }, { a2: "GL", to: "CD" }] },
  { key: "p2", items: [{ a2: "RU", to: [20, 2] }] },
  { key: "p3", items: [{ a2: "US" }, { a2: "CN", to: "US" }] },
  { key: "p4", items: [{ a2: "IN", to: "RU" }] },
  { key: "p5", items: [{ a2: "BR" }, { a2: "CA", to: [-58, -8] }] },
  { key: "p6", items: [{ a2: "US" }, { a2: "AU", to: "US" }] },
  { key: "p7", items: [{ a2: "DZ" }, { a2: "GL", to: [-32, 22] }] },
  { key: "p8", items: [{ a2: "MG" }, { a2: "GB", to: [60, -19] }] },
  { key: "p9", items: [{ a2: "US" }, { a2: "ID", to: "US" }] },
  { key: "p10", items: [{ a2: "MX", to: [9, 46] }] },
  { key: "p11", items: [{ a2: "DE" }, { a2: "JP", to: "DE" }] },
];

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string> = {}) {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}

function fmt(s: string, vars: Record<string, string | number>) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

export async function mountTrueSize(root: HTMLElement) {
  const T: Dict = JSON.parse(root.dataset.i18n || "{}");
  const locale = root.dataset.locale || "en";
  const lang = locale === "zh" ? "zh-CN" : locale;
  const tr = (k: string) => T[k] ?? k;

  const svg = root.querySelector<SVGSVGElement>("[data-map]")!;
  const vp = svg.querySelector<SVGGElement>("[data-vp]")!;
  const gGrat = svg.querySelector<SVGGElement>("[data-grat]")!;
  const gBase = svg.querySelector<SVGGElement>("[data-base]")!;
  const gOvl = svg.querySelector<SVGGElement>("[data-ovl]")!;
  const gLabels = svg.querySelector<SVGGElement>("[data-labels]")!;
  const gGratLabels = svg.querySelector<SVGGElement>("[data-grat-labels]")!;
  const gAmb = svg.querySelector<SVGGElement>("[data-amb]")!;
  installSprites(svg);
  const tip = root.querySelector<HTMLElement>("[data-tip]")!;
  const listEl = root.querySelector<HTMLElement>("[data-list]")!;
  const emptyEl = root.querySelector<HTMLElement>("[data-empty]")!;
  const cmpEl = root.querySelector<HTMLElement>("[data-compare]")!;
  const search = root.querySelector<HTMLInputElement>("[data-search]")!;
  const results = root.querySelector<HTMLElement>("[data-results]")!;
  const status = root.querySelector<HTMLElement>("[data-status]")!;
  const loading = root.querySelector<HTMLElement>("[data-loading]")!;
  const countEl = root.querySelector<HTMLElement>("[data-count]")!;

  /* ---------- data ---------- */
  let countries: Country[] = [];
  try {
    const res = await fetch("/data/world-110m.json");
    countries = decodeCountries(await res.json());
  } catch {
    loading.textContent = tr("loadError");
    return;
  }
  loading.hidden = true;
  root.classList.add("is-ready");

  const dnLocal = safeDN(lang);
  const dnZh = safeDN("zh-CN");
  const dnEn = safeDN("en");
  function safeDN(l: string) {
    try {
      return new Intl.DisplayNames([l], { type: "region" });
    } catch {
      return null;
    }
  }
  const nameOf = (c: Country, dn = dnLocal, isZh = locale === "zh") => {
    if (c.a2 && dn) {
      try {
        const n = dn.of(c.a2);
        if (n && n !== c.a2) return n;
      } catch {
        /* ignore */
      }
    }
    return isZh ? ZH_FALLBACK[c.name] || c.name : c.name;
  };
  const byId = new Map(countries.map((c) => [c.id, c]));
  const byA2 = new Map(countries.filter((c) => c.a2).map((c) => [c.a2, c]));
  const index = countries
    .filter((c) => !LOCKED.has(c.a2))
    .map((c) => ({
      c,
      label: nameOf(c),
      hay: [nameOf(c), nameOf(c, dnZh, true), nameOf(c, dnEn, false), c.name, c.a2]
        .join(" ")
        .toLowerCase(),
    }))
    .sort((a, b) => b.c.areaKm2 - a.c.areaKm2);

  const nf0 = new Intl.NumberFormat(lang, { maximumFractionDigits: 0 });
  const nfC = new Intl.NumberFormat(lang, { notation: "compact", maximumFractionDigits: 2 });
  const nf2 = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
  const area = (a: number) => (a >= 1e5 ? nfC.format(a) : nf0.format(a)) + " km²";
  const latStr = (lat: number) =>
    `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? tr("north") : tr("south")}`;

  /* ---------- base map ---------- */
  for (const g of graticule()) {
    gGrat.appendChild(
      el("path", { d: g.d, class: g.lat === 0 ? "grat grat--eq" : "grat", "vector-effect": "non-scaling-stroke" }),
    );
  }
  const baseInner = el("g", { id: "tsm-base" });
  for (const c of countries) {
    const p = el("path", {
      d: basePath(c),
      class: LOCKED.has(c.a2) ? "land land--locked" : "land",
      "data-id": c.id,
      "vector-effect": "non-scaling-stroke",
    });
    baseInner.appendChild(p);
  }
  gBase.appendChild(baseInner);
  for (const dx of [-W, W]) {
    gBase.appendChild(el("use", { href: "#tsm-base", transform: `translate(${dx} 0)`, class: "land-copy" }));
  }

  /* ---------- viewport ---------- */
  let vw = 800;
  let vh = 500;
  const view = { k: 1, tx: 0, ty: 0 };
  let fitted = false;
  const placeAmbient = ambientLayer(
    gAmb,
    (lon, lat) => [mercX(lon) * view.k + view.tx, mercY(lat) * view.k + view.ty],
    () => W * view.k,
  );

  function applyView() {
    vp.setAttribute("transform", `translate(${view.tx} ${view.ty}) scale(${view.k})`);
    placeLabels();
    placeGratLabels();
    placeAmbient(vw, vh, view.k);
  }
  function clampView() {
    const minK = Math.min(vw / W, vh / 700) * 0.9;
    view.k = Math.max(minK, Math.min(40, view.k));
    // keep some of the (wrapped) world visible horizontally
    view.tx = Math.max(-2 * W * view.k + vw * 0.5, Math.min(W * view.k + vw * 0.5, view.tx));
    const top = mercY(85) * view.k;
    const bot = mercY(-85) * view.k;
    view.ty = Math.max(vh - bot - vh * 0.4, Math.min(-top + vh * 0.4, view.ty));
  }
  function fitWorld() {
    const y0 = mercY(78);
    const y1 = mercY(-58);
    view.k = Math.min(vw / W, vh / (y1 - y0));
    view.tx = (vw - W * view.k) / 2;
    view.ty = (vh - (y1 + y0) * view.k) / 2;
    applyView();
  }
  function zoomAt(f: number, sx = vw / 2, sy = vh / 2) {
    const k0 = view.k;
    view.k = k0 * f;
    clampView();
    const r = view.k / k0;
    view.tx = sx - (sx - view.tx) * r;
    view.ty = sy - (sy - view.ty) * r;
    clampView();
    applyView();
  }
  const ro = new ResizeObserver(() => {
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return;
    vw = r.width;
    vh = r.height;
    svg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
    if (!fitted) {
      fitted = true;
      fitWorld();
    } else applyView();
  });
  ro.observe(svg);

  function toMap(ev: { clientX: number; clientY: number }) {
    const r = svg.getBoundingClientRect();
    return [(ev.clientX - r.left - view.tx) / view.k, (ev.clientY - r.top - view.ty) / view.k] as [number, number];
  }

  function placeGratLabels() {
    gGratLabels.replaceChildren();
    for (const g of graticule()) {
      const y = g.y * view.k + view.ty;
      if (y < 10 || y > vh - 8) continue;
      const t = el("text", { x: String(vw - (y < 230 ? 70 : 12)), y: String(y - 5), class: "grat-label", "text-anchor": "end" });
      t.textContent =
        g.lat === 0
          ? `${tr("equator")} · ×1`
          : `${Math.abs(g.lat)}°${g.lat > 0 ? tr("north") : tr("south")} · ×${nf2.format(mercK(g.lat) ** 2)}`;
      gGratLabels.appendChild(t);
    }
  }

  /* ---------- overlays ---------- */
  const overlays: Overlay[] = [];
  let uidSeq = 1;
  let selected: number | null = null;

  function nextColor() {
    const used = new Set(overlays.map((o) => o.color));
    return PALETTE.find((c) => !used.has(c)) || PALETTE[overlays.length % PALETTE.length]!;
  }

  function addOverlay(c: Country, lon = c.anchorLon, lat = c.anchorLat, rot = 0, opts: { quiet?: boolean } = {}) {
    if (LOCKED.has(c.a2)) {
      announce(tr("locked"));
      return null;
    }
    if (overlays.length >= MAX_OVERLAYS) {
      announce(fmt(tr("maxReached"), { n: MAX_OVERLAYS }));
      return null;
    }
    const color = nextColor();
    const path = el("path", {
      class: "ovl",
      "fill-rule": "evenodd",
      "vector-effect": "non-scaling-stroke",
      style: `--c:${color}`,
      tabindex: "-1",
    });
    const label = el("g", { class: "ovl-label", style: `--c:${color}` });
    const lt = el("text", { "text-anchor": "middle" });
    lt.textContent = nameOf(c);
    label.appendChild(overlayBadge(c, -(uidSeq % 6) * 0.41));
    label.appendChild(lt);
    const o: Overlay = { uid: uidSeq++, c, lon, lat: clampLat(lat), rot, color, path, label };
    path.dataset.uid = String(o.uid);
    gOvl.appendChild(path);
    gLabels.appendChild(label);
    overlays.push(o);
    selected = o.uid;
    redraw(o);
    renderList();
    if (!opts.quiet) announce(fmt(tr("added"), { name: nameOf(c) }));
    saveHash();
    return o;
  }

  function removeOverlay(uid: number) {
    const i = overlays.findIndex((o) => o.uid === uid);
    if (i < 0) return;
    const [o] = overlays.splice(i, 1);
    o!.path.remove();
    o!.label.remove();
    if (selected === uid) selected = overlays.at(-1)?.uid ?? null;
    renderList();
    saveHash();
  }

  function clearAll() {
    for (const o of overlays.splice(0)) {
      o.path.remove();
      o.label.remove();
    }
    selected = null;
    renderList();
    saveHash();
  }

  const clampLat = (lat: number) => Math.max(-78, Math.min(80, lat));

  function redraw(o: Overlay) {
    o.path.setAttribute("d", movedPath(o.c, o.lon, o.lat, o.rot));
    o.path.classList.toggle("is-sel", o.uid === selected);
    o.label.classList.toggle("is-sel", o.uid === selected);
    placeLabel(o);
  }
  function placeLabel(o: Overlay) {
    const x = mercX(o.lon) * view.k + view.tx;
    const y = mercY(o.lat) * view.k + view.ty;
    o.label.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  }
  function placeLabels() {
    overlays.forEach(placeLabel);
  }

  /* ---------- list panel ---------- */
  function statsOf(o: Overlay) {
    const now = mercK(o.lat) ** 2;
    const home = mercK(o.c.anchorLat) ** 2;
    return { now, vsHome: now / home };
  }

  function renderList() {
    countEl.textContent = `${overlays.length}/${MAX_OVERLAYS}`;
    emptyEl.hidden = overlays.length > 0;
    listEl.replaceChildren();
    for (const o of overlays) {
      const s = statsOf(o);
      const li = document.createElement("li");
      li.className = "item" + (o.uid === selected ? " is-sel" : "");
      li.style.setProperty("--c", o.color);
      li.dataset.uid = String(o.uid);
      li.innerHTML = `
        <button type="button" class="item__main" data-act="select">
          <span class="item__dot" aria-hidden="true"></span>
          <span class="item__name"></span>
          <span class="item__area"></span>
        </button>
        <div class="item__meta">
          <span><em>${tr("latitude")}</em><b data-f="lat"></b></span>
          <span><em>${tr("mapInflation")}</em><b data-f="now"></b></span>
          <span><em>${tr("vsHome")}</em><b data-f="home"></b></span>
        </div>
        <div class="item__ctl">
          <label class="item__rot"><span>${tr("rotate")}</span>
            <input type="range" min="-180" max="180" step="1" data-act="rot" aria-label="${tr("rotate")}" />
          </label>
          <button type="button" class="icon-btn" data-act="home" title="${tr("home")}" aria-label="${tr("home")}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
          </button>
          <button type="button" class="icon-btn" data-act="remove" title="${tr("remove")}" aria-label="${tr("remove")}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>`;
      li.querySelector(".item__name")!.textContent = nameOf(o.c);
      li.querySelector(".item__area")!.textContent = area(o.c.areaKm2);
      li.querySelector<HTMLInputElement>("[data-act=rot]")!.value = String(Math.round(o.rot));
      fillMeta(li, o, s);
      listEl.appendChild(li);
    }
    renderCompare();
  }
  function fillMeta(li: HTMLElement, o: Overlay, s = statsOf(o)) {
    li.querySelector("[data-f=lat]")!.textContent = latStr(o.lat);
    li.querySelector("[data-f=now]")!.textContent = `×${nf2.format(s.now)}`;
    const h = li.querySelector<HTMLElement>("[data-f=home]")!;
    h.textContent = `×${nf2.format(s.vsHome)}`;
    h.dataset.trend = s.vsHome > 1.05 ? "up" : s.vsHome < 0.95 ? "down" : "flat";
  }
  function updateMeta(o: Overlay) {
    const li = listEl.querySelector<HTMLElement>(`[data-uid="${o.uid}"]`);
    if (li) fillMeta(li, o);
  }
  function renderCompare() {
    cmpEl.replaceChildren();
    if (overlays.length < 2) {
      cmpEl.hidden = true;
      return;
    }
    cmpEl.hidden = false;
    const sorted = [...overlays].sort((a, b) => b.c.areaKm2 - a.c.areaKm2);
    const big = sorted[0]!;
    const h = document.createElement("p");
    h.className = "cmp__title";
    h.textContent = tr("compareTitle");
    cmpEl.appendChild(h);
    for (const o of sorted.slice(1)) {
      const r = big.c.areaKm2 / o.c.areaKm2;
      const p = document.createElement("p");
      p.className = "cmp__row";
      p.innerHTML = `<i style="--c:${big.color}"></i><span></span>`;
      p.querySelector("span")!.textContent = fmt(tr("compareRow"), {
        a: nameOf(big.c),
        b: nameOf(o.c),
        x: nf2.format(r),
      });
      cmpEl.appendChild(p);
    }
  }

  function select(uid: number | null) {
    selected = uid;
    overlays.forEach((o) => {
      o.path.classList.toggle("is-sel", o.uid === uid);
      o.label.classList.toggle("is-sel", o.uid === uid);
    });
    listEl.querySelectorAll<HTMLElement>(".item").forEach((li) =>
      li.classList.toggle("is-sel", Number(li.dataset.uid) === uid),
    );
    const o = overlays.find((x) => x.uid === uid);
    if (o) gOvl.appendChild(o.path); // bring to front
  }

  listEl.addEventListener("click", (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
    const li = (e.target as HTMLElement).closest<HTMLElement>(".item");
    if (!t || !li) return;
    const uid = Number(li.dataset.uid);
    const o = overlays.find((x) => x.uid === uid);
    if (!o) return;
    const act = t.dataset.act;
    if (act === "select") {
      select(uid);
      focusOn(o);
    } else if (act === "remove") removeOverlay(uid);
    else if (act === "home") {
      o.lon = o.c.anchorLon;
      o.lat = o.c.anchorLat;
      o.rot = 0;
      redraw(o);
      renderList();
      saveHash();
    }
  });
  listEl.addEventListener("input", (e) => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.act !== "rot") return;
    const uid = Number(t.closest<HTMLElement>(".item")!.dataset.uid);
    const o = overlays.find((x) => x.uid === uid);
    if (!o) return;
    o.rot = Number(t.value);
    redraw(o);
    saveHash();
  });

  function focusOn(o: Overlay) {
    const x = mercX(o.lon);
    const y = mercY(o.lat);
    view.tx = vw / 2 - x * view.k;
    view.ty = vh / 2 - y * view.k;
    clampView();
    applyView();
  }

  /* ---------- pointer: pan / drag / click ---------- */
  type Mode =
    | { kind: "pan"; sx: number; sy: number; tx: number; ty: number; moved: boolean; target: Element | null }
    | { kind: "drag"; o: Overlay; offX: number; offY: number; moved: boolean };
  let mode: Mode | null = null;
  const pts = new Map<number, { x: number; y: number }>();
  let pinch: { d: number; k: number; cx: number; cy: number } | null = null;

  svg.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    svg.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    hideTip();
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const r = svg.getBoundingClientRect();
      pinch = {
        d: Math.hypot(a!.x - b!.x, a!.y - b!.y),
        k: view.k,
        cx: (a!.x + b!.x) / 2 - r.left,
        cy: (a!.y + b!.y) / 2 - r.top,
      };
      mode = null;
      return;
    }
    const target = e.target as Element;
    const uid = target.closest?.(".ovl")?.getAttribute("data-uid");
    const o = uid ? overlays.find((x) => x.uid === Number(uid)) : undefined;
    if (o) {
      const [mx, my] = toMap(e);
      mode = { kind: "drag", o, offX: mx - mercX(o.lon), offY: my - mercY(o.lat), moved: false };
      select(o.uid);
      svg.classList.add("is-dragging");
    } else {
      mode = { kind: "pan", sx: e.clientX, sy: e.clientY, tx: view.tx, ty: view.ty, moved: false, target };
    }
  });

  svg.addEventListener("pointermove", (e) => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      zoomAt((pinch.k * (d / pinch.d)) / view.k, pinch.cx, pinch.cy);
      return;
    }
    if (!mode) {
      hover(e);
      return;
    }
    if (mode.kind === "pan") {
      const dx = e.clientX - mode.sx;
      const dy = e.clientY - mode.sy;
      if (!mode.moved && Math.hypot(dx, dy) < 4) return;
      mode.moved = true;
      svg.classList.add("is-panning");
      view.tx = mode.tx + dx;
      view.ty = mode.ty + dy;
      clampView();
      applyView();
    } else {
      const [mx, my] = toMap(e);
      const [lon, lat] = invMerc(mx - mode.offX, my - mode.offY);
      mode.o.lon = lon;
      mode.o.lat = clampLat(lat);
      mode.moved = true;
      redraw(mode.o);
      updateMeta(mode.o);
    }
  });

  function endPointer(e: PointerEvent) {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (!mode) return;
    if (mode.kind === "pan" && !mode.moved) {
      const id = mode.target?.getAttribute?.("data-id");
      const c = id ? byId.get(id) : undefined;
      if (c) addOverlay(c);
    }
    if (mode.kind === "drag") {
      if (mode.o.lon > 180 || mode.o.lon < -180) {
        mode.o.lon = ((((mode.o.lon + 180) % 360) + 360) % 360) - 180;
        redraw(mode.o);
      }
      saveHash();
    }
    mode = null;
    svg.classList.remove("is-dragging", "is-panning");
  }
  svg.addEventListener("pointerup", endPointer);
  svg.addEventListener("pointercancel", endPointer);
  svg.addEventListener("pointerleave", () => hideTip());

  svg.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    },
    { passive: false },
  );

  /* ---------- hover tooltip ---------- */
  let hoverEl: Element | null = null;
  function hover(e: PointerEvent) {
    const t = e.target as Element;
    const ovlUid = t.closest?.(".ovl")?.getAttribute("data-uid");
    let c: Country | undefined;
    let lat = 0;
    let moved = false;
    if (ovlUid) {
      const o = overlays.find((x) => x.uid === Number(ovlUid));
      if (o) {
        c = o.c;
        lat = o.lat;
        moved = true;
      }
    } else {
      const id = t.getAttribute?.("data-id");
      c = id ? byId.get(id) : undefined;
      if (c) lat = c.anchorLat;
    }
    if (hoverEl && hoverEl !== t) hoverEl.classList.remove("is-hover");
    if (!c) {
      hideTip();
      return;
    }
    if (!moved) {
      t.classList.add("is-hover");
      hoverEl = t;
    }
    const r = root.querySelector<HTMLElement>(".map-shell")!.getBoundingClientRect();
    tip.hidden = false;
    tip.innerHTML = `<b></b><span></span><small></small>`;
    tip.querySelector("b")!.textContent = nameOf(c);
    tip.querySelector("span")!.textContent = `${tr("trueArea")} ${area(c.areaKm2)}`;
    tip.querySelector("small")!.textContent = LOCKED.has(c.a2)
      ? tr("locked")
      : moved
        ? tr("tipDrag")
        : fmt(tr("tipInflated"), { x: nf2.format(mercK(lat) ** 2) });
    const x = Math.min(e.clientX - r.left + 14, r.width - tip.offsetWidth - 8);
    const y = Math.min(e.clientY - r.top + 16, r.height - tip.offsetHeight - 8);
    tip.style.transform = `translate(${x}px, ${y}px)`;
  }
  function hideTip() {
    tip.hidden = true;
    hoverEl?.classList.remove("is-hover");
    hoverEl = null;
  }

  /* ---------- keyboard nudging ---------- */
  root.addEventListener("keydown", (e) => {
    const tgt = e.target as HTMLElement;
    if (tgt.matches("input, textarea")) return;
    const o = overlays.find((x) => x.uid === selected);
    const step = e.shiftKey ? 5 : 1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    if (o && moves[e.key]) {
      e.preventDefault();
      o.lon += moves[e.key]![0];
      o.lat = clampLat(o.lat + moves[e.key]![1]);
      redraw(o);
      updateMeta(o);
      saveHash();
    } else if (o && (e.key === "Delete" || e.key === "Backspace")) {
      removeOverlay(o.uid);
    } else if (e.key === "+" || e.key === "=") zoomAt(1.25);
    else if (e.key === "-") zoomAt(0.8);
  });

  /* ---------- search ---------- */
  let activeIdx = -1;
  let current: typeof index = [];
  function renderResults() {
    const q = search.value.trim().toLowerCase();
    if (!q) {
      results.hidden = true;
      search.setAttribute("aria-expanded", "false");
      return;
    }
    current = index.filter((x) => x.hay.includes(q)).slice(0, 8);
    results.replaceChildren();
    if (!current.length) {
      const li = document.createElement("li");
      li.className = "res res--empty";
      li.textContent = tr("noMatch");
      results.appendChild(li);
    }
    current.forEach((x, i) => {
      const li = document.createElement("li");
      li.className = "res";
      li.id = `tsm-res-${i}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", i === activeIdx ? "true" : "false");
      li.dataset.i = String(i);
      li.innerHTML = `<span></span><small></small>`;
      li.querySelector("span")!.textContent = x.label;
      li.querySelector("small")!.textContent = area(x.c.areaKm2);
      results.appendChild(li);
    });
    results.hidden = false;
    search.setAttribute("aria-expanded", "true");
    search.setAttribute("aria-activedescendant", activeIdx >= 0 ? `tsm-res-${activeIdx}` : "");
  }
  function pick(i: number) {
    const x = current[i];
    if (!x) return;
    const o = addOverlay(x.c);
    search.value = "";
    activeIdx = -1;
    renderResults();
    if (o) focusOn(o);
  }
  search.addEventListener("input", () => {
    activeIdx = 0;
    renderResults();
  });
  search.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIdx = Math.min(current.length - 1, activeIdx + 1);
      renderResults();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIdx = Math.max(0, activeIdx - 1);
      renderResults();
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(Math.max(0, activeIdx));
    } else if (e.key === "Escape") {
      search.value = "";
      renderResults();
    }
  });
  results.addEventListener("mousedown", (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>(".res[data-i]");
    if (!li) return;
    e.preventDefault();
    pick(Number(li.dataset.i));
  });
  search.addEventListener("blur", () => setTimeout(() => (results.hidden = true), 120));

  /* ---------- presets & tools ---------- */
  function runPreset(key: string) {
    const p = PRESETS.find((x) => x.key === key);
    if (!p) return;
    clearAll();
    for (const it of p.items) {
      const c = byA2.get(it.a2);
      if (!c) continue;
      let lon = c.anchorLon;
      let lat = c.anchorLat;
      if (Array.isArray(it.to)) [lon, lat] = it.to;
      else if (typeof it.to === "string") {
        const t = byA2.get(it.to);
        if (t) [lon, lat] = [t.anchorLon, t.anchorLat];
      }
      addOverlay(c, lon, lat, 0, { quiet: true });
    }
    fitOverlays();
    announce(tr(`${key}Done`));
  }
  function fitOverlays() {
    if (!overlays.length) return fitWorld();
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const o of overlays) {
      const b = o.path.getBBox();
      x0 = Math.min(x0, b.x);
      y0 = Math.min(y0, b.y);
      x1 = Math.max(x1, b.x + b.width);
      y1 = Math.max(y1, b.y + b.height);
    }
    const pad = 1.5;
    const w = (x1 - x0) * pad || 100;
    const h = (y1 - y0) * pad || 100;
    view.k = Math.min(vw / w, vh / h);
    clampView();
    view.tx = vw / 2 - ((x0 + x1) / 2) * view.k;
    view.ty = vh / 2 - ((y0 + y1) / 2) * view.k;
    clampView();
    applyView();
  }

  root.querySelectorAll<HTMLElement>("[data-preset]").forEach((b) =>
    b.addEventListener("click", () => runPreset(b.dataset.preset!)),
  );
  root.querySelector("[data-zoom-in]")?.addEventListener("click", () => zoomAt(1.4));
  root.querySelector("[data-zoom-out]")?.addEventListener("click", () => zoomAt(1 / 1.4));
  root.querySelector("[data-fit]")?.addEventListener("click", () => fitOverlays());
  root.querySelector("[data-world]")?.addEventListener("click", () => fitWorld());
  root.querySelector("[data-clear]")?.addEventListener("click", () => clearAll());

  /* external triggers (pair cards / facts table on the page) */
  const mapShell = root.querySelector<HTMLElement>(".map-shell")!;
  function bringMapIntoView() {
    const r = mapShell.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) {
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      mapShell.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    }
  }
  document.addEventListener("click", (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>("[data-tsm-preset], [data-tsm-add]");
    if (!t || root.contains(t)) return;
    if (t.dataset.tsmPreset) {
      runPreset(t.dataset.tsmPreset);
    } else if (t.dataset.tsmAdd) {
      const c = byA2.get(t.dataset.tsmAdd);
      if (!c) return;
      const o = addOverlay(c);
      if (o) fitOverlays();
    }
    bringMapIntoView();
  });

  /* ---------- share: link + card ---------- */
  let hashTimer = 0;
  function saveHash() {
    clearTimeout(hashTimer);
    hashTimer = window.setTimeout(() => {
      const s = overlays
        .map((o) => [o.c.id, o.lon.toFixed(2), o.lat.toFixed(2), Math.round(o.rot)].join(","))
        .join(";");
      const url = location.pathname + location.search + (s ? `#c=${s}` : "");
      history.replaceState(null, "", url);
    }, 250);
  }
  function loadHash() {
    const m = /[#&]c=([^&]+)/.exec(location.hash);
    if (!m) return false;
    let any = false;
    for (const part of decodeURIComponent(m[1]!).split(";")) {
      const [id, lo, la, r] = part.split(",");
      const c = id ? byId.get(id) : undefined;
      if (!c) continue;
      const lon = Number(lo);
      const lat = Number(la);
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
      addOverlay(c, lon, lat, Number(r) || 0, { quiet: true });
      any = true;
    }
    return any;
  }

  root.querySelector("[data-copy-link]")?.addEventListener("click", async () => {
    saveHash();
    await new Promise((r) => setTimeout(r, 300));
    try {
      await navigator.clipboard.writeText(location.href);
      announce(tr("linkCopied"));
    } catch {
      announce(location.href);
    }
  });
  root.querySelector("[data-card]")?.addEventListener("click", () => {
    if (!overlays.length) {
      announce(tr("cardEmpty"));
      return;
    }
    downloadCard();
  });

  function downloadCard() {
    const CW = 1200;
    const CH = 630;
    const cv = document.createElement("canvas");
    cv.width = CW * 2;
    cv.height = CH * 2;
    const ctx = cv.getContext("2d")!;
    ctx.scale(2, 2);
    const dark = document.documentElement.getAttribute("data-theme") !== "light";
    const C = dark
      ? { bg: "#07090c", land: "#161b22", edge: "#222a33", ink: "#f3f6f9", muted: "#7d8896", grid: "#121820", acc: "#38c8f0" }
      : { bg: "#f3f6f9", land: "#d9dfe6", edge: "#ffffff", ink: "#0b0f14", muted: "#5c6673", grid: "#e2e7ed", acc: "#0a7fb8" };
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, CW, CH);
    // map frame = right part of the card
    const mx = 360;
    const mw = CW - mx;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const o of overlays) {
      const b = o.path.getBBox();
      x0 = Math.min(x0, b.x);
      y0 = Math.min(y0, b.y);
      x1 = Math.max(x1, b.x + b.width);
      y1 = Math.max(y1, b.y + b.height);
    }
    const bw = Math.max(40, x1 - x0) * 1.35;
    const bh = Math.max(40, y1 - y0) * 1.35;
    const k = Math.min(mw / bw, CH / bh);
    const tx = mx + mw / 2 - ((x0 + x1) / 2) * k;
    const ty = CH / 2 - ((y0 + y1) / 2) * k;
    ctx.save();
    ctx.beginPath();
    ctx.rect(mx, 0, mw, CH);
    ctx.clip();
    ctx.setTransform(2 * k, 0, 0, 2 * k, 2 * tx, 2 * ty);
    ctx.lineWidth = 1 / k;
    ctx.strokeStyle = C.grid;
    for (const g of graticule()) ctx.stroke(new Path2D(g.d));
    for (const dx of [-W, 0, W]) {
      ctx.save();
      ctx.translate(dx, 0);
      for (const p of baseInner.querySelectorAll("path")) {
        const p2 = new Path2D(p.getAttribute("d")!);
        ctx.fillStyle = C.land;
        ctx.fill(p2);
        ctx.strokeStyle = C.edge;
        ctx.lineWidth = 0.6 / k;
        ctx.stroke(p2);
      }
      ctx.restore();
    }
    for (const o of overlays) {
      const p2 = new Path2D(o.path.getAttribute("d")!);
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = o.color;
      ctx.fill(p2, "evenodd");
      ctx.globalAlpha = 1;
      ctx.strokeStyle = o.color;
      ctx.lineWidth = 1.6 / k;
      ctx.stroke(p2);
    }
    ctx.restore();
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    // fade between text column and map
    const grd = ctx.createLinearGradient(mx - 40, 0, mx + 80, 0);
    grd.addColorStop(0, C.bg);
    grd.addColorStop(1, C.bg + "00");
    ctx.fillStyle = grd;
    ctx.fillRect(mx - 40, 0, 120, CH);
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, mx - 40, CH);

    const font = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
    ctx.fillStyle = C.acc;
    ctx.font = `600 13px ${font}`;
    ctx.fillText(tr("cardEyebrow").toUpperCase(), 48, 64);
    ctx.fillStyle = C.ink;
    ctx.font = `700 34px ${font}`;
    wrapText(ctx, tr("cardTitle"), 48, 110, mx - 100, 40);
    let y = 230;
    for (const o of [...overlays].sort((a, b) => b.c.areaKm2 - a.c.areaKm2).slice(0, 6)) {
      ctx.fillStyle = o.color;
      ctx.fillRect(48, y - 12, 12, 12);
      ctx.fillStyle = C.ink;
      ctx.font = `600 18px ${font}`;
      ctx.fillText(clip(ctx, nameOf(o.c), mx - 190), 70, y);
      ctx.fillStyle = C.muted;
      ctx.font = `500 15px ${font}`;
      ctx.textAlign = "right";
      ctx.fillText(area(o.c.areaKm2), mx - 60, y);
      ctx.textAlign = "left";
      y += 40;
    }
    if (overlays.length >= 2) {
      const s = [...overlays].sort((a, b) => b.c.areaKm2 - a.c.areaKm2);
      ctx.fillStyle = C.acc;
      ctx.font = `600 16px ${font}`;
      wrapText(
        ctx,
        fmt(tr("compareRow"), { a: nameOf(s[0]!.c), b: nameOf(s[1]!.c), x: nf2.format(s[0]!.c.areaKm2 / s[1]!.c.areaKm2) }),
        48,
        Math.max(y + 10, 470),
        mx - 100,
        22,
      );
    }
    ctx.fillStyle = C.muted;
    ctx.font = `500 13px ${font}`;
    ctx.fillText(`${root.dataset.brand || ""} · ${location.host}`, 48, CH - 44);

    cv.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = "true-size-map.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      announce(tr("cardSaved"));
    }, "image/png");
  }
  function clip(ctx: CanvasRenderingContext2D, s: string, max: number) {
    if (ctx.measureText(s).width <= max) return s;
    while (s.length > 1 && ctx.measureText(s + "…").width > max) s = s.slice(0, -1);
    return s + "…";
  }
  function wrapText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, max: number, lh: number) {
    const tokens = /\s/.test(s) ? s.split(/(\s+)/) : [...s];
    let line = "";
    for (const tk of tokens) {
      const test = line + tk;
      if (ctx.measureText(test).width > max && line.trim()) {
        ctx.fillText(line.trim(), x, y);
        y += lh;
        line = tk.trimStart();
      } else line = test;
    }
    if (line.trim()) ctx.fillText(line.trim(), x, y);
  }

  /* ---------- status ---------- */
  let stTimer = 0;
  function announce(msg: string) {
    status.textContent = msg;
    status.classList.add("is-on");
    clearTimeout(stTimer);
    stTimer = window.setTimeout(() => status.classList.remove("is-on"), 2600);
  }

  renderList();
  if (!loadHash()) {
    // default demo: Greenland next to Congo
    const gl = byA2.get("GL");
    if (gl) addOverlay(gl, gl.anchorLon, gl.anchorLat, 0, { quiet: true });
  }
  selected = overlays.at(-1)?.uid ?? null;
  overlays.forEach(redraw);
}
