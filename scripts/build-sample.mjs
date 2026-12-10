// Builds sample-archive.json: a painted Nemesis: Lockdown set, the Carnomorph aliens, their Queen and
// the crew, with progress photos from scripts/sample-photos/.
// Run with: npm run sample:update. Same input, same output: ids are derived from names, not random.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");
const catalog = JSON.parse(fs.readFileSync(path.join(root, "src/data/paint-catalog.json"), "utf8")).brands;

// Same input, same ids: the file can be rebuilt without churning every reference.
const id = (label) => {
  const h = crypto.createHash("sha256").update(`colour-archive-sample:${label}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${"89ab"[parseInt(h[16], 16) % 4]}${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

// Takes each paint from the built-in list, so the sample can't contain a misspelt or made-up one.
function paint(brand, name, range) {
  const found = (catalog[brand] ?? []).find(([n, r]) => n === name && (!range || r === range));
  if (!found) throw new Error(`Not in the catalog: ${brand} ${name} ${range ?? ""}`);
  return { brand, name, range: found[1], swatch: found[2] };
}

// Short names for the paints used below.
const P = {
  ushabti: paint("Citadel", "Ushabti Bone", "Layer"),
  skull: paint("Citadel", "Screaming Skull", "Layer"),
  deathGuard: paint("Citadel", "Death Guard Green", "Base"),
  wraithbone: paint("Citadel", "Wraithbone", "Base"),
  adminGrey: paint("Citadel", "Administratum Grey", "Layer"),
  naggaroth: paint("Citadel", "Naggaroth Night", "Base"),
  daemonette: paint("Citadel", "Daemonette Hide", "Base"),
  slaanesh: paint("Citadel", "Slaanesh Grey", "Layer"),
  whiteScar: paint("Citadel", "White Scar", "Layer"),
  rhinox: paint("Citadel", "Rhinox Hide", "Base"),
  khorne: paint("Citadel", "Khorne Red", "Base"),
  pinkHorror: paint("Citadel", "Pink Horror", "Layer"),
  evilSunz: paint("Citadel", "Evil Sunz Scarlet", "Layer"),
  abaddon: paint("Citadel", "Abaddon Black", "Base"),
  mechGrey: paint("Citadel", "Mechanicus Standard Grey", "Base"),
  trollSlayer: paint("Citadel", "Troll Slayer Orange", "Layer"),
  skrag: paint("Citadel", "Skrag Brown", "Layer"),
  fenrisian: paint("Citadel", "Fenrisian Grey", "Layer"),
  moot: paint("Citadel", "Moot Green", "Layer"),
  averland: paint("Citadel", "Averland Sunset", "Base"),
  calgar: paint("Citadel", "Calgar Blue", "Layer"),
  kantor: paint("Citadel", "Kantor Blue", "Base"),
  fireDragon: paint("Citadel", "Fire Dragon Bright", "Layer"),
  warpstone: paint("Citadel", "Warpstone Glow", "Layer"),
  druchii: paint("Citadel", "Druchii Violet", "Shade"),
  nulnOil: paint("Citadel", "Nuln Oil", "Shade"),
  leadbelcher: paint("Citadel", "Leadbelcher", "Base"),
  mephiston: paint("Citadel", "Mephiston Red", "Base"),
  alaitoc: paint("Citadel", "Alaitoc Blue", "Layer"),
  kislev: paint("Citadel", "Kislev Flesh", "Layer"),
  ironbreaker: paint("Citadel", "Ironbreaker", "Layer"),
  xereus: paint("Citadel", "Xereus Purple", "Layer"),
  strongTone: paint("The Army Painter", "Strong Tone", "Warpaints Fanatic Wash"),
  ivory: paint("Pro Acryl", "Bright Ivory"),
};

// Fixed dates, so the file doesn't change each time it's rebuilt.
const day = (date, hour = 10) => new Date(`${date}T${String(hour).padStart(2, "0")}:00:00.000Z`).toISOString();
// [paint, drops] pairs as a mix stores them.
const uses = (...entries) => entries.map(([p, drops]) => ({ name: p.name, brand: p.brand, drops: String(drops), swatch: p.swatch }));

// ---------- Mixes ----------
// Colours read from the finished models in the photos.
const mixSpecs = [
  ["carapace", "Carapace bone", "#c6bf92", "The bone-green plates on every Carnomorph. Two thin coats over the flesh colour.", [[P.ushabti, 2], [P.skull, 1]], "2026-10-08", true],
  ["carapaceShade", "Carapace shade", "#5f5b3c", "Brushed into the plate recesses so the ridges stand out.", [[P.strongTone, 2], [P.deathGuard, 1]], "2026-10-08"],
  ["carapaceEdge", "Carapace edge", "#e6e2c8", "Fine line along the plate edges and ridges.", [[P.ivory, 2], [P.wraithbone, 1]], "2026-10-09"],
  ["queenCarapace", "Queen's grey-green carapace", "#9aa08a", "A greyer bone for the Queen's limbs, so she reads apart from the adults.", [[P.ushabti, 2], [P.adminGrey, 1]], "2026-11-20"],
  ["flesh", "Flesh purple", "#4c4a6c", "Legs, tails and the body under the plates.", [[P.naggaroth, 2], [P.daemonette, 1]], "2026-10-08", true],
  ["fleshHighlight", "Flesh highlight", "#a3a3cc", "Lavender on the raised ridges of the flesh only.", [[P.slaanesh, 2], [P.whiteScar, 1]], "2026-10-09"],
  ["bruteHide", "Brute hide", "#4a3640", "A browner purple for the brutes' heavy hide.", [[P.naggaroth, 1], [P.rhinox, 1]], "2026-11-02"],
  ["membrane", "Membrane crimson", "#8c1d2b", "Wing and frill membranes, and the swarm's crests.", [[P.khorne, 2], [P.pinkHorror, 1]], "2026-10-10"],
  ["membraneEdge", "Membrane edge", "#c2475a", "Tops of the membrane ribs, thinned well.", [[P.evilSunz, 1], [P.pinkHorror, 1], [P.whiteScar, 1]], "2026-10-10"],
  ["claw", "Claw white", "#ece8da", "Claws, teeth and talons, built up from bone to white.", [[P.whiteScar, 2], [P.wraithbone, 1]], "2026-10-11"],
  ["blood", "Fresh blood", "#b0101f", "Just the claw tips. Gloss varnish over it so it looks wet.", [[P.evilSunz, 2], [P.khorne, 1]], "2026-10-11", true],
  ["deckBlack", "Deck plate black", "#1d1f21", "The grating on every base.", [[P.abaddon, 2], [P.mechGrey, 1]], "2026-10-05"],
  ["rust", "Grating rust", "#b4501e", "Stippled patches on the grating, heavier near the edges.", [[P.trollSlayer, 1], [P.skrag, 1]], "2026-10-05"],
  ["bulkhead", "Bulkhead grey", "#8e97a2", "The pillars and machinery the adults climb on.", [[P.adminGrey, 2], [P.fenrisian, 1]], "2026-10-24"],
  ["slime", "Hive slime", "#a6b52a", "Around the swarm's feet and the Queen's egg clutch.", [[P.averland, 2], [P.moot, 1]], "2026-11-10"],
  ["drumBlue", "Oil drum blue", "#2c3e6e", "The oil drums on the adults' bases, rusted at the rims.", [[P.calgar, 2], [P.kantor, 1]], "2026-10-26"],
  ["hazardOrange", "Hazard orange", "#ec7420", "The engineer's jumpsuit.", [[P.trollSlayer, 2], [P.fireDragon, 1]], "2026-11-14"],
  ["marineGreen", "Marine green", "#2f8c3e", "The soldier's armour plates.", [[P.warpstone, 2], [P.moot, 1]], "2026-11-14"],
];
const mixId = Object.fromEntries(mixSpecs.map(([key]) => [key, id(`mix:${key}`)]));
const mixes = mixSpecs.map(([key, name, color, notes, paints, date, favorite]) => ({
  id: mixId[key], name, color, notes, image: "", paints: uses(...paints), createdAt: day(date), favorite: Boolean(favorite),
}));

// ---------- Collections ----------
const collection = (key, name, keys, date) => ({ id: id(`collection:${key}`), name, mixIds: keys.map((k) => mixId[k]), createdAt: day(date) });
const collections = [
  collection("carnomorphs", "Carnomorph flesh and bone", ["carapace", "carapaceShade", "carapaceEdge", "queenCarapace", "flesh", "fleshHighlight", "bruteHide"], "2026-10-08"),
  collection("membranes", "Membranes, claws and blood", ["membrane", "membraneEdge", "claw", "blood"], "2026-10-10"),
  collection("bases", "Bases and terrain", ["deckBlack", "rust", "bulkhead", "drumBlue", "slime"], "2026-10-05"),
  collection("crew", "Crew colours", ["hazardOrange", "marineGreen"], "2026-11-14"),
];

// ---------- Recipes ----------
// A recipe step: a mix by its short name, or a single paint.
const step = (role, what, note = "") => (typeof what === "string" && mixId[what]
  ? { role, mixId: mixId[what], paint: "", note }
  : { role, mixId: null, paint: what.name, note });
const recipeId = (key) => id(`recipe:${key}`);
const recipes = [
  {
    id: recipeId("carnomorph"), name: "Carnomorph flesh and carapace", createdAt: day("2026-10-09"),
    notes: "Purple flesh under bone-green plates. Wash the plates heavily so the ridges read, then pick the edges out.",
    steps: [
      step("Base", "flesh", "Flesh, legs and tail"),
      step("Shade", P.druchii, "Into the flesh folds"),
      step("Highlight", "fleshHighlight", "Raised ridges only"),
      step("Base", "carapace", "Plates and limbs"),
      step("Wash", "carapaceShade", "Let it pool in the recesses"),
      step("Highlight", "carapaceEdge", "Plate edges and ridges"),
    ],
  },
  {
    id: recipeId("membranes"), name: "Membranes, claws and blood", createdAt: day("2026-10-11"),
    notes: "The finishing colours. Keep the blood to the very tips, or it stops looking fresh.",
    steps: [
      step("Base", "membrane", "Wing and frill membranes"),
      step("Shade", P.nulnOil, "Between the membrane ribs"),
      step("Highlight", "membraneEdge", "Rib tops"),
      step("Claws", "claw", "Claws, teeth and talons"),
      step("Blood", "blood", "Tips only, then gloss varnish"),
    ],
  },
  {
    id: recipeId("bases"), name: "Deck-plate bases", createdAt: day("2026-10-05"),
    notes: "Station decking for everything in the set, with a little hive slime where the aliens nest.",
    steps: [
      step("Base", "deckBlack", "The whole base"),
      step("Drybrush", P.leadbelcher, "Very light, just to catch the grating"),
      step("Rust", "rust", "Stippled patches"),
      step("Terrain", "bulkhead", "Pillars and bulkheads"),
      step("Terrain", "drumBlue", "Oil drums"),
      step("Slime", "slime", "Swarm and Queen bases"),
    ],
  },
  {
    id: recipeId("crew"), name: "Crew uniforms", createdAt: day("2026-11-15"),
    notes: "Each crew member in one strong colour, so they're easy to tell apart on the board.",
    steps: [
      step("Armour", "marineGreen", "The soldier"),
      step("Jumpsuit", "hazardOrange", "The engineer"),
      step("Jacket", P.mephiston, "The red jacket"),
      step("Denim", P.alaitoc, "Jeans and the blue jacket"),
      step("Skin", P.kislev, "Faces and hands"),
      step("Wash", P.strongTone, "All over, thinned"),
    ],
  },
];

// ---------- Projects and their photos ----------
const photosDir = path.join(root, "scripts/sample-photos");
// Photos go inside the file as text, exactly as in a real backup.
const jpeg = (file) => `data:image/jpeg;base64,${fs.readFileSync(path.join(photosDir, file)).toString("base64")}`;
const photo = (key, file, caption, date, hour) => ({ id: id(`photo:${key}`), caption, addedAt: day(date, hour), image: jpeg(file) });

const crewFront = photo("crew-front", "07-crew-front.jpg", "The crew, front", "2026-11-22", 19);
const projects = [
  {
    id: id("project:adults"), name: "Carnomorph adults", createdAt: day("2026-10-08"),
    notes: "The eight adults from the box, two of each pose. Same scheme on all of them, so they read as one brood.",
    recipeIds: [recipeId("carnomorph"), recipeId("membranes"), recipeId("bases")], mixIds: [mixId.bulkhead, mixId.drumBlue],
    photos: [
      photo("adults-1", "02-adults-standing.jpg", "First pair, on the egg rocks", "2026-10-20", 20),
      photo("adults-2", "01-adults-crouching.jpg", "Crouching pair", "2026-10-23", 21),
      photo("adults-3", "03-adults-pillars.jpg", "Climbing the bulkhead pillars", "2026-10-27", 20),
      photo("adults-4", "04-adults-drums.jpg", "On the oil drums", "2026-10-30", 19),
    ],
  },
  {
    id: id("project:brutes"), name: "Carnomorph brutes", createdAt: day("2026-11-02"),
    notes: "The two big ones. A browner hide, but the same bone, membranes and claws as the adults.",
    recipeIds: [recipeId("carnomorph"), recipeId("membranes"), recipeId("bases")], mixIds: [mixId.bruteHide],
    photos: [photo("brutes-1", "05-brutes.jpg", "Both brutes finished", "2026-11-08", 20)],
    // A finished adult, kept to hand so the brutes' bone and claws match.
    references: [photo("brutes-ref-1", "02-adults-standing.jpg", "Match the adults' bone and claws", "2026-11-02", 9)],
  },
  {
    id: id("project:swarm"), name: "The swarm", createdAt: day("2026-11-09"),
    notes: "The small ones: three winged and four crawlers, on slime-covered decking.",
    recipeIds: [recipeId("membranes"), recipeId("bases")], mixIds: [mixId.carapace, mixId.flesh, mixId.slime],
    photos: [
      photo("swarm-1", "08-swarm-winged.jpg", "The winged three", "2026-11-12", 20),
      photo("swarm-2", "09-swarm-small.jpg", "The crawlers, from behind", "2026-11-13", 21),
    ],
  },
  {
    id: id("project:crew"), name: "Lockdown crew", createdAt: day("2026-11-14"),
    notes: "The six playable characters. Bright uniforms against the dark station.",
    recipeIds: [recipeId("crew"), recipeId("bases")], mixIds: [],
    photos: [crewFront, photo("crew-back", "06-crew-back.jpg", "The crew, back", "2026-11-22", 20)],
    // The front view is pinned as the cover; the other projects pick one of their photos at random.
    coverPhotoId: crewFront.id,
  },
  {
    id: id("project:queen"), name: "The Carnomorph Queen", createdAt: day("2026-11-20"),
    notes: "The centrepiece, on her egg clutch. Greyer carapace so she stands apart from the brood.",
    recipeIds: [recipeId("carnomorph"), recipeId("membranes"), recipeId("bases")], mixIds: [mixId.queenCarapace, mixId.slime],
    // The newest work in the sample, so a fresh import opens on this project.
    photos: [
      photo("queen-1", "10-queen-front.jpg", "The Queen, front", "2026-11-29", 20),
      photo("queen-2", "11-queen-side.jpg", "From the side: the egg clutch", "2026-11-29", 21),
    ],
  },
];

// ---------- My paints ----------
// On the shelf, running low and on the wishlist. Fire Dragon Bright and Fenrisian Grey are used but
// not owned, so the shopping list also shows paints missing from the shelf.
const shelf = [
  [P.ushabti, "low"], [P.skull, "have"], [P.deathGuard, "have"], [P.wraithbone, "have"], [P.adminGrey, "have"],
  [P.naggaroth, "have"], [P.daemonette, "have"], [P.slaanesh, "want"], [P.whiteScar, "low"], [P.rhinox, "have"],
  [P.khorne, "have"], [P.pinkHorror, "have"], [P.evilSunz, "low"], [P.abaddon, "have"], [P.mechGrey, "have"],
  [P.trollSlayer, "have"], [P.skrag, "have"], [P.moot, "have"], [P.averland, "have"], [P.calgar, "have"],
  [P.kantor, "have"], [P.warpstone, "have"], [P.druchii, "have"], [P.nulnOil, "have"], [P.leadbelcher, "have"],
  [P.mephiston, "have"], [P.alaitoc, "have"], [P.kislev, "have"], [P.strongTone, "have"], [P.ivory, "low"],
  [P.ironbreaker, "want"], [P.xereus, "want"],
];
const paints = shelf.map(([p, status]) => ({
  id: id(`paint:${p.brand}:${p.name}`), name: p.name, brand: p.brand, ...(p.range ? { range: p.range } : {}),
  swatch: p.swatch, status, createdAt: day("2026-10-01"),
}));

const archive = { app: "the-colour-archive", version: 2, exportedAt: day("2026-12-07", 9), mixes, collections, recipes, projects, paints };
fs.writeFileSync(path.join(root, "sample-archive.json"), `${JSON.stringify(archive, null, 2)}\n`);
const photoCount = projects.reduce((n, p) => n + p.photos.length, 0);
const referenceCount = projects.reduce((n, p) => n + (p.references?.length ?? 0), 0);
console.log(`mixes ${mixes.length}, collections ${collections.length}, recipes ${recipes.length}, projects ${projects.length} (photos ${photoCount}, references ${referenceCount}), paints ${paints.length}, ${Math.round(fs.statSync(path.join(root, "sample-archive.json")).size / 1024)} KB`);
