// Builds src/data/paint-catalog.json, the built-in list of paint names and swatch colours.
//
// Source: https://github.com/Arcturus5404/miniature-paints (MIT, Copyright (c) 2022 Rick Fleuren),
// pinned to one commit so the list only changes when this file is updated on purpose.
// The colours there were estimated from product photos and swatches; no paint brand publishes
// official colour values, so treat them as approximate.
//
// Usage: npm run paints:update   (downloads the brand files and rewrites the JSON)

import fs from "node:fs";
import path from "node:path";

const COMMIT = "22791a682e1d155da388f4f856cd7196cd9f2677"; // 2025-03-27
const SOURCE = `https://raw.githubusercontent.com/Arcturus5404/miniature-paints/${COMMIT}/paints`;

/** The dataset's file for each brand, and the brand name the app uses. */
const BRANDS = [
  { file: "Army_Painter", brand: "The Army Painter" },
  { file: "Citadel_Colour", brand: "Citadel" },
  { file: "Vallejo", brand: "Vallejo" },
  { file: "AK", brand: "AK Interactive" },
  { file: "Scale75", brand: "Scale75" },
  { file: "Monument", brand: "Pro Acryl" },
];

// Colours are written as `#rrggbb` inside backticks in the source files.
const HEX = /`(#[0-9A-Fa-f]{6})`/;

/** Reads one brand's Markdown table by its column names (the files don't all use the same columns). */
function parseTable(markdown, file) {
  // Table rows start with |. The first is the column names and the second a divider, so paints start at the third.
  const lines = markdown.split(/\r?\n/).filter((line) => line.startsWith("|"));
  const cells = (line) => line.slice(1, line.endsWith("|") ? -1 : undefined).split("|").map((cell) => cell.trim());
  const header = cells(lines[0]).map((name) => name.toLowerCase());
  const column = (name) => {
    const index = header.indexOf(name);
    if (index === -1) throw new Error(`${file}: no "${name}" column in ${lines[0]}`);
    return index;
  };
  const [nameAt, setAt, hexAt] = [column("name"), column("set"), column("hex")];
  return lines.slice(2).flatMap((line) => {
    const row = cells(line);
    const name = row[nameAt]?.replace(/\s+/g, " ").trim();
    const hex = HEX.exec(row[hexAt] ?? "")?.[1];
    if (!name || !hex) return [];
    const set = row[setAt] && row[setAt] !== "null" ? row[setAt] : "";
    return [[name, set, hex.toLowerCase()]];
  });
}

const brands = {};
for (const { file, brand } of BRANDS) {
  const response = await fetch(`${SOURCE}/${file}.md`);
  if (!response.ok) throw new Error(`${file}: download failed (${response.status})`);
  // The source lists some paints twice; only the first is kept.
  const seen = new Set();
  const paints = parseTable(await response.text(), file).filter(([name, set]) => {
    const key = `${name.toLowerCase()}|${set.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  // Always the same order, so an update shows only what really changed.
  paints.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
  brands[brand] = paints;
  console.log(`${brand.padEnd(18)} ${paints.length} paints`);
}

const catalog = {
  source: "https://github.com/Arcturus5404/miniature-paints",
  commit: COMMIT,
  license: "MIT, Copyright (c) 2022 Rick Fleuren. See THIRD_PARTY_NOTICES.md.",
  note: "Colours are approximate: they were estimated from product photos, not published by the brands.",
  /** Each paint is [name, range, hex]. */
  brands,
};

const out = path.join(import.meta.dirname, "..", "src", "data", "paint-catalog.json");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `${JSON.stringify(catalog)}\n`);
console.log(`wrote ${path.relative(process.cwd(), out)}: ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
