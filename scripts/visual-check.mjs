// Screenshots every page and the main dialogs, at three sizes, in all six looks, so a styling change
// that should look identical can be proved identical. Start the dev server first (npm run dev).
//   node scripts/visual-check.mjs capture <folder>        take a full set
//   node scripts/visual-check.mjs compare <before> <after> list what changed, with diff images
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://localhost:5173";
const [command, first, second] = process.argv.slice(2);
const LOOKS = [["workbench", "light"], ["workbench", "dark"], ["lamplight", "light"], ["lamplight", "dark"], ["atelier", "light"], ["atelier", "dark"]];
const SIZES = [[390, 844], [768, 1024], [1280, 800]];

// Takes the full set. Time, randomness and fonts are all pinned down, or every run would differ.
async function capture(folder) {
  fs.mkdirSync(folder, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  let count = 0;
  for (const [look, mode] of LOOKS) {
    for (const [width, height] of SIZES) {
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
      // The same "random" cover picks every run.
      await context.addInitScript(() => {
        let seed = 42;
        Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      });
      const page = await context.newPage();
      await page.clock.setFixedTime(new Date("2026-12-08T10:00:00Z"));
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      // Every face and weight the look uses, loaded before each picture, so text never renders in a
      // fallback font or a half-loaded weight (Lamplight's and Atelier's fonts load on demand).
      const families = { workbench: ["Barlow Condensed", "Barlow", "Space Mono"], lamplight: ["Cinzel", "Alegreya Sans", "IBM Plex Mono"], atelier: ["Cormorant Garamond", "Karla", "IBM Plex Mono"] }[look];
      const shot = async (name) => {
        await page.evaluate(async (names) => {
          const loads = names.flatMap((family) => [400, 500, 600, 700].map((weight) => document.fonts.load(`${weight} 16px "${family}"`).catch(() => [])));
          await Promise.all(loads);
          await document.fonts.ready;
        }, families);
        await page.mouse.move(0, 0);
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(folder, `${look}-${mode}-${width}-${name}.png`), fullPage: true });
        count += 1;
      };
      const go = async (url, ready) => { await page.goto(BASE + url); await page.locator(ready).first().waitFor(); };

      await page.goto(BASE);
      await page.evaluate(([l, m]) => {
        localStorage.clear();
        if (l !== "workbench") localStorage.setItem("the-colour-archive-look", l);
        localStorage.setItem("the-colour-archive-theme", m);
      }, [look, mode]);
      await page.reload();
      await page.getByRole("button", { name: "Load the sample" }).waitFor();
      await shot("welcome");
      await page.getByRole("button", { name: "Load the sample" }).click();
      await page.locator(".tile-continue").waitFor();
      await page.reload();
      await page.locator(".tile-continue").waitFor();
      await shot("home");

      const ids = await page.evaluate(() => ({
        collection: JSON.parse(localStorage.getItem("the-colour-archive-collections"))[0].id,
        adults: JSON.parse(localStorage.getItem("the-colour-archive-projects")).find((p) => p.name === "Carnomorph adults").id,
        brutes: JSON.parse(localStorage.getItem("the-colour-archive-projects")).find((p) => p.name === "Carnomorph brutes").id,
      }));
      await go("/mixes", ".mix-card"); await shot("mixes");
      await go(`/collections/${ids.collection}`, ".mix-card"); await shot("collection");
      await go("/collections", ".collection-card"); await shot("collections");
      await go("/recipes", ".recipe-card"); await shot("recipes");
      await go("/projects", ".project-card"); await shot("projects");
      await go(`/projects/${ids.adults}`, ".progress-photo"); await shot("project-adults");
      await go(`/projects/${ids.brutes}`, ".reference-section .progress-photo"); await shot("project-brutes");
      await go("/paints", ".brand-card"); await shot("paints");
      await go("/paints?brand=Citadel", ".paint-card"); await shot("paints-citadel");
      await go("/paints/shopping", ".shopping-rows"); await shot("shopping");

      // Dialogs and other states, at the phone and desktop sizes.
      if (width !== 768) {
        await go("/mixes", ".mix-card");
        await page.locator(".mix-card", { hasText: "Carapace bone" }).getByRole("button", { name: "View Carapace bone" }).click();
        await page.getByRole("dialog").waitFor(); await shot("mix-detail");
        await page.keyboard.press("Escape");
        await page.getByRole("button", { name: /New colour mix/ }).first().click();
        await page.getByRole("dialog").waitFor(); await shot("mix-form");
        await page.keyboard.press("Escape");
        await page.getByRole("button", { name: /Match a colour/ }).click();
        await page.getByRole("dialog").waitFor(); await shot("match");
        await page.keyboard.press("Escape");
        await page.getByRole("button", { name: "Select", exact: true }).click();
        await page.locator(".mix-card").nth(0).click(); await page.locator(".mix-card").nth(1).click();
        await shot("select-mode");
        await page.keyboard.press("Escape");
        await go("/paints?brand=Citadel", ".paint-card");
        await page.locator(".paint-card").first().click();
        await page.getByRole("dialog").waitFor(); await shot("paint-profile");
        await page.keyboard.press("Escape");
        await page.keyboard.press("Control+k");
        await page.getByRole("dialog").waitFor();
        await page.keyboard.type("bone"); await shot("search");
        await page.keyboard.press("Escape");
        await page.getByRole("button", { name: /^Theme:/ }).click(); await shot("theme-menu");
        await page.keyboard.press("Escape");
      }
      if (errors.length) console.log(`${look} ${mode} ${width}: page errors`, errors);
      await context.close();
    }
  }
  await browser.close();
  console.log(`${count} screenshots in ${folder}`);
}

// Identical files are skipped; the rest are compared pixel by pixel, with the differences marked in red.
async function compare(before, after) {
  const names = fs.readdirSync(before).filter((name) => name.endsWith(".png")).sort();
  const missing = names.filter((name) => !fs.existsSync(path.join(after, name)));
  const changed = names.filter((name) => !missing.includes(name) && !fs.readFileSync(path.join(before, name)).equals(fs.readFileSync(path.join(after, name))));
  if (!changed.length && !missing.length) { console.log(`All ${names.length} screenshots identical.`); return; }
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  const diffFolder = path.join(after, "diff");
  fs.mkdirSync(diffFolder, { recursive: true });
  for (const name of changed) {
    const result = await page.evaluate(async ([a, b]) => {
      const load = async (src) => { const img = new Image(); img.src = src; await img.decode(); return img; };
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height);
      const ctx = (img) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
      const da = ctx(ia), db = ctx(ib);
      const out = document.createElement("canvas"); out.width = w; out.height = h;
      const ox = out.getContext("2d"); ox.drawImage(ib, 0, 0); ox.fillStyle = "rgba(255,255,255,.7)"; ox.fillRect(0, 0, w, h);
      let diff = 0, minY = h, maxY = 0;
      ox.fillStyle = "#ff0044";
      for (let i = 0; i < da.length; i += 4) {
        if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 6) {
          diff += 1; const p = i / 4, y = Math.floor(p / w); minY = Math.min(minY, y); maxY = Math.max(maxY, y); ox.fillRect(p % w, y, 1, 1);
        }
      }
      return { diff, size: `${ia.width}x${ia.height} → ${ib.width}x${ib.height}`, rows: diff ? `${minY}-${maxY}` : "", url: out.toDataURL("image/png") };
    }, [`data:image/png;base64,${fs.readFileSync(path.join(before, name)).toString("base64")}`, `data:image/png;base64,${fs.readFileSync(path.join(after, name)).toString("base64")}`]);
    if (result.diff) fs.writeFileSync(path.join(diffFolder, name), Buffer.from(result.url.split(",")[1], "base64"));
    // A few anti-aliased corner pixels can differ between identical runs; a real change moves far more.
    const label = !result.diff ? "same pixels" : result.diff < 150 ? "noise?" : "CHANGED";
    console.log(`${label}  ${name}  ${result.diff} px  ${result.size}  rows ${result.rows}`);
  }
  for (const name of missing) console.log(`MISSING  ${name}`);
  await browser.close();
}

if (command === "capture") await capture(first);
else if (command === "compare") await compare(first, second);
else console.log("Use: capture <folder> | compare <before> <after>");
