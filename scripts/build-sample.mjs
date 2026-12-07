// Builds sample-archive.json: an undead legion, elven rangers, a desert tank and a painted bust.
// Run with: npm run sample:update. Same input, same output: ids are derived from names, not random.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = path.join(import.meta.dirname, "..");
const catalog = JSON.parse(fs.readFileSync(path.join(root, "src/data/paint-catalog.json"), "utf8")).brands;

// Same input, same ids: the file can be rebuilt without churning every reference.
const id = (label) => {
  const h = crypto.createHash("sha256").update(`colour-archive-sample:${label}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${"89ab"[parseInt(h[16], 16) % 4]}${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

function paint(brand, name, range) {
  const found = (catalog[brand] ?? []).find(([n, r]) => n === name && (!range || r === range));
  if (!found) throw new Error(`Not in the catalog: ${brand} ${name} ${range ?? ""}`);
  return { brand, name, range: found[1], swatch: found[2] };
}

const P = {
  wraithbone: paint("Citadel", "Wraithbone", "Base"),
  zandri: paint("Citadel", "Zandri Dust", "Base"),
  rhinox: paint("Citadel", "Rhinox Hide", "Base"),
  skrag: paint("Citadel", "Skrag Brown", "Layer"),
  abaddon: paint("Citadel", "Abaddon Black", "Base"),
  caliban: paint("Citadel", "Caliban Green", "Base"),
  moot: paint("Citadel", "Moot Green", "Layer"),
  whiteScar: paint("Citadel", "White Scar", "Layer"),
  castellan: paint("Citadel", "Castellan Green", "Base"),
  deathGuard: paint("Citadel", "Death Guard Green", "Base"),
  skull: paint("Citadel", "Screaming Skull", "Layer"),
  mournfang: paint("Citadel", "Mournfang Brown", "Base"),
  averland: paint("Citadel", "Averland Sunset", "Base"),
  trollSlayer: paint("Citadel", "Troll Slayer Orange", "Layer"),
  kislev: paint("Citadel", "Kislev Flesh", "Layer"),
  cadian: paint("Citadel", "Cadian Fleshtone", "Layer"),
  pinkHorror: paint("Citadel", "Pink Horror", "Layer"),
  balthasar: paint("Citadel", "Balthasar Gold", "Base"),
  drab: paint("Citadel", "Steel Legion Drab", "Base"),
  agrax: paint("Citadel", "Agrax Earthshade", "Shade"),
  camoshade: paint("Citadel", "Athonian Camoshade", "Shade"),
  druchii: paint("Citadel", "Druchii Violet", "Shade"),
  sepia: paint("Citadel", "Seraphim Sepia", "Shade"),
  mechGrey: paint("Citadel", "Mechanicus Standard Grey", "Base"),
  tesseract: paint("Citadel", "Tesseract Glow", "Technical"),
  furBrown: paint("The Army Painter", "Fur Brown", "Warpaints Fanatic"),
  strongTone: paint("The Army Painter", "Strong Tone", "Warpaints Fanatic Wash"),
  iraqiSand: paint("Vallejo", "Iraqi Sand", "Model Color"),
  desertYellow: paint("Vallejo", "Desert Yellow", "Model Color"),
  darkSand: paint("Vallejo", "Dark Sand", "Model Color"),
  ivory: paint("Pro Acryl", "Bright Ivory"),
  darkRust: paint("AK Interactive", "Dark Rust", "AFV"),
};

const day = (date, hour = 10) => new Date(`${date}T${String(hour).padStart(2, "0")}:00:00.000Z`).toISOString();
const uses = (...entries) => entries.map(([p, drops]) => ({ name: p.name, brand: p.brand, drops: String(drops), swatch: p.swatch }));

// ---------- Mixes ----------
const mixSpecs = [
  ["bone", "Barrow bone", "#cdbf98", "Main bone colour for the skeletons. Two thin coats over a Wraithbone spray.", [[P.wraithbone, 3], [P.zandri, 1]], "2026-10-12", true],
  ["boneShadow", "Bone shadow", "#8a7b55", "Between the ribs and under the skull, before the bone goes on top.", [[P.zandri, 2], [P.rhinox, 1]], "2026-10-12"],
  ["graveRust", "Grave rust", "#7a3e1c", "Stippled onto the armour plates with an old brush, then dry-brushed lighter.", [[P.skrag, 2], [P.rhinox, 1], [P.trollSlayer, 1]], "2026-10-14"],
  ["bronze", "Tarnished bronze", "#8b6a44", "Shield bosses and the king's crown. Wash with Agrax when dry.", [[P.balthasar, 2], [P.drab, 1]], "2026-10-15"],
  ["glow", "Barrow glow", "#6fd08a", "Eye sockets and sword runes. Glaze outwards onto the skull so the light spills.", [[P.moot, 2], [P.whiteScar, 1]], "2026-10-18", true],
  ["tombShadow", "Tomb shadow", "#14241a", "The deepest folds of the robes. Never pure black.", [[P.abaddon, 2], [P.caliban, 1]], "2026-10-18"],
  ["ivory", "Old ivory highlight", "#e8e2c4", "Final edge on bone: skull tops, knuckles, teeth.", [[P.ivory, 2], [P.wraithbone, 1]], "2026-10-20"],
  ["cloak", "Ranger cloak", "#2f4a26", "Cloaks and hoods. Wash with Athonian Camoshade, then highlight.", [[P.castellan, 2], [P.deathGuard, 1]], "2026-10-27"],
  ["cloakHighlight", "Cloak highlight", "#6c7a4f", "Top edges of the folds only, thinned well.", [[P.deathGuard, 2], [P.skull, 1]], "2026-10-27"],
  ["leather", "Saddle leather", "#5a3220", "Belts, quivers, boots and bracers.", [[P.mournfang, 2], [P.furBrown, 1]], "2026-10-28"],
  ["leaf", "Autumn leaf", "#e08a2a", "Fallen leaves on every base in the army, and the rangers' fletchings.", [[P.averland, 2], [P.trollSlayer, 1]], "2026-10-29"],
  ["elfSkin", "Elven skin", "#d9a77e", "Pale and warm. One wash of Seraphim Sepia, then reapply on the cheekbones.", [[P.kislev, 2], [P.cadian, 1]], "2026-10-30"],
  ["hull", "Desert hull", "#c69a5a", "Airbrushed over a dark brown base, leaving the panel edges darker.", [[P.iraqiSand, 2], [P.desertYellow, 1]], "2026-11-05", true],
  ["chips", "Chipping brown", "#3c2620", "Sponged onto hatches and edges where crews climb.", [[P.rhinox, 2], [P.abaddon, 1]], "2026-11-06"],
  ["rustStreak", "Rust streak", "#9a4a1e", "Thin vertical lines under bolts, softened with a damp brush.", [[P.darkRust, 1], [P.trollSlayer, 1]], "2026-11-07"],
  ["soot", "Exhaust soot", "#2b2d2e", "Exhaust stacks and the gun barrel's muzzle, dabbed on.", [[P.abaddon, 1], [P.mechGrey, 1]], "2026-11-07"],
  ["skinMid", "Warm skin midtone", "#c98a68", "The bust's main skin tone. Many thin layers, wet blended.", [[P.kislev, 2], [P.cadian, 1]], "2026-11-18"],
  ["blush", "Skin blush", "#a65a5a", "Cheeks, nose, ears and knuckles, as very thin glazes.", [[P.cadian, 2], [P.pinkHorror, 1]], "2026-11-19"],
];
const mixId = Object.fromEntries(mixSpecs.map(([key]) => [key, id(`mix:${key}`)]));
const mixes = mixSpecs.map(([key, name, color, notes, paints, date, favorite]) => ({
  id: mixId[key], name, color, notes, image: "", paints: uses(...paints), createdAt: day(date), favorite: Boolean(favorite),
}));

// ---------- Collections ----------
const collection = (key, name, keys, date) => ({ id: id(`collection:${key}`), name, mixIds: keys.map((k) => mixId[k]), createdAt: day(date) });
const collections = [
  collection("legion", "Barrow-king's legion", ["bone", "boneShadow", "graveRust", "bronze", "glow", "tombShadow", "ivory"], "2026-10-12"),
  collection("forest", "Forest palette", ["cloak", "cloakHighlight", "leather", "leaf", "elfSkin"], "2026-10-27"),
  collection("weathering", "Weathering", ["graveRust", "chips", "rustStreak", "soot"], "2026-11-06"),
  collection("skin", "Skin tones", ["elfSkin", "skinMid", "blush"], "2026-11-18"),
];

// ---------- Recipes ----------
const step = (role, what, note = "") => (typeof what === "string" && mixId[what]
  ? { role, mixId: mixId[what], paint: "", note }
  : { role, mixId: null, paint: what.name, note });
const recipeId = (key) => id(`recipe:${key}`);
const recipes = [
  {
    id: recipeId("skeleton"), name: "Skeleton warrior", createdAt: day("2026-10-20"),
    notes: "From white primer to glowing eyes. About forty minutes a model once you're in a rhythm.",
    steps: [
      step("Primer", P.wraithbone, "Spray, one light coat"),
      step("Shadow", "boneShadow", "Ribs, eye sockets, under the skull"),
      step("Base", "bone", "Two thin coats, leave the shadow in the recesses"),
      step("Wash", P.agrax, "All over, let it pool"),
      step("Metal", "graveRust", "Armour plates, stippled"),
      step("Highlight", "ivory", "Skull, knuckles, sword edge"),
      step("Glow", "glow", "Eye sockets, glazed outwards"),
    ],
  },
  {
    id: recipeId("ranger"), name: "Ranger cloak and leather", createdAt: day("2026-10-30"),
    notes: "Earthy and muted, so the orange leaves on the bases do the talking.",
    steps: [
      step("Base", "cloak", "Cloak and hood"),
      step("Shade", P.camoshade, "Into the folds"),
      step("Highlight", "cloakHighlight", "Fold tops only"),
      step("Leather", "leather", "Belts, quiver, boots"),
      step("Shade", P.strongTone, "Leather only"),
      step("Skin", "elfSkin", "Face and hands"),
    ],
  },
  {
    id: recipeId("tank"), name: "Desert tank weathering", createdAt: day("2026-11-08"),
    notes: "Work from clean to dirty. Seal with matt varnish before the dust so it can be wiped back.",
    steps: [
      step("Primer", P.rhinox, "Airbrush, the dark base shows through as shadow"),
      step("Base", "hull", "Panel centres, light from above"),
      step("Chipping", "chips", "Sponge on edges and hatches"),
      step("Wash", P.sepia, "Panel lines only"),
      step("Rust", "rustStreak", "Under bolts and on the tracks"),
      step("Soot", "soot", "Exhausts and gun barrel"),
      step("Dust", P.darkSand, "Dry-brush the tracks and lower hull"),
    ],
  },
  {
    id: recipeId("skin"), name: "Warm skin for a bust", createdAt: day("2026-11-20"),
    notes: "Thin everything until it runs. Patience beats paint here.",
    steps: [
      step("Base", "skinMid", "Two to three thin coats"),
      step("Shade", P.druchii, "Thinned 1:1, eye sockets and under the jaw"),
      step("Blush", "blush", "Cheeks, nose and ears"),
      step("Highlight", P.kislev, "Brow, nose bridge, cheekbones"),
      step("Final highlight", P.ivory, "Tiny dots on the highest points"),
    ],
  },
];

// ---------- Progress photos ----------
// Small drawn PNGs (a model on its base, or a tank) at each stage, so the sample stays light.
function crc32(buffer) {
  let crc = ~0;
  for (const byte of buffer) {
    crc ^= byte;
    for (let k = 0; k < 8; k += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}
function png(width, height, pixel) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 3 + 1)] = 0;
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = pixel(x, y);
      const at = y * (width * 3 + 1) + 1 + x * 3;
      raw[at] = r; raw[at + 1] = g; raw[at + 2] = b;
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4);
  header[8] = 8; header[9] = 2; header[10] = 0; header[11] = 0; header[12] = 0;
  const file = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
  return `data:image/png;base64,${file.toString("base64")}`;
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const inEllipse = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

/** A figure on a round base: background, base, legs/robe, body, head, a weapon and optional glowing eyes. */
function figure({ bg, base, robe, body, head, weapon, eyes }) {
  return png(160, 160, (x, y) => {
    if (eyes && (inEllipse(x, y, 73, 44, 3, 3) || inEllipse(x, y, 87, 44, 3, 3))) return rgb(eyes);
    if (inEllipse(x, y, 80, 46, 15, 16)) return rgb(head);
    if (weapon && x >= 112 && x <= 116 && y >= 30 && y <= 112) return rgb(weapon);
    if (x >= 60 && x <= 100 && y >= 62 && y <= 98) return rgb(body);
    if (x >= 52 && x <= 108 && y >= 96 && y <= 124 && Math.abs(x - 80) <= 22 + (y - 96) * 0.25) return rgb(robe);
    if (inEllipse(x, y, 80, 130, 46, 14)) return rgb(base);
    return rgb(bg);
  });
}
/** A tank from the side: hull, turret, barrel, tracks. */
function tank({ bg, hull, track, barrel }) {
  return png(160, 160, (x, y) => {
    if (x >= 98 && x <= 146 && y >= 58 && y <= 64) return rgb(barrel);
    if (inEllipse(x, y, 82, 64, 24, 14) && y <= 70) return rgb(hull);
    if (x >= 24 && x <= 136 && y >= 70 && y <= 100) return rgb(hull);
    if (inEllipse(x, y, 80, 110, 60, 13)) return rgb(track);
    return rgb(bg);
  });
}

const mat = "#2e5e4e";
const photoId = (label) => id(`photo:${label}`);
const projects = [
  {
    id: id("project:legion"), name: "Barrow-king's legion", createdAt: day("2026-10-12"),
    notes: "Twenty skeleton warriors and their king for a narrative campaign. Bases: cracked earth with autumn leaves.",
    recipeIds: [recipeId("skeleton")], mixIds: [mixId.bronze, mixId.tombShadow, mixId.leaf],
    photos: [
      { id: photoId("legion-1"), caption: "Primed in Wraithbone", addedAt: day("2026-10-16", 19), image: figure({ bg: mat, base: "#cfc7ae", robe: "#d6ccae", body: "#dbd1b2", head: "#dbd1b2", weapon: "#cfc7ae" }) },
      { id: photoId("legion-2"), caption: "Bone, rust and robes done", addedAt: day("2026-10-22", 20), image: figure({ bg: mat, base: "#5a4a32", robe: "#14241a", body: "#7a3e1c", head: "#cdbf98", weapon: "#8b6a44" }) },
      { id: photoId("legion-3"), caption: "First glowing eyes", addedAt: day("2026-10-26", 21), image: figure({ bg: mat, base: "#6b5536", robe: "#1d3324", body: "#7a3e1c", head: "#e8e2c4", weapon: "#8b6a44", eyes: "#6fd08a" }) },
      // The newest work in the sample, so a fresh import opens on this project's photo.
      { id: photoId("legion-4"), caption: "The Barrow-king himself", addedAt: day("2026-11-28", 20), image: figure({ bg: mat, base: "#6b5536", robe: "#14241a", body: "#8b6a44", head: "#e8e2c4", weapon: "#c4953f", eyes: "#6fd08a" }) },
    ],
    // The look being aimed for. No cover is pinned, so the app picks one of the photos at random.
    references: [
      { id: photoId("legion-ref-1"), caption: "Box art: the Barrow-king", addedAt: day("2026-10-12", 9), image: figure({ bg: "#1c2420", base: "#3b2f22", robe: "#0f1a13", body: "#7a5a34", head: "#efe8cf", weapon: "#d8b04a", eyes: "#8ef0a8" }) },
    ],
  },
  {
    id: id("project:rangers"), name: "Thornwood rangers", createdAt: day("2026-10-27"),
    notes: "Ten elven rangers for skirmish games. Same autumn bases as the legion, so they share a table.",
    recipeIds: [recipeId("ranger")], mixIds: [mixId.leaf],
    photos: [
      { id: photoId("rangers-1"), caption: "Cloaks blocked in", addedAt: day("2026-11-01", 18), image: figure({ bg: mat, base: "#8a8a86", robe: "#2f4a26", body: "#2f4a26", head: "#9a9a96", weapon: "#8a8a86" }) },
      { id: photoId("rangers-2"), caption: "First squad finished, bases next", addedAt: day("2026-11-04", 20), image: figure({ bg: mat, base: "#e08a2a", robe: "#2f4a26", body: "#5a3220", head: "#d9a77e", weapon: "#5a3220" }) },
    ],
  },
  {
    id: id("project:tank"), name: "Dune-crawler tank", createdAt: day("2026-11-05"),
    notes: "One big model to practise weathering on before the rest of the desert company.",
    recipeIds: [recipeId("tank")], mixIds: [],
    photos: [
      { id: photoId("tank-1"), caption: "Hull airbrushed, chipping started", addedAt: day("2026-11-09", 17), image: tank({ bg: mat, hull: "#c69a5a", track: "#3c2620", barrel: "#2b2d2e" }) },
    ],
    references: [
      { id: photoId("tank-ref-1"), caption: "A weathered desert hull to match", addedAt: day("2026-11-05", 11), image: tank({ bg: "#d9c9a3", hull: "#b48a4e", track: "#4a3324", barrel: "#3a3a36" }) },
    ],
  },
];

// ---------- My paints ----------
// On the shelf, running low and on the wishlist. Dark Rust and Pink Horror are used but not owned,
// so the shopping list also shows paints missing from the shelf.
const shelf = [
  [P.wraithbone, "have"], [P.zandri, "have"], [P.rhinox, "have"], [P.skrag, "low"], [P.abaddon, "have"],
  [P.caliban, "have"], [P.moot, "have"], [P.whiteScar, "low"], [P.castellan, "have"], [P.deathGuard, "have"],
  [P.skull, "have"], [P.mournfang, "have"], [P.averland, "have"], [P.trollSlayer, "have"], [P.kislev, "have"],
  [P.cadian, "low"], [P.balthasar, "have"], [P.drab, "have"], [P.agrax, "have"], [P.camoshade, "want"],
  [P.druchii, "have"], [P.sepia, "have"], [P.mechGrey, "have"], [P.tesseract, "want"], [P.furBrown, "have"],
  [P.strongTone, "have"], [P.iraqiSand, "have"], [P.desertYellow, "have"], [P.darkSand, "want"], [P.ivory, "low"],
];
const paints = shelf.map(([p, status]) => ({
  id: id(`paint:${p.brand}:${p.name}`), name: p.name, brand: p.brand, ...(p.range ? { range: p.range } : {}),
  swatch: p.swatch, status, createdAt: day("2026-10-10"),
}));

const archive = { app: "the-colour-archive", version: 2, exportedAt: day("2026-12-02", 9), mixes, collections, recipes, projects, paints };
fs.writeFileSync(path.join(root, "sample-archive.json"), `${JSON.stringify(archive, null, 2)}\n`);
console.log(`mixes ${mixes.length}, collections ${collections.length}, recipes ${recipes.length}, projects ${projects.length} (photos ${projects.reduce((n, p) => n + p.photos.length, 0)}), paints ${paints.length}`);
