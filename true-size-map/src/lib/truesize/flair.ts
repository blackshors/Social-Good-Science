/**
 * Country "flair": tiny SVG motif sprites (animals / landmarks) with subtle CSS motion.
 * Markers live in screen space and are positioned from lon/lat through the same
 * Mercator helpers as everything else, so they never distort the projection.
 * All motion is CSS transform/opacity only and is disabled by prefers-reduced-motion.
 */
import type { Country } from "./geo";

type Anim = "bob" | "sway" | "spin" | "hop" | "swim" | "puff";

/** 24×24 sprites. `.f` = filled with ink, `.b` = filled with map background. */
const ICONS: Record<string, { svg: string; anim: Anim }> = {
  maple: {
    anim: "sway",
    svg: `<path class="f" d="M12 2l1.6 3.6 2.4-1-.6 4.2 3.4-2.2-.2 2.4 3 .6-2.6 3 1 1.4-4.6.6.4 2.6-3.8-1.4V22h-1v-6.2l-3.8 1.4.4-2.6-4.6-.6 1-1.4-2.6-3 3-.6-.2-2.4 3.4 2.2L8 4.6l2.4 1z"/>`,
  },
  star: {
    anim: "spin",
    svg: `<path class="f" d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6l-5.4 2.9 1.2-6-4.5-4.2 6.1-.7z"/>`,
  },
  bear: {
    anim: "bob",
    svg: `<circle class="f" cx="6.5" cy="6.5" r="2.6"/><circle class="f" cx="17.5" cy="6.5" r="2.6"/><circle class="f" cx="12" cy="13" r="7.2"/><ellipse class="b" cx="12" cy="16" rx="3.2" ry="2.4"/><circle class="b" cx="9.4" cy="11.4" r="1"/><circle class="b" cx="14.6" cy="11.4" r="1"/><circle class="f" cx="12" cy="15.3" r="1.1"/>`,
  },
  panda: {
    anim: "bob",
    svg: `<circle class="f" cx="6.3" cy="6.3" r="2.7"/><circle class="f" cx="17.7" cy="6.3" r="2.7"/><circle class="b" cx="12" cy="13" r="7.2"/><ellipse class="f" cx="9.1" cy="12" rx="1.7" ry="2.3" transform="rotate(30 9.1 12)"/><ellipse class="f" cx="14.9" cy="12" rx="1.7" ry="2.3" transform="rotate(-30 14.9 12)"/><ellipse class="f" cx="12" cy="16.2" rx="1.3" ry=".9"/>`,
  },
  snow: {
    anim: "spin",
    svg: `<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.6 4.6 12 6l2.4-1.4M9.6 19.4 12 18l2.4 1.4M4.6 10.5l2.4-.9-.4-2.6M19.4 13.5l-2.4.9.4 2.6M4.6 13.5l2.4.9-.4 2.6M19.4 10.5l-2.4-.9.4-2.6"/>`,
  },
  penguin: {
    anim: "sway",
    svg: `<ellipse class="f" cx="12" cy="13" rx="5.6" ry="8.2"/><ellipse class="b" cx="12" cy="14.6" rx="3.4" ry="5.6"/><circle class="b" cx="10.3" cy="8.4" r=".9"/><circle class="b" cx="13.7" cy="8.4" r=".9"/><path class="f" d="M11 10h2l-1 1.6z"/><path d="M9 21.2h2.2M12.8 21.2H15"/>`,
  },
  kangaroo: {
    anim: "hop",
    svg: `<path class="f" d="M16.2 3.2c.6-.3 1.3.1 1.3.8l-.2 1.5c1.3.4 2.2 1.5 2.1 2.7-.1.9-1 1.4-1.9 1.2l-1 .1-1.1 2.9c-.3.9-.1 1.8.5 2.5l1.7 2c.4.5.1 1.2-.5 1.2H14l-.9-2.5c-.5.2-1 .3-1.6.3-1 0-2-.3-2.7-.9C7 19.1 4.6 20.6 1.8 20.8c2.6-1.2 4.5-2.9 5.6-5.1-.6-.9-.9-2-.9-3.2 0-3 2.4-5.3 5.3-5.3.9 0 1.7.2 2.4.6z"/><path d="M15 18.2h5"/>`,
  },
  kiwi: {
    anim: "bob",
    svg: `<ellipse class="f" cx="10" cy="13" rx="6.4" ry="4.8"/><path d="M15.6 11.6 22 15.4M9 17.6v3.2M12 17.6v3.2M7.8 20.8H10M10.8 20.8H13"/><circle class="b" cx="14" cy="11.4" r=".8"/>`,
  },
  toucan: {
    anim: "sway",
    svg: `<ellipse class="f" cx="9" cy="14" rx="5" ry="6.4"/><path class="f" d="M12 9.2c3.2-1.6 7.2-1.6 10.2.2-3 1.8-6.6 2.4-10.2 2z"/><circle class="b" cx="10.6" cy="10.4" r="1.4"/><circle class="f" cx="10.8" cy="10.4" r=".6"/><path d="M7 20l-1.2 2.6M10 20.2l.4 2.4"/>`,
  },
  elephant: {
    anim: "bob",
    svg: `<path class="f" d="M3.5 19.5v-6.8a7.3 7.3 0 0 1 14.6 0v2.1c0 1.6.8 2.6 2.4 2.9v1.6c-2.6 0-4-1.6-4-3.8v3.9h-3v-3h-4v3h-3"/><path class="b" d="M8 8.6c-1.8.6-2.6 2.2-2.4 3.8.2 1.8 1.7 3 3.4 3 .1-2.4-.2-4.8-1-6.8z"/><circle class="b" cx="13.4" cy="10.6" r=".9"/>`,
  },
  pyramid: {
    anim: "bob",
    svg: `<path d="M2 20.5h20"/><path class="f" d="M4 20.5 11 8l7 12.5z"/><path class="b" d="M11 8l2.2 12.5H18z" opacity=".45"/><circle class="f" cx="19" cy="5" r="2.2"/>`,
  },
  dune: {
    anim: "puff",
    svg: `<circle class="f" cx="16" cy="7" r="3"/><path d="M2 17.5c3-3 6-3 9 0s6 3 9 0M5 21c2-1.6 4-1.6 6 0s4 1.6 6 0"/>`,
  },
  acacia: {
    anim: "sway",
    svg: `<path class="f" d="M3.5 9c2.6-2.6 14.4-2.6 17 0-3 2-14 2-17 0z"/><path d="M12 10.4V21M12 14.5l-3.2-3.4M12 13.4l3.2-2.6M6.5 21h11"/>`,
  },
  lotus: {
    anim: "sway",
    svg: `<path class="f" d="M12 5c2.2 2.8 2.2 7.6 0 11-2.2-3.4-2.2-8.2 0-11z"/><path class="f" d="M12 16c-3.4 0-6.4-2.2-7.4-5.6 3.2 0 5.8 1.8 7.4 5.6zM12 16c3.4 0 6.4-2.2 7.4-5.6-3.2 0-5.8 1.8-7.4 5.6z"/><path d="M5.5 19h13"/>`,
  },
  fuji: {
    anim: "bob",
    svg: `<path class="f" d="M2 20.5 9 9.6c1-1.5 2.2-2 3-2s2 .5 3 2l7 10.9z"/><path class="b" d="M8.6 10.2 10 11.6l2-1.3 2 1.3 1.4-1.4C14.4 8.7 13.2 7.6 12 7.6s-2.4 1.1-3.4 2.6z"/><circle class="f" cx="19" cy="4.6" r="2"/>`,
  },
  cactus: {
    anim: "sway",
    svg: `<path class="f" d="M10 21V5.6a2 2 0 0 1 4 0V21z"/><path d="M10 13.4H7.6A1.6 1.6 0 0 1 6 11.8V8.4M14 11h2.4A1.6 1.6 0 0 0 18 9.4V6.6M5.5 21h13"/>`,
  },
  crown: {
    anim: "bob",
    svg: `<path class="f" d="M3 18 4.6 7.6l4.6 4.2L12 5.4l2.8 6.4 4.6-4.2L21 18z"/><path d="M3 21h18"/>`,
  },
  volcano: {
    anim: "puff",
    svg: `<path class="f" d="M2.5 20.5 8.6 11h6.8l6.1 9.5z"/><path class="flair-smoke" d="M12 9c-1.2-1-.4-2.2.6-3s.8-2-.4-3"/>`,
  },
  castle: {
    anim: "bob",
    svg: `<path class="f" d="M4.5 21V8.5h2.3v2h2.1v-2h2.2v2h1.8v-2h2.2v2h2.1v-2h2.3V21z"/><path class="b" d="M10.4 21v-3.6a1.6 1.6 0 0 1 3.2 0V21z"/>`,
  },
  pine: {
    anim: "sway",
    svg: `<path class="f" d="M12 2.5 17 9.5h-2.8l3.8 6H13v5.5h-2v-5.5H6l3.8-6H7z"/>`,
  },
  leaf: {
    anim: "sway",
    svg: `<path class="f" d="M20 3.5C11 3 4.5 8 4.5 15c0 1.6.4 3 1 4.2C7 12 12 8.5 16 7 11.6 9.6 8.2 13.6 6.8 20.4 15 21 20.6 14 20 3.5z"/>`,
  },
  wave: {
    anim: "swim",
    svg: `<path d="M2 13.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><circle class="f" cx="17" cy="6.5" r="2.4"/>`,
  },
  whale: {
    anim: "swim",
    svg: `<path class="f" d="M2 12.6c0 4.2 4 6.6 9.4 6.6 6.4 0 9.4-3.4 9.4-7.6l1.6-2.2-3.2.4c-.6 1.2-1.6 1.8-2.8 1.8H7.6C4.6 11.6 2 11.6 2 12.6z"/><circle class="b" cx="6.4" cy="14" r=".8"/><path class="flair-smoke" d="M8.6 9V6.6M8.6 6.6c0-1.4 1-2.2 2-2.2M8.6 6.6c0-1.4-1-2.2-2-2.2"/>`,
  },
};

const BY_A2: Record<string, string> = {
  CA: "maple", US: "star", RU: "bear", CN: "panda", MN: "bear", GL: "snow", IS: "snow", NO: "snow",
  AQ: "penguin", AR: "penguin", CL: "penguin", AU: "kangaroo", NZ: "kiwi", BR: "toucan", CO: "toucan",
  PE: "toucan", CD: "elephant", KE: "elephant", TZ: "elephant", BW: "elephant", ZA: "elephant",
  EG: "pyramid", DZ: "dune", LY: "dune", SA: "dune", MR: "dune", ML: "dune", NE: "dune", TD: "dune",
  SD: "dune", IN: "lotus", JP: "fuji", MX: "cactus", GB: "crown", ID: "volcano", PH: "volcano",
  MG: "leaf", KZ: "dune", IR: "dune",
};
const BY_CONTINENT: Record<string, string> = {
  Africa: "acacia",
  Asia: "fuji",
  Europe: "castle",
  "North America": "pine",
  "South America": "leaf",
  Oceania: "wave",
  Antarctica: "penguin",
};

/** Ambient wildlife scattered on the base map: [icon, lon, lat]. */
const AMBIENT: [string, number, number][] = [
  ["snow", -41, 74],
  ["maple", -106, 57],
  ["bear", 98, 64],
  ["panda", 103, 31],
  ["kangaroo", 134, -25],
  ["kiwi", 172, -42],
  ["toucan", -58, -7],
  ["elephant", 23, -3],
  ["pyramid", 30, 27],
  ["dune", 4, 23],
  ["lotus", 79, 21],
  ["fuji", 138.7, 36.5],
  ["cactus", -104, 25],
  ["penguin", 20, -74],
  ["whale", -142, 12],
  ["whale", -38, 36],
  ["whale", 78, -28],
];

const SVGNS = "http://www.w3.org/2000/svg";
const mk = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string>) => {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

export const flairOf = (c: Country) => BY_A2[c.a2] ?? BY_CONTINENT[c.continent] ?? "wave";

/** Injects the sprite <symbol>s once into the map's <defs>. */
export function installSprites(svg: SVGSVGElement) {
  let defs = svg.querySelector("defs");
  if (!defs) defs = svg.insertBefore(mk("defs", {}), svg.firstChild);
  const frag = [`<g xmlns="${SVGNS}">`];
  for (const [k, v] of Object.entries(ICONS)) {
    frag.push(`<symbol id="fl-${k}" viewBox="0 0 24 24" class="flair-ico">${v.svg}</symbol>`);
  }
  frag.push("</g>");
  const doc = new DOMParser().parseFromString(frag.join(""), "image/svg+xml");
  for (const s of [...doc.documentElement.children]) defs.appendChild(document.importNode(s, true));
}

/** A badge for a moved overlay: colored chip + animated motif, sits above the label. */
export function overlayBadge(c: Country, delay: number) {
  const key = flairOf(c);
  const g = mk("g", { class: "ovl-flair", transform: "translate(0 -24)" });
  g.appendChild(mk("circle", { class: "ovl-flair__ring", r: "13" }));
  g.appendChild(mk("circle", { class: "ovl-flair__chip", r: "12" }));
  const a = mk("g", { class: `flair-anim flair-anim--${ICONS[key]!.anim}`, style: `animation-delay:${delay}s` });
  a.appendChild(mk("use", { href: `#fl-${key}`, x: "-8", y: "-8", width: "16", height: "16" }));
  g.appendChild(a);
  return g;
}

/** Ambient markers layer (screen space). Returns a placer to call on every view change. */
export function ambientLayer(
  layer: SVGGElement,
  project: (lon: number, lat: number) => [number, number],
  worldW: () => number,
) {
  const items = AMBIENT.map(([key, lon, lat], i) => {
    const outer = mk("g", { class: "amb" });
    const a = mk("g", {
      class: `flair-anim flair-anim--${ICONS[key]!.anim}`,
      style: `animation-delay:${(-i * 0.73).toFixed(2)}s`,
    });
    a.appendChild(mk("use", { href: `#fl-${key}`, x: "-9", y: "-9", width: "18", height: "18" }));
    outer.appendChild(a);
    layer.appendChild(outer);
    return { outer, lon, lat };
  });
  return (vw: number, vh: number, k: number) => {
    // fade in once the world is large enough to give each motif some room
    layer.style.opacity = String(Math.max(0, Math.min(1, (k - 0.35) / 0.4)));
    const ww = worldW();
    for (const it of items) {
      let [x, y] = project(it.lon, it.lat);
      // pick the wrapped copy closest to the viewport centre
      x -= Math.round((x - vw / 2) / ww) * ww;
      const vis = x > -20 && x < vw + 20 && y > -20 && y < vh + 20;
      it.outer.style.display = vis ? "" : "none";
      if (vis) it.outer.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    }
  };
}
