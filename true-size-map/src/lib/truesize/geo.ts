/**
 * True-size geometry: TopoJSON decode, spherical area, rigid sphere rotation
 * and Web-Mercator projection. No dependencies; everything runs client-side.
 */

export type Ring = [number, number][]; // [lon, lat] degrees
export type Polygon = Ring[]; // first = outer, rest = holes
export type Vec3 = [number, number, number];

export interface Country {
  id: string;
  name: string; // English (Natural Earth)
  a2: string; // ISO 3166-1 alpha-2 ("" if none)
  continent: string;
  polygons: Polygon[];
  areaKm2: number;
  /** anchor = centroid of the largest part, degrees */
  anchorLon: number;
  anchorLat: number;
  /** rings as unit vectors, pre-rotated so the anchor sits at lon 0 / lat 0 */
  local: Vec3[][][];
}

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
export const EARTH_R_KM = 6371.0088;
export const MAX_LAT = 85;
/** projected world width in SVG units */
export const W = 1000;

/* ---------------- TopoJSON ---------------- */

interface Topo {
  arcs: number[][][];
  transform?: { scale: [number, number]; translate: [number, number] };
  objects: {
    countries: {
      geometries: {
        id?: string;
        type: "Polygon" | "MultiPolygon" | null;
        arcs?: number[][] | number[][][];
        properties: { n: string; a: string; c: string };
      }[];
    };
  };
}

function decodeArcs(topo: Topo): Ring[] {
  const t = topo.transform;
  return topo.arcs.map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map((p) => {
      if (t) {
        x += p[0]!;
        y += p[1]!;
        return [x * t.scale[0] + t.translate[0], y * t.scale[1] + t.translate[1]] as [number, number];
      }
      return [p[0]!, p[1]!] as [number, number];
    });
  });
}

function ringFromArcs(idx: number[], arcs: Ring[]): Ring {
  const out: Ring = [];
  idx.forEach((i, k) => {
    const a = i < 0 ? arcs[~i]!.slice().reverse() : arcs[i]!;
    a.forEach((p, j) => {
      if (k > 0 && j === 0) return; // shared vertex
      out.push(p);
    });
  });
  return out;
}

/* ---------------- sphere helpers ---------------- */

export function toVec(lon: number, lat: number): Vec3 {
  const l = lon * RAD;
  const p = lat * RAD;
  const c = Math.cos(p);
  return [c * Math.cos(l), c * Math.sin(l), Math.sin(p)];
}

export function toLonLat(v: Vec3): [number, number] {
  const [x, y, z] = v;
  return [Math.atan2(y, x) * DEG, Math.asin(Math.max(-1, Math.min(1, z))) * DEG];
}

function rotZ(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
}
/** about y: moves latitude along the lon-0 meridian (positive a lowers lat) */
function rotY(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
}
function rotX(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
}

/** spherical ring area (steradians, unsigned) */
function ringArea(r: Ring): number {
  let sum = 0;
  for (let i = 0; i < r.length; i++) {
    const [l1, p1] = r[i]!;
    const [l2, p2] = r[(i + 1) % r.length]!;
    let dl = (l2 - l1) * RAD;
    if (dl > Math.PI) dl -= 2 * Math.PI;
    if (dl < -Math.PI) dl += 2 * Math.PI;
    sum += dl * (2 + Math.sin(p1 * RAD) + Math.sin(p2 * RAD));
  }
  return Math.abs(sum / 2);
}

function polygonArea(p: Polygon): number {
  let a = ringArea(p[0]!);
  for (let i = 1; i < p.length; i++) a -= ringArea(p[i]!);
  return Math.max(0, a);
}

function centroid(p: Polygon): [number, number] {
  const ring = p[0]!;
  let s: Vec3 = [0, 0, 0];
  // edge-length weighted mean of the outer ring on the sphere
  for (let i = 0; i < ring.length; i++) {
    const a = toVec(ring[i]![0], ring[i]![1]);
    const b = toVec(ring[(i + 1) % ring.length]![0], ring[(i + 1) % ring.length]![1]);
    const len = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    s = [s[0] + (a[0] + b[0]) * len, s[1] + (a[1] + b[1]) * len, s[2] + (a[2] + b[2]) * len];
  }
  const n = Math.hypot(s[0], s[1], s[2]) || 1;
  return toLonLat([s[0] / n, s[1] / n, s[2] / n]);
}

export function decodeCountries(topo: Topo): Country[] {
  const arcs = decodeArcs(topo);
  const list: Country[] = [];
  topo.objects.countries.geometries.forEach((g, i) => {
    if (!g.type || !g.arcs) return;
    const polys: Polygon[] =
      g.type === "Polygon"
        ? [(g.arcs as number[][]).map((r) => ringFromArcs(r, arcs))]
        : (g.arcs as number[][][]).map((p) => p.map((r) => ringFromArcs(r, arcs)));
    let best = polys[0]!;
    let bestA = -1;
    let total = 0;
    for (const p of polys) {
      const a = polygonArea(p);
      total += a;
      if (a > bestA) {
        bestA = a;
        best = p;
      }
    }
    const [aLon, aLat] = centroid(best);
    const local = polys.map((p) =>
      p.map((r) => r.map(([lo, la]) => rotY(rotZ(toVec(lo, la), -aLon * RAD), aLat * RAD))),
    );
    list.push({
      id: String(g.id ?? `x${i}`),
      name: g.properties.n,
      a2: g.properties.a,
      continent: g.properties.c,
      polygons: polys,
      areaKm2: total * EARTH_R_KM * EARTH_R_KM,
      anchorLon: aLon,
      anchorLat: aLat,
      local,
    });
  });
  return list;
}

/* ---------------- projection ---------------- */

export function mercY(lat: number): number {
  const p = Math.max(-MAX_LAT, Math.min(MAX_LAT, lat)) * RAD;
  return (-W / (2 * Math.PI)) * Math.log(Math.tan(Math.PI / 4 + p / 2));
}
export function mercX(lon: number): number {
  return ((lon + 180) / 360) * W;
}
export function invMerc(x: number, y: number): [number, number] {
  const lon = (x / W) * 360 - 180;
  const lat = (2 * Math.atan(Math.exp((-y * 2 * Math.PI) / W)) - Math.PI / 2) * DEG;
  return [lon, lat];
}

const f = (n: number) => (Math.round(n * 10) / 10).toString();

/** static (un-moved) path for the base map */
export function basePath(c: Country): string {
  let d = "";
  for (const p of c.polygons)
    for (const r of p) {
      let prev = 0;
      r.forEach(([lo, la], i) => {
        // unwrap rings that were stitched across the antimeridian
        if (i) {
          while (lo - prev > 180) lo -= 360;
          while (lo - prev < -180) lo += 360;
        }
        prev = lo;
        d += (i ? "L" : "M") + f(mercX(lo)) + " " + f(mercY(la));
      });
      d += "Z";
    }
  return d;
}

/**
 * Path of a country rigidly moved on the sphere so its anchor lands on
 * (lon, lat), optionally spun by `rot` degrees about its own anchor.
 * Longitudes are unwrapped per ring so shapes never tear at ±180°.
 */
export function movedPath(c: Country, lon: number, lat: number, rot = 0): string {
  const a = rot * RAD;
  const b = -lat * RAD;
  const ox = mercX(lon) - W / 2;
  let d = "";
  for (const p of c.local)
    for (const r of p) {
      let prev = 0;
      r.forEach((v, i) => {
        let q = a ? rotX(v, a) : v;
        q = rotY(q, b);
        let [lo, la] = toLonLat(q);
        if (i) {
          while (lo - prev > 180) lo -= 360;
          while (lo - prev < -180) lo += 360;
        }
        prev = lo;
        d += (i ? "L" : "M") + f(mercX(lo) + ox) + " " + f(mercY(la));
      });
      d += "Z";
    }
  return d;
}

/** Mercator linear scale factor at a latitude (area factor = k²) */
export function mercK(lat: number): number {
  return 1 / Math.cos(Math.min(MAX_LAT, Math.abs(lat)) * RAD);
}

export function graticule(): { lat: number; d: string; y: number }[] {
  return [-60, -30, 0, 30, 60].map((lat) => {
    const y = mercY(lat);
    return { lat, y, d: `M${-W} ${f(y)}H${2 * W}` };
  });
}
