/**
 * Published total areas (land + inland water), km², from the CIA World Factbook
 * country profiles. Used for the static facts table and pair cards; the map itself
 * measures its own spherical areas from the 1:110m boundaries.
 * France is metropolitan France (551,500 km²), matching the mainland outline on the map.
 */
export const OFFICIAL_AREA_KM2: Record<string, number> = {
  RU: 17_098_242,
  CA: 9_984_670,
  US: 9_833_517,
  CN: 9_596_960,
  BR: 8_515_770,
  AU: 7_741_220,
  IN: 3_287_263,
  AR: 2_780_400,
  KZ: 2_724_900,
  DZ: 2_381_741,
  CD: 2_344_858,
  GL: 2_166_086,
  SA: 2_149_690,
  MX: 1_964_375,
  ID: 1_904_569,
  SD: 1_861_484,
  MG: 587_041,
  FR: 551_500,
  ES: 505_370,
  JP: 377_915,
  DE: 357_022,
  IT: 301_340,
  GB: 243_610,
};

/** largest countries/territories shown in the facts table, by published area */
export const FACT_ROWS = ["RU", "CA", "US", "CN", "BR", "AU", "IN", "AR", "KZ", "DZ", "CD", "GL", "SA", "MX", "ID", "SD"];

export interface PairCard {
  key: string; // matches a map preset key
  big: string[]; // ISO codes summed on the larger side
  small: string[];
}

/** suggested pairs; each card runs the map preset with the same key */
export const PAIRS: PairCard[] = [
  { key: "p1", big: ["CD"], small: ["GL"] },
  { key: "p3", big: ["US"], small: ["CN"] },
  { key: "p6", big: ["US"], small: ["AU"] },
  { key: "p7", big: ["DZ"], small: ["GL"] },
  { key: "p8", big: ["MG"], small: ["GB"] },
  { key: "p9", big: ["US"], small: ["ID"] },
  { key: "p10", big: ["MX"], small: ["FR", "ES", "DE", "IT", "GB"] },
  { key: "p11", big: ["JP"], small: ["DE"] },
];

export const sumArea = (codes: string[]) => codes.reduce((s, c) => s + (OFFICIAL_AREA_KM2[c] ?? 0), 0);
