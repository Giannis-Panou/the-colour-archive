// Retakes the README screenshots from the sample archive. Start the dev server first (npm run dev),
// then: npm run screenshots. Optional arguments: where to pick in the Match a colour photo (x y, 0-1),
// and one screenshot name to retake just that one.
import { chromium } from "@playwright/test";

const BASE = "http://localhost:5173";
const OUT = "docs/screenshots";
const REFERENCE = "scripts/sample-photos/10-queen-front.jpg";
const [pickX, pickY] = [Number(process.argv[2] ?? 0.42), Number(process.argv[3] ?? 0.175)];
const only = process.argv[4];

const browser = await chromium.launch({ channel: "chrome" });

// A clean browser each time, at desktop or phone size, with the theme already chosen.
async function newPage({ phone = false, look = "workbench", mode = "light" } = {}) {
  const context = await browser.newContext(phone
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
  const page = await context.newPage();
  await page.goto(BASE);
  await page.evaluate(([l, m]) => {
    localStorage.clear();
    if (l !== "workbench") localStorage.setItem("the-colour-archive-look", l);
    localStorage.setItem("the-colour-archive-theme", m);
  }, [look, mode]);
  await page.reload();
  return page;
}

// Fills the archive. The reload clears the "sample is in" message out of the picture.
async function loadSample(page) {
  await page.getByRole("button", { name: "Load the sample" }).click();
  await page.locator(".tile-continue").waitFor();
  await page.reload();
  await page.locator(".tile-continue").waitFor();
}

// Waits for fonts and fades to finish, and moves the mouse away so nothing looks hovered.
async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : undefined));
  await page.mouse.move(1, 1);
  await page.waitForTimeout(800);
}

// Takes one picture, unless only another one was asked for.
async function shot(page, name) {
  if (only && only !== name) return;
  await settle(page);
  await page.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 86 });
  console.log("saved", name);
}

// Opens a page and waits until its content is there.
async function go(page, url, ready) {
  await page.goto(BASE + url);
  await page.locator(ready).first().waitFor();
}

{
  const page = await newPage();
  await page.getByRole("button", { name: "Load the sample" }).waitFor();
  await shot(page, "welcome");
  await loadSample(page);
  await shot(page, "home");

  // Scrolled so the filters and the first row of whole cards fit.
  await go(page, "/mixes", ".mix-card");
  await page.locator(".summary-row").evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().bottom + window.scrollY - 110));
  await shot(page, "mixes");

  await page.locator(".mix-card", { hasText: "Carapace bone" }).getByRole("button", { name: "View Carapace bone" }).click();
  await page.locator(".item-view").waitFor();
  await shot(page, "mix-details");
  await page.goBack();
  await page.locator(".mix-card").first().waitFor();

  if (!only || only === "match-a-colour") {
    await page.getByRole("button", { name: /Match a colour/ }).click();
    const match = page.getByRole("dialog");
    await match.locator('input[type="file"]').setInputFiles(REFERENCE);
    const canvas = match.locator(".color-sampler-canvas");
    await canvas.waitFor();
    await page.waitForFunction(() => document.querySelector(".color-sampler-canvas")?.width > 0);
    const box = await canvas.boundingBox();
    const target = { x: box.x + box.width * pickX, y: box.y + box.height * pickY };
    await page.mouse.move(target.x, target.y);
    await page.mouse.down();
    await page.mouse.move(target.x + 1, target.y + 1);
    await page.mouse.up();
    await match.getByText(/Very close|Close|Same family|Rough match/).first().waitFor();
    await match.locator(".form-scroll-area").evaluate((element) => { element.scrollTop = 330; });
    await settle(page);
    await page.screenshot({ path: `${OUT}/match-a-colour.jpg`, type: "jpeg", quality: 86 });
    console.log("saved match-a-colour");
    await page.keyboard.press("Escape");
  }

  await go(page, "/collections", ".collection-card");
  await shot(page, "collections");

  await go(page, "/recipes", ".recipe-card");
  await shot(page, "recipes");

  // A project with a progress photo and a reference image side by side.
  await go(page, "/projects", ".project-card");
  await page.locator(".project-card", { hasText: "Carnomorph brutes" }).click();
  await page.locator(".reference-section .progress-photo img").first().waitFor();
  await shot(page, "project");

  // Several photos chosen at once, each with its own caption.
  if (!only || only === "add-photos") {
    await go(page, "/projects", ".project-card");
    await page.locator(".project-card", { hasText: "The swarm" }).click();
    await page.locator('.progress-section input[type="file"]').setInputFiles([
      "scripts/sample-photos/02-adults-standing.jpg", "scripts/sample-photos/03-adults-pillars.jpg", "scripts/sample-photos/04-adults-drums.jpg",
    ]);
    const dialog = page.getByRole("dialog", { name: "Add 3 photos" });
    await dialog.getByLabel("Caption for photo 1").fill("Highlights done");
    await dialog.getByLabel("Caption for photo 2").fill("Bases rusted");
    await settle(page);
    await page.screenshot({ path: `${OUT}/add-photos.jpg`, type: "jpeg", quality: 86 });
    console.log("saved add-photos");
    await page.keyboard.press("Escape");
  }

  await go(page, "/paints?brand=Citadel", ".paint-card");
  await shot(page, "paints");

  await go(page, "/paints/shopping", ".shopping-rows");
  await shot(page, "shopping-list");
  await page.context().close();
}

for (const [look, mode, name] of [["workbench", "dark", "theme-workbench-dark"], ["lamplight", "dark", "theme-lamplight"], ["atelier", "light", "theme-atelier"]]) {
  if (only && only !== name) continue;
  const page = await newPage({ look, mode });
  await loadSample(page);
  await shot(page, name);
  await page.context().close();
}

if (!only || only.startsWith("phone")) {
  const page = await newPage({ phone: true });
  await loadSample(page);
  await shot(page, "phone-home");
  await go(page, "/recipes", ".recipe-card");
  await shot(page, "phone-recipes");
  await go(page, "/paints?brand=Citadel", ".paint-card");
  await page.locator(".paint-groups").evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 70));
  await shot(page, "phone-paints");
  await page.context().close();
}

await browser.close();
