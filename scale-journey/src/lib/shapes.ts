/**
 * 尺度物体的自绘 SVG 图形（viewBox 0 0 100 100，自有作品，无第三方素材）。
 * 颜色通过 CSS 变量 --tone 控制；描边使用 non-scaling-stroke 以免极大/极小时失真。
 */

const NS = 'vector-effect="non-scaling-stroke"';
const F = 'fill="var(--tone)"';
const S = (w = 1.5) => `fill="none" stroke="var(--tone)" stroke-width="${w}" ${NS}`;

/** 伪随机（确定性），用于点云/星团 */
function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function dots(seed: number, n: number, spread: (r: () => number) => [number, number], rMax = 1.6) {
  const r = rand(seed);
  let out = "";
  for (let i = 0; i < n; i++) {
    const [x, y] = spread(r);
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + r() * rMax).toFixed(2)}" ${F} opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`;
  }
  return out;
}

const disk = (r: () => number, rad = 48): [number, number] => {
  const a = r() * Math.PI * 2;
  const d = Math.sqrt(r()) * rad;
  return [50 + Math.cos(a) * d, 50 + Math.sin(a) * d];
};

const SHAPES: Record<string, string> = {
  sphere: `<circle cx="50" cy="50" r="49" ${F}/><path d="M22 34a32 32 0 0 1 26-18" ${S(2)} stroke="var(--hi)" opacity=".7"/>`,
  planet: `<circle cx="50" cy="50" r="49" ${F}/><g ${S(1.5)} stroke="var(--hi)" opacity=".45"><path d="M6 36h88M3 50h94M6 64h88M14 78h72"/></g>`,
  star: `<circle cx="50" cy="50" r="49.5" fill="var(--tone)" opacity=".25"/><circle cx="50" cy="50" r="44" ${F}/><circle cx="38" cy="38" r="12" fill="var(--hi)" opacity=".35"/>`,
  atom: `<g ${S(1.4)} opacity=".8"><ellipse cx="50" cy="50" rx="48" ry="18"/><ellipse cx="50" cy="50" rx="48" ry="18" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="48" ry="18" transform="rotate(120 50 50)"/></g><circle cx="50" cy="50" r="5" ${F}/><circle cx="98" cy="50" r="2.6" ${F}/>`,
  particle: `<circle cx="50" cy="50" r="49" fill="var(--tone)" opacity=".22"/><circle cx="50" cy="50" r="49" ${S(1.2)}/><circle cx="50" cy="30" r="12" ${F}/><circle cx="33" cy="60" r="12" ${F}/><circle cx="67" cy="60" r="12" ${F}/>`,
  nucleus: dots(7, 46, (r) => disk(r, 40), 0) .replace(/r="[^"]+"/g, 'r="9"'),
  molecule: `<circle cx="50" cy="42" r="30" ${F}/><circle cx="18" cy="72" r="17" fill="var(--hi)" stroke="var(--tone)" stroke-width="1.5" ${NS}/><circle cx="82" cy="72" r="17" fill="var(--hi)" stroke="var(--tone)" stroke-width="1.5" ${NS}/>`,
  helix: `<g ${S(2)}><path d="M0 50 C12 10 25 10 37 50 S62 90 75 50 S88 10 100 50"/><path d="M0 50 C12 90 25 90 37 50 S62 10 75 50 S88 90 100 50" opacity=".55"/></g><g ${S(1)} opacity=".5"><path d="M10 22v56M25 22v56M50 22v56M62 22v56M88 22v56"/></g>`,
  wave: `<path d="M0 50 C8 14 17 14 25 50 S42 86 50 50 S67 14 75 50 S92 86 100 50" ${S(2.2)}/><path d="M0 50h100" ${S(1)} opacity=".25"/>`,
  blob: `<path d="M50 3c18 0 36 8 42 26s2 30-6 42-22 26-38 26S14 88 7 72 2 44 10 28 32 3 50 3z" ${F}/><circle cx="36" cy="40" r="9" fill="var(--hi)" opacity=".35"/><circle cx="62" cy="58" r="11" fill="var(--hi)" opacity=".3"/>`,
  virus: `<g ${S(2)}>${Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `<path d="M${(50 + Math.cos(a) * 36).toFixed(1)} ${(50 + Math.sin(a) * 36).toFixed(1)}L${(50 + Math.cos(a) * 48).toFixed(1)} ${(50 + Math.sin(a) * 48).toFixed(1)}"/>`;
  }).join("")}</g><circle cx="50" cy="50" r="36" ${F}/><circle cx="50" cy="50" r="22" fill="var(--hi)" opacity=".25"/>`,
  cell: `<ellipse cx="50" cy="50" rx="48" ry="40" fill="var(--tone)" opacity=".28"/><ellipse cx="50" cy="50" rx="48" ry="40" ${S(1.6)}/><circle cx="58" cy="46" r="11" ${F}/>`,
  rod: `<rect x="1" y="33" width="98" height="34" rx="17" fill="var(--tone)" opacity=".35"/><rect x="1" y="33" width="98" height="34" rx="17" ${S(1.6)}/><path d="M20 50h60" ${S(1)} opacity=".6"/>`,
  disc: `<circle cx="50" cy="50" r="49" ${F}/><circle cx="50" cy="50" r="24" fill="var(--hi)" opacity=".3"/>`,
  bar: `<rect x="0" y="44" width="100" height="12" rx="2" ${F}/>`,
  bug: `<g ${S(1.6)}><path d="M30 46l-14-14M30 54l-16 10M50 44l-6-20M50 56l-4 22M68 46l12-16M68 54l14 12"/></g><ellipse cx="24" cy="50" rx="12" ry="10" ${F}/><ellipse cx="48" cy="50" rx="14" ry="11" ${F}/><ellipse cx="76" cy="50" rx="22" ry="14" ${F}/>`,
  figure: `<circle cx="50" cy="9" r="8" ${F}/><path d="M38 21h24l6 34h-7l-3 44h-8l-1-34h-2l-1 34h-8l-3-44h-7z" ${F}/>`,
  whale: `<path d="M2 52c10-20 40-26 64-20 12 3 20 2 26-6 2 8 0 14-6 18 6 0 10 2 12 6-8 0-14-2-18-4-6 14-30 22-52 18C14 62 6 60 2 52z" ${F}/><circle cx="18" cy="50" r="1.8" fill="var(--hi)"/>`,
  tower: `<path d="M50 0l3 18 9 60 10 22H60l-10-14-10 14H28l10-22 9-60z" ${F}/>`,
  mountain: `<path d="M0 100l30-52 10 10 22-48 38 90z" ${F}/><path d="M62 10l-9 20 9-4 7 6z" fill="var(--hi)" opacity=".7"/>`,
  ring: `<circle cx="50" cy="50" r="46" ${S(3)}/><circle cx="50" cy="50" r="46" fill="var(--tone)" opacity=".06"/>`,
  span: `<g ${S(2)}><path d="M2 50h96M2 40v20M98 40v20"/></g><circle cx="2" cy="50" r="3.5" ${F}/><circle cx="98" cy="50" r="3.5" ${F}/>`,
  blackhole: `<circle cx="50" cy="50" r="49" fill="var(--tone)" opacity=".2"/><ellipse cx="50" cy="50" rx="49" ry="14" ${S(3)} opacity=".8"/><circle cx="50" cy="50" r="30" fill="var(--void)"/>`,
  orbit: `<g ${S(1.2)} opacity=".7"><circle cx="50" cy="50" r="49"/><circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="17"/><circle cx="50" cy="50" r="10"/></g><circle cx="50" cy="50" r="3" ${F}/><circle cx="99" cy="50" r="1.8" ${F}/><circle cx="50" cy="12" r="1.6" ${F}/>`,
  cloud: dots(11, 120, (r) => {
    const a = r() * Math.PI * 2;
    const d = 30 + r() * 19;
    return [50 + Math.cos(a) * d, 50 + Math.sin(a) * d];
  }, 0.8) + `<circle cx="50" cy="50" r="2.2" ${F}/>`,
  nebula: `<circle cx="40" cy="45" r="34" fill="var(--tone)" opacity=".28"/><circle cx="62" cy="56" r="36" fill="var(--tone)" opacity=".22"/><circle cx="52" cy="38" r="22" fill="var(--hi)" opacity=".25"/>` + dots(5, 14, (r) => disk(r, 40), 0.6),
  cluster: dots(3, 160, (r) => {
    const a = r() * Math.PI * 2;
    const d = Math.pow(r(), 2.2) * 48;
    return [50 + Math.cos(a) * d, 50 + Math.sin(a) * d];
  }, 0.9),
  galaxy: `<g transform="rotate(-18 50 50)"><ellipse cx="50" cy="50" rx="49" ry="17" fill="var(--tone)" opacity=".16"/><ellipse cx="50" cy="50" rx="36" ry="12" fill="var(--tone)" opacity=".24"/><ellipse cx="50" cy="50" rx="20" ry="7" fill="var(--tone)" opacity=".4"/><ellipse cx="50" cy="50" rx="7" ry="4" fill="var(--hi)"/></g>`,
  web: (() => {
    const r = rand(19);
    const pts: [number, number][] = Array.from({ length: 22 }, () => disk(r, 46));
    let lines = "";
    pts.forEach((p, i) => {
      const q = pts[(i * 7 + 3) % pts.length]!;
      const w = pts[(i + 1) % pts.length]!;
      lines += `<path d="M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${w[0].toFixed(1)} ${w[1].toFixed(1)}"/>`;
    });
    const nodes = pts.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="1.8" ${F}/>`).join("");
    return `<g ${S(0.8)} opacity=".45">${lines}</g>${nodes}`;
  })(),
  universe: `<circle cx="50" cy="50" r="49" fill="var(--tone)" opacity=".08"/><circle cx="50" cy="50" r="49" ${S(1.4)}/>` + dots(23, 90, (r) => disk(r, 46), 0.7),
};

/* —— 写实风格示意图（带渐变/光晕），用于没有合适照片的站点。"§" 会被替换为实例唯一 id —— */
const st = (c: string, o = 1) => `style="stop-color:${c};stop-opacity:${o}"`;
const ball = (id: string, hi: string, mid: string, lo: string) =>
  `<radialGradient id="${id}§" cx="35%" cy="32%" r="70%"><stop offset="0" ${st(hi)}/><stop offset=".45" ${st(mid)}/><stop offset="1" ${st(lo)}/></radialGradient>`;
const glow = (id: string, c: string, o = 0.55) =>
  `<radialGradient id="${id}§"><stop offset="0" ${st(c, o)}/><stop offset=".6" ${st(c, o * 0.25)}/><stop offset="1" ${st(c, 0)}/></radialGradient>`;

function nucleusArt() {
  const r = rand(41);
  const pts: [number, number, number][] = [];
  for (let i = 0; i < 38; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 30;
    pts.push([50 + Math.cos(a) * d, 50 + Math.sin(a) * d, r()]);
  }
  pts.sort((a, b) => a[1] - b[1]);
  const balls = pts
    .map(([x, y, k]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9.5" fill="url(#${k < 0.4 ? "np" : "nn"}§)"/>`)
    .join("");
  return `<defs>${glow("ng", "#ff7a5c", 0.5)}${ball("np", "#ffd2c4", "#e0523a", "#6e1608")}${ball("nn", "#f1f3f6", "#9aa3b0", "#3a414c")}</defs><circle cx="50" cy="50" r="50" fill="url(#ng§)"/>${balls}`;
}

function cellArt(egg: boolean) {
  const r = rand(egg ? 77 : 13);
  let gran = "";
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * (egg ? 30 : 38);
    gran += `<circle cx="${(50 + Math.cos(a) * d).toFixed(1)}" cy="${(50 + Math.sin(a) * d * (egg ? 1 : 0.85)).toFixed(1)}" r="${(0.6 + r() * 1.3).toFixed(2)}" fill="#fff" opacity="${(0.15 + r() * 0.35).toFixed(2)}"/>`;
  }
  let corona = "";
  if (egg) {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + r() * 0.1;
      const d = 45 + r() * 3;
      corona += `<ellipse cx="${(50 + Math.cos(a) * d).toFixed(1)}" cy="${(50 + Math.sin(a) * d).toFixed(1)}" rx="5" ry="3.6" transform="rotate(${((a * 180) / Math.PI).toFixed(0)} ${(50 + Math.cos(a) * d).toFixed(1)} ${(50 + Math.sin(a) * d).toFixed(1)})" fill="url(#cc§)"/>`;
    }
  }
  const body = egg
    ? `<circle cx="50" cy="50" r="40" fill="none" stroke="#f4e7c8" stroke-opacity=".55" stroke-width="5"/><circle cx="50" cy="50" r="35" fill="url(#cb§)"/>`
    : `<ellipse cx="50" cy="50" rx="47" ry="40" fill="url(#cb§)"/><ellipse cx="50" cy="50" rx="47" ry="40" fill="none" stroke="#bfeee2" stroke-opacity=".6" stroke-width="1.2" ${NS}/>`;
  return `<defs><radialGradient id="cb§" cx="42%" cy="38%" r="65%"><stop offset="0" ${st(egg ? "#fbf1dc" : "#c8f3e6", 0.95)}/><stop offset=".7" ${st(egg ? "#d9b98a" : "#3fa48f", 0.85)}/><stop offset="1" ${st(egg ? "#8c6a3d" : "#145e50", 0.9)}/></radialGradient>${ball("cn", egg ? "#fff6e2" : "#e8fff8", egg ? "#c79a5c" : "#2f8a77", egg ? "#6b4a22" : "#0d3f35")}${ball("cc", "#fff1d6", "#d8b07a", "#80592a")}</defs>${corona}${body}${gran}<circle cx="${egg ? 56 : 60}" cy="${egg ? 46 : 46}" r="${egg ? 9 : 11}" fill="url(#cn§)"/>`;
}

function webArt() {
  const r = rand(29);
  const pts: [number, number][] = Array.from({ length: 30 }, () => disk(r, 44));
  let lines = "";
  pts.forEach((p, i) => {
    const q = pts[(i * 7 + 3) % pts.length]!;
    const w = pts[(i + 1) % pts.length]!;
    lines += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}Q${((p[0] + q[0]) / 2 + (r() - 0.5) * 14).toFixed(1)} ${((p[1] + q[1]) / 2 + (r() - 0.5) * 14).toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${w[0].toFixed(1)} ${w[1].toFixed(1)}`;
  });
  const nodes = pts.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${(1.5 + r() * 2.5).toFixed(1)}" fill="url(#wn§)"/>`).join("");
  const dust = dots(31, 140, (rr) => disk(rr, 47), 0.5).replace(/fill="var\(--tone\)"/g, 'fill="#cfe3ff"');
  return `<defs><radialGradient id="wb§"><stop offset="0" ${st("#13204a")}/><stop offset=".8" ${st("#060a1a")}/><stop offset="1" ${st("#03050c", 0)}/></radialGradient>${glow("wn", "#ffe9c2", 1)}<filter id="wf§" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.2"/></filter></defs><circle cx="50" cy="50" r="50" fill="url(#wb§)"/><path d="${lines}" fill="none" stroke="#8fb4ff" stroke-opacity=".55" stroke-width="2.6" filter="url(#wf§)"/><path d="${lines}" fill="none" stroke="#e6efff" stroke-opacity=".5" stroke-width=".5"/>${dust}${nodes}`;
}

const ART: Record<string, string> = {
  foam: (() => {
    const r = rand(5);
    let b = "";
    for (let i = 0; i < 26; i++) {
      const [x, y] = disk(r, 40);
      b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(5 + r() * 12).toFixed(1)}" fill="url(#fg§)" opacity="${(0.35 + r() * 0.5).toFixed(2)}"/>`;
    }
    return `<defs>${glow("fb", "#7f8cff", 0.6)}<radialGradient id="fg§" cx="40%" cy="35%"><stop offset="0" ${st("#ffffff", 0.9)}/><stop offset=".5" ${st("#9aa7ff", 0.45)}/><stop offset="1" ${st("#3b2a9a", 0)}/></radialGradient><filter id="ff§"><feGaussianBlur stdDeviation="1.4"/></filter></defs><circle cx="50" cy="50" r="50" fill="url(#fb§)"/><g filter="url(#ff§)">${b}</g>`;
  })(),
  particle: `<defs>${glow("pg", "#ffb38a", 0.6)}${ball("pr", "#ffd0c8", "#e2343a", "#5c0a0f")}${ball("pq", "#d6ffd8", "#2fb35a", "#0b4a1e")}${ball("pb", "#d4e3ff", "#2f6df0", "#0b2466")}</defs><circle cx="50" cy="50" r="50" fill="url(#pg§)"/><g fill="none" stroke="#ffe7a8" stroke-opacity=".75" stroke-width="1.4" ${NS}><path d="M50 32 q-6 6 0 10 t0 10 t-8 6"/><path d="M38 60 q8 -2 10 4 t12 0"/><path d="M62 60 q2 -8 -4 -12 t-4 -14"/></g><circle cx="50" cy="31" r="13" fill="url(#pr§)"/><circle cx="34" cy="61" r="13" fill="url(#pq§)"/><circle cx="66" cy="61" r="13" fill="url(#pb§)"/>`,
  nucleus: nucleusArt(),
  atom: `<defs><radialGradient id="ac§"><stop offset="0" ${st("#ffffff", 0.95)}/><stop offset=".08" ${st("#bcd4ff", 0.9)}/><stop offset=".35" ${st("#5b8cff", 0.55)}/><stop offset=".7" ${st("#2a4fc0", 0.2)}/><stop offset="1" ${st("#1a2f80", 0)}/></radialGradient></defs><circle cx="50" cy="50" r="50" fill="url(#ac§)"/><g fill="none" stroke="#cfe0ff" stroke-opacity=".35" stroke-width="1" ${NS}><ellipse cx="50" cy="50" rx="44" ry="16"/><ellipse cx="50" cy="50" rx="44" ry="16" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="44" ry="16" transform="rotate(120 50 50)"/></g><circle cx="94" cy="50" r="2.4" fill="#e9f1ff"/><circle cx="50" cy="50" r="2.2" fill="#ffd9c4"/>`,
  wave: `<defs><linearGradient id="wv§" x1="0" x2="1"><stop offset="0" ${st("#7a3cff")}/><stop offset=".2" ${st("#2a63f0")}/><stop offset=".4" ${st("#10b0c8")}/><stop offset=".55" ${st("#3bd16a")}/><stop offset=".72" ${st("#f2d21b")}/><stop offset=".86" ${st("#ff8a1e")}/><stop offset="1" ${st("#e8202a")}/></linearGradient><filter id="wg§" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter></defs><path d="M0 50 C8 14 17 14 25 50 S42 86 50 50 S67 14 75 50 S92 86 100 50" fill="none" stroke="url(#wv§)" stroke-width="7" opacity=".6" filter="url(#wg§)"/><path d="M0 50 C8 14 17 14 25 50 S42 86 50 50 S67 14 75 50 S92 86 100 50" fill="none" stroke="url(#wv§)" stroke-width="2.4" ${NS}/><path d="M0 50h100" ${S(1)} opacity=".25"/>`,
  cell: cellArt(false),
  egg: cellArt(true),
  hair: `<defs><linearGradient id="hh§" x1="0" y1="0" x2="0" y2="1"><stop offset="0" ${st("#3a2a1e")}/><stop offset=".3" ${st("#a7835f")}/><stop offset=".45" ${st("#e2c7a2")}/><stop offset=".7" ${st("#6d4f36")}/><stop offset="1" ${st("#22170f")}/></linearGradient></defs><rect x="0" y="38" width="100" height="24" rx="2" fill="url(#hh§)"/><g fill="none" stroke="#2a1d12" stroke-opacity=".45" stroke-width=".8">${Array.from({ length: 14 }, (_, i) => `<path d="M${4 + i * 7} 38 q5 12 0 24"/>`).join("")}</g>`,
  span: `<defs><linearGradient id="sl§" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0"><stop offset="0" ${st("var(--tone)")}/><stop offset=".5" ${st("var(--tone)", 0.35)}/><stop offset="1" ${st("var(--tone)")}/></linearGradient>${glow("sg", "#ffffff", 0.9)}</defs><path d="M3 50h94" stroke="url(#sl§)" stroke-width="2" stroke-dasharray="4 3" ${NS}/><path d="M3 42v16M97 42v16" ${S(1.6)}/><circle cx="3" cy="50" r="7" fill="url(#sg§)"/><circle cx="97" cy="50" r="7" fill="url(#sg§)"/><circle cx="3" cy="50" r="3" ${F}/><circle cx="97" cy="50" r="3" ${F}/>`,
  orbit: `<defs><radialGradient id="ob§"><stop offset="0" ${st("#2b2418")}/><stop offset=".85" ${st("#0b0d14")}/><stop offset="1" ${st("#0b0d14", 0)}/></radialGradient>${glow("os", "#ffd27a", 1)}</defs><circle cx="50" cy="50" r="50" fill="url(#ob§)"/><g fill="none" stroke="#e0c08a" stroke-opacity=".35" stroke-width=".8" ${NS}><circle cx="50" cy="50" r="49"/><circle cx="50" cy="50" r="38.5"/><circle cx="50" cy="50" r="24.5"/><circle cx="50" cy="50" r="13"/><circle cx="50" cy="50" r="4"/><circle cx="50" cy="50" r="2.6"/></g><circle cx="50" cy="50" r="5" fill="url(#os§)"/><circle cx="99" cy="50" r="1.4" fill="#7fb0ff"/><circle cx="23" cy="77" r="1.3" fill="#a7e0ff"/><circle cx="62" cy="38" r="1.6" fill="#e6c27a"/><circle cx="41" cy="61" r="2" fill="#e0a86b"/>`,
  web: webArt(),
};

export function shapeSvg(shape: string, uid = "x"): string {
  const art = ART[shape];
  const body = art ? art.replace(/§/g, uid) : SHAPES[shape] ?? SHAPES.sphere!;
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true" overflow="visible">${body}</svg>`;
}
