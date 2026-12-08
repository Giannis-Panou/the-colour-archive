import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { finishDelete, TWO_TONE } from "./support";

// Everyday conveniences, signed out, on the workshop fixture: search everything, duplicating,
// photos without the file picker, pages that remember where you were, and "Recently used".
test.describe.configure({ mode: "serial" });

const WORKSHOP = path.join(import.meta.dirname, "fixtures", "workshop.json");
const PHOTO = fs.readFileSync(TWO_TONE).toString("base64");

let context: BrowserContext;
let page: Page;
const pageErrors: string[] = [];

test.beforeAll(async ({ browser, baseURL }) => {
  context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 } });
  page = await context.newPage();
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/");
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload();
  await page.getByRole("group", { name: "Backup" }).locator('input[type="file"]').setInputFiles(WORKSHOP);
  await page.getByRole("dialog").getByRole("button", { name: "Add to archive" }).click();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Mixes" }).click();
  await expect(page.locator(".mix-card")).toHaveCount(14);
});

test.afterAll(async () => {
  await context.close();
  expect(pageErrors, "no uncaught errors in the page").toEqual([]);
});

const card = (name: string) => page.locator(".mix-card", { has: page.getByRole("heading", { name, exact: true }) });
const nav = (name: string) => page.getByRole("navigation", { name: "Main" }).getByRole("link", { name });
const searchDialog = () => page.getByRole("dialog", { name: "Search your archive" });
const storedNames = (key: string) => page.evaluate((name) => JSON.parse(localStorage.getItem(name) || "[]").map((item: { name: string }) => item.name) as string[], key);

// ---------- Search everything ----------

test("Ctrl+K searches everything and Enter opens the first result", async () => {
  await page.keyboard.press("Control+k");
  await searchDialog().getByRole("combobox").fill("moss");
  await expect(searchDialog().getByRole("option").first()).toContainText("Mossy stone");
  await page.keyboard.press("Enter");
  await expect(searchDialog()).toHaveCount(0);
  await expect(page).toHaveURL(/\/mixes\/[^/]+$/);
  await expect(page.locator("h1")).toHaveText(/^Mossy stone/);
  await page.goBack();
});

test("search finds paints, recipes, projects and pages, and the arrow keys move through them", async () => {
  await page.keyboard.press("/");
  const input = searchDialog().getByRole("combobox");
  await expect(input).toBeFocused();
  await input.fill("dragon");
  await expect(searchDialog().getByRole("option", { name: /Dragon scale red.*mix$/ })).toBeVisible();
  await expect(searchDialog().getByRole("option", { name: /Dragon Red.*paint$/ })).toBeVisible();
  await expect(searchDialog().getByRole("option", { name: /Red dragon commission.*project$/ })).toBeVisible();
  const options = searchDialog().getByRole("option");
  await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowDown");
  await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(input).toHaveAttribute("aria-activedescendant", (await options.nth(1).getAttribute("id")) ?? "");

  // A recipe opens its own page.
  await searchDialog().getByRole("option", { name: /Red dragon scales.*recipe$/ }).click();
  await expect(page).toHaveURL(/\/recipes\/[^/]+$/);
  await expect(page.locator("h1")).toHaveText(/^Red dragon scales/);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // The top bar button opens it too; a project opens its page.
  await page.getByRole("button", { name: "Search everything" }).click();
  await searchDialog().getByRole("combobox").fill("woodland terr");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/projects\/[\w-]+$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Woodland terrain");

  // Nothing found says so.
  await page.keyboard.press("Control+k");
  await searchDialog().getByRole("combobox").fill("zzzz");
  await expect(searchDialog()).toContainText("Nothing matches “zzzz”.");
  await page.keyboard.press("Escape");
  await expect(searchDialog()).toHaveCount(0);
});

// ---------- Photos without the file picker ----------

test("pasting an image on a project's page adds a progress photo", async () => {
  // Still on Woodland terrain, which has no photos yet.
  await page.evaluate((base64) => {
    const data = new DataTransfer();
    data.items.add(new File([Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))], "pasted.png", { type: "image/png" }));
    document.body.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true }));
  }, PHOTO);
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("img")).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
});

test("a photo can be dropped or pasted into the mix form", async () => {
  await nav("Mixes").click();
  await page.getByRole("button", { name: /New colour mix/ }).click();
  const dialog = page.getByRole("dialog");
  const form = dialog.locator("form");
  const transfer = await page.evaluateHandle((base64) => {
    const data = new DataTransfer();
    data.items.add(new File([Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))], "dropped.png", { type: "image/png" }));
    return data;
  }, PHOTO);

  await form.dispatchEvent("dragover", { dataTransfer: transfer });
  await expect(dialog.getByText("Drop the photo here")).toBeVisible();
  await form.dispatchEvent("drop", { dataTransfer: transfer });
  await expect(dialog.getByRole("button", { name: "Choose another photo" })).toBeVisible();

  await dialog.getByRole("button", { name: "Remove photo" }).click();
  await expect(dialog.getByRole("button", { name: "Choose another photo" })).toHaveCount(0);
  await form.evaluate((element, base64) => {
    const data = new DataTransfer();
    data.items.add(new File([Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))], "pasted.png", { type: "image/png" }));
    element.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true }));
  }, PHOTO);
  await expect(dialog.getByRole("button", { name: "Choose another photo" })).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("dialog", { name: "Discard your changes?" }).getByRole("button", { name: "Discard" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("on a touch screen, the mix form offers to take a photo with the camera", async ({ browser, baseURL }) => {
  const phone = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const phonePage = await phone.newPage();
  await phonePage.goto("/");
  await phonePage.getByRole("button", { name: /Log your first mix|New colour mix/ }).first().click();
  const dialog = phonePage.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Take a photo" })).toBeVisible();
  await expect(dialog.locator('input[type="file"][capture="environment"]')).toHaveCount(1);
  await phone.close();
});

// ---------- Duplicate ----------

test("a mix can be duplicated from its page, paints and photo included", async () => {
  await card("Ember glow").getByRole("button", { name: "View Ember glow" }).click();
  await page.locator(".item-view").getByRole("button", { name: "Duplicate" }).click();
  const form = page.getByRole("dialog", { name: /A new colour mix/ });
  await expect(form.getByPlaceholder("e.g. Stormy midnight blue")).toHaveValue("Ember glow (copy)");
  const original = await page.evaluate(() => JSON.parse(localStorage.getItem("the-colour-archive-mixes") || "[]").find((mix: { name: string }) => mix.name === "Ember glow"));
  await expect(form.getByLabel("Paint name")).toHaveCount(original.paints.length);
  await form.getByRole("button", { name: "Save mix" }).click();
  await expect(page.getByText("Mix saved to your archive.")).toBeVisible();
  // The copy opens on its own page.
  await expect(page.locator("h1")).toHaveText(/^Ember glow \(copy\)/);
  const copy =await page.evaluate(() => JSON.parse(localStorage.getItem("the-colour-archive-mixes") || "[]").find((mix: { name: string }) => mix.name === "Ember glow (copy)"));
  expect(copy.id).not.toBe(original.id);
  expect(copy).toMatchObject({ color: original.color, paints: original.paints, image: original.image });
});

test("a recipe can be duplicated, and deleting it can be undone", async () => {
  await nav("Recipes").click();
  await page.getByRole("button", { name: "Duplicate Red dragon scales" }).click();
  const form = page.getByRole("dialog");
  await expect(form.getByRole("textbox").first()).toHaveValue("Red dragon scales (copy)");
  await form.getByRole("button", { name: /Save recipe/ }).click();
  await expect(page.locator(".recipe-card")).toHaveCount(5);

  await page.getByRole("button", { name: "Delete Red dragon scales (copy)" }).click();
  await expect(page.locator(".recipe-card")).toHaveCount(4);
  await page.locator(".undo-toast").getByRole("button", { name: "Undo" }).click();
  await expect(page.locator(".recipe-card")).toHaveCount(5);
  await page.getByRole("button", { name: "Delete Red dragon scales (copy)" }).click();
  await finishDelete(page, "“Red dragon scales (copy)” deleted.");
  expect(await storedNames("the-colour-archive-recipes")).not.toContain("Red dragon scales (copy)");
});

// ---------- Unsaved changes ----------

test("closing a form with unsaved changes asks first; an untouched form just closes", async () => {
  await nav("Recipes").click();
  // Untouched: Escape closes straight away.
  await page.getByRole("button", { name: /New recipe/ }).first().click();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: /New recipe/ }).first().click();
  const form = page.getByRole("dialog").first();
  await form.getByRole("textbox").first().fill("Half-written scheme");
  // Escape asks; Keep editing (or Escape again) goes back to the form with the text still there.
  await page.keyboard.press("Escape");
  const ask = page.getByRole("dialog", { name: "Discard your changes?" });
  await expect(ask).toBeVisible();
  await expect(ask.getByRole("button", { name: "Keep editing" })).toBeFocused();
  await ask.getByRole("button", { name: "Keep editing" }).click();
  await expect(ask).toHaveCount(0);
  await expect(form.getByRole("textbox").first()).toHaveValue("Half-written scheme");
  // A click outside asks too; Discard closes the form without saving.
  await page.mouse.click(5, 5);
  await expect(ask).toBeVisible();
  await ask.getByRole("button", { name: "Discard" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await storedNames("the-colour-archive-recipes")).not.toContain("Half-written scheme");

  // Changing something back to how it was counts as no change.
  await page.getByRole("button", { name: "Edit Red dragon scales" }).click();
  const name = page.getByRole("dialog").getByRole("textbox").first();
  await name.fill("Something else");
  await name.fill("Red dragon scales");
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

// ---------- Remember where you were ----------

test("a page keeps its search, filters and scroll position when you come back", async () => {
  await nav("Mixes").click();
  await page.getByLabel("Search mixes").fill("blue");
  const found = await page.locator(".mix-card").count();
  await nav("Recipes").click();
  await nav("Mixes").click();
  await expect(page.getByLabel("Search mixes")).toHaveValue("blue");
  await expect(page.locator(".mix-card")).toHaveCount(found);
  await page.getByRole("button", { name: "Clear search" }).click();

  // Scroll down, leave, then come back with the browser's Back button.
  await expect(page.locator(".mix-card")).toHaveCount(15);
  await page.evaluate(() => window.scrollTo(0, 700));
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(700);
  await nav("Projects").click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(700);

  // A brand's status filter is kept too.
  await nav("My paints").click();
  await page.locator(".brand-card", { hasText: "Citadel" }).click();
  await page.getByRole("group", { name: "Filter by status" }).getByRole("button", { name: /Running low/ }).click();
  const low = await page.locator(".paint-groups .paint-card").count();
  await nav("Mixes").click();
  await page.goBack();
  await expect(page.getByRole("group", { name: "Filter by status" }).getByRole("button", { name: /Running low/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".paint-groups .paint-card")).toHaveCount(low);
  await page.getByRole("group", { name: "Filter by status" }).getByRole("button", { name: "All" }).click();
});

// ---------- Recently used ----------

test("Recently used puts the mixes and paints you used last first, and the sort is kept", async () => {
  await nav("Mixes").click();
  await page.getByLabel("Sort mixes").selectOption({ label: "Recently used" });
  // Favourites still lead; after them comes the mix used last (the copy just saved).
  const favourites = await page.locator(".mix-card.favorite").count();
  await expect(page.locator(".mix-card h3").nth(favourites)).toHaveText("Ember glow (copy)");
  await card("Old parchment").getByRole("button", { name: "View Old parchment" }).click();
  await expect(page.locator("h1")).toHaveText(/^Old parchment/);
  await page.goBack();
  await expect(page.locator(".mix-card h3").nth(favourites)).toHaveText("Old parchment");
  await page.reload();
  await expect(page.getByLabel("Sort mixes")).toHaveValue("recent");
  await expect(page.locator(".mix-card h3").nth(favourites)).toHaveText("Old parchment");

  await nav("My paints").click();
  await page.locator(".brand-card", { hasText: "Citadel" }).click();
  await page.getByLabel("Sort paints").selectOption({ label: "Recently used" });
  await page.getByRole("button", { name: "View paint Kantor Blue" }).click();
  await expect(page.locator("h1")).toHaveText(/^Kantor Blue/);
  await page.goBack();
  const group = page.locator(".paint-group", { has: page.getByRole("button", { name: "View paint Kantor Blue" }) });
  await expect(group.locator(".paint-card").first()).toContainText("Kantor Blue");
});

// ---------- Home ----------

test("home has a tile for each part of the archive, and each leads to its page", async () => {
  await nav("Home").click();
  await expect(page).toHaveURL(/\/$/);
  for (const [title, count] of [["Mixes", "15"], ["Projects", "3"], ["Recipes", "4"], ["Collections", "3"], ["My paints", null]] as const) {
    const heading = page.getByRole("heading", { level: 2, name: new RegExp(`^${title}`) });
    await expect(heading).toBeVisible();
    if (count) await expect(heading).toContainText(count);
  }
  // A colour in the mosaic opens its mix.
  await page.getByRole("list", { name: "Your latest mixes" }).getByRole("button").first().click();
  await expect(page).toHaveURL(/\/mixes\/[^/]+$/);
  await page.goBack();
  // The paints tile goes straight to the shopping list.
  await page.getByRole("link", { name: /Shopping list/ }).click();
  await expect(page).toHaveURL(/\/paints\/shopping$/);
  await nav("Home").click();
  await page.getByRole("link", { name: "All recipes" }).click();
  await expect(page).toHaveURL(/\/recipes$/);
});

test("home picks up where you left off: the project or recipe you used last", async () => {
  await nav("Projects").click();
  await page.locator(".project-card", { hasText: "Woodland terrain" }).click();
  await expect(page.locator("h1")).toHaveText(/^Woodland terrain/);
  await nav("Home").click();
  const current = page.locator(".tile-continue");
  await expect(current.getByRole("heading", { name: "Woodland terrain" })).toBeVisible();
  await expect(current).toContainText("PROJECT");

  await nav("Recipes").click();
  await page.goto("/recipes/" + await page.evaluate(() => JSON.parse(localStorage.getItem("the-colour-archive-recipes") || "[]").find((recipe: { name: string }) => recipe.name === "Red dragon scales").id));
  // A recipe's address opens its page; opened directly, its back link leads to all recipes.
  await expect(page.locator("h1")).toHaveText(/^Red dragon scales/);
  await expect(page.getByRole("link", { name: "All recipes" })).toBeVisible();
  await nav("Home").click();
  await expect(current.getByRole("heading", { name: "Red dragon scales" })).toBeVisible();
  await expect(current.getByRole("link", { name: /Open recipe/ })).toBeVisible();
  // What came before is one click away.
  await current.getByRole("link", { name: "Woodland terrain" }).click();
  await expect(page).toHaveURL(/\/projects\/[\w-]+$/);
});

test("a first visit offers the sample archive, which loads in one click", async ({ browser, baseURL }) => {
  const fresh = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 } });
  const visitor = await fresh.newPage();
  const errors: string[] = [];
  visitor.on("pageerror", (error) => errors.push(error.message));
  await visitor.goto("/");
  await visitor.getByRole("button", { name: "Load the sample" }).click();
  await expect(visitor.getByText("The sample archive is in.")).toBeVisible();
  await expect(visitor.locator(".tile-continue").getByRole("heading", { name: "The Carnomorph Queen" })).toBeVisible();
  await expect(visitor.getByRole("heading", { level: 2, name: /^Mixes/ })).toContainText("18");
  const saved = await visitor.evaluate(() => ["mixes", "recipes", "projects", "paints"].map((key) => JSON.parse(localStorage.getItem(`the-colour-archive-${key}`) || "[]").length));
  expect(saved).toEqual([18, 4, 5, 32]);
  expect(errors).toEqual([]);
  await fresh.close();
});

// ---------- The phone's back gesture ----------

test("on a phone, Back closes what's open instead of leaving, and the installed app opens with Home beneath", async ({ browser, baseURL }) => {
  const phone = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  // Stand in for the browser's CloseWatcher, which the back gesture fires, and for an installed app.
  await phone.addInitScript(() => {
    type Watcher = { onclose: (() => void) | null; live: boolean };
    const watchers: Watcher[] = [];
    Object.assign(window, {
      CloseWatcher: class {
        onclose: (() => void) | null = null;
        live = true;
        constructor() { watchers.push(this); }
        destroy() { this.live = false; }
      },
      // The newest live watcher hears the gesture, as in the browser.
      backGesture: () => {
        const watcher = watchers.filter((item) => item.live).at(-1);
        if (!watcher) return false;
        watcher.live = false;
        watcher.onclose?.();
        return true;
      },
    });
    Object.defineProperty(navigator, "standalone", { value: true });
  });
  const phonePage = await phone.newPage();
  const errors: string[] = [];
  phonePage.on("pageerror", (error) => errors.push(error.message));
  const back = () => phonePage.evaluate(() => (window as unknown as { backGesture: () => boolean }).backGesture());

  // Opened straight onto a page, the app has Home beneath it, so Back goes Home rather than closing.
  await phonePage.goto("/recipes");
  await expect(phonePage.locator("h1")).toHaveText(/^Recipes/);
  await phonePage.goBack();
  await expect(phonePage).toHaveURL(/\/$/);

  // A form closes, and the page stays.
  await phonePage.getByRole("button", { name: /Log your first mix|New colour mix/ }).first().click();
  await expect(phonePage.getByRole("dialog")).toHaveCount(1);
  expect(await back()).toBe(true);
  await expect(phonePage.getByRole("dialog")).toHaveCount(0);
  await expect(phonePage).toHaveURL(/\/$/);

  // A changed form asks first; Back on the question keeps editing, and the next Back asks again.
  await phonePage.getByRole("button", { name: /Log your first mix|New colour mix/ }).first().click();
  await phonePage.getByRole("dialog").getByPlaceholder("e.g. Stormy midnight blue").fill("Half a mix");
  await back();
  const ask = phonePage.getByRole("dialog", { name: "Discard your changes?" });
  await expect(ask).toBeVisible();
  await back();
  await expect(ask).toHaveCount(0);
  await expect(phonePage.getByPlaceholder("e.g. Stormy midnight blue")).toHaveValue("Half a mix");
  await back();
  await ask.getByRole("button", { name: "Discard" }).click();
  await expect(phonePage.getByRole("dialog")).toHaveCount(0);

  // With nothing open, Back is left to the browser.
  expect(await back()).toBe(false);
  expect(errors).toEqual([]);
  await phone.close();
});
