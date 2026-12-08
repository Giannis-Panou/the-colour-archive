import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";
import fs from "node:fs";
import { finishDelete, near, sample, TWO_TONE } from "./support";

// Favourites, filters, colour matching, My paints, the shopping list, recipes, projects and the
// theme, signed out. One browser session builds on each step, so the tests run in order.
test.describe.configure({ mode: "serial" });

let context: BrowserContext;
let page: Page;
const pageErrors: string[] = [];

test.beforeAll(async ({ browser, baseURL }) => {
  context = await browser.newContext({ baseURL, acceptDownloads: true, viewport: { width: 1280, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  page = await context.newPage();
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/");
  await page.evaluate((mixes) => {
    localStorage.clear();
    localStorage.setItem("the-colour-archive-mixes", JSON.stringify(mixes));
  }, sample.mixes);
  await page.goto("/mixes");
});

test.afterAll(async () => {
  await context.close();
  expect(pageErrors, "no uncaught errors in the page").toEqual([]);
});

const titles = () => page.locator(".mix-card h3");
const card = (name: string) => page.locator(".mix-card", { has: page.getByRole("heading", { name, exact: true }) });
/** Opens My paints, then one brand's paints from its card. */
async function openBrand(brand: string) {
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "My paints" }).click();
  await page.locator(".brand-card", { hasText: brand }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/paints" && url.searchParams.get("brand") === brand);
}

/** A mix, recipe or paint shown on its own page, found by its title. */
const itemPage = (name: string | RegExp) => page.locator(".item-view", { has: page.getByRole("heading", { level: 1, name }) });
/** Leaves an item's page the way it was opened. */
async function goBack() {
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.locator(".item-view")).toHaveCount(0);
}

/** Paints are cards: their status, edit and remove live on the page a card opens. */
async function paintProfile(name: string) {
  await page.getByRole("button", { name: `View paint ${name}`, exact: true }).click();
  await expect(page).toHaveURL(/\/paints\/paint\?/);
  return itemPage(new RegExp(name));
}
async function editPaint(name: string) {
  await (await paintProfile(name)).getByRole("button", { name: /Edit paint/ }).click();
}
async function removePaint(name: string) {
  await (await paintProfile(name)).getByRole("button", { name: `Remove ${name}` }).click();
}
/** Saving the paint form returns to the paint's page, which is then left. */
async function saveAndCloseProfile(form: Locator) {
  await form.getByRole("button", { name: "Save paint" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".item-view")).toBeVisible();
  await goBack();
}
async function setPaintStatus(name: string, label: string) {
  const profile = await paintProfile(name);
  await profile.getByLabel(`Status of ${name}`).selectOption({ label });
  await goBack();
}

// ---------- Favourites, filters and sorting ----------

test("starring a mix moves it to the top and survives a reload", async () => {
  await page.getByRole("button", { name: "Add Gunmetal to favourites" }).click();
  await expect(page.getByText("“Gunmetal” added to favourites")).toBeVisible();
  await expect(titles().first()).toHaveText("Gunmetal");
  await page.reload();
  await expect(titles().first()).toHaveText("Gunmetal");
  await expect(page.getByRole("button", { name: "Remove Gunmetal from favourites" })).toHaveAttribute("aria-pressed", "true");
});

test("the favourites filter shows only starred mixes", async () => {
  await page.getByRole("button", { name: /Favourites/ }).click();
  await expect(titles()).toHaveText(["Gunmetal"]);
  await page.getByRole("button", { name: /Favourites/ }).click();
  await expect(titles()).toHaveCount(sample.mixes.length);
});

test("colour family chips filter by colour", async () => {
  const families = page.getByRole("group", { name: "Filter by colour family" });
  await families.getByRole("button", { name: /Blues/ }).click();
  await expect(titles()).toHaveText(["Deep ocean blue", "Ultramarine armour", "Icy edge highlight"]);
  await families.getByRole("button", { name: "All colours" }).click();
  await expect(titles()).toHaveCount(sample.mixes.length);
});

test("the paint filter shows the mixes that use a paint", async () => {
  await page.getByLabel("Filter by paint").selectOption({ label: "Nuln Oil · Citadel" });
  await expect(titles()).toHaveText(["Gunmetal", "Weathered bronze"]);
  await page.getByLabel("Search mixes").fill("bronze");
  await expect(titles()).toHaveText(["Weathered bronze"]);
  await page.getByLabel("Search mixes").fill("zzzz");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(titles()).toHaveCount(sample.mixes.length);
});

test("sorting by colour runs round the wheel, favourites still first", async () => {
  await page.getByLabel("Sort mixes").selectOption({ label: "By colour" });
  await expect(titles().nth(0)).toHaveText("Gunmetal");
  await expect(titles().nth(1)).toHaveText("Dragon scale red");
  await expect(titles().nth(2)).toHaveText("Ember glow");
  await page.getByLabel("Sort mixes").selectOption({ label: "Newest first" });
});

// ---------- Match a colour ----------

test("matching a colour ranks the closest mixes first", async () => {
  await page.getByRole("button", { name: /Match a colour/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Your closest mixes appear here")).toBeVisible();
  await dialog.getByLabel("Colour to match").fill("#2b4c8c");
  const results = dialog.getByRole("list", { name: "Closest mixes" }).getByRole("listitem");
  await expect(results).toHaveCount(6);
  await expect(results.first()).toContainText("Ultramarine armour");
  await expect(results.first()).toContainText("Near identical");
  await expect(results.nth(1)).toContainText("Deep ocean blue");
});

test("a reference photo can be sampled to match, and a result opens the mix", async () => {
  const dialog = page.getByRole("dialog");
  await dialog.locator('input[type="file"]').setInputFiles(TWO_TONE);
  const canvas = dialog.locator(".color-sampler-canvas");
  await expect(canvas).toBeVisible();
  const box = (await canvas.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.75, box.y + box.height / 2);
  // The right half of the photo is blue (30, 60, 200).
  await expect.poll(async () => near(await dialog.getByLabel("Colour to match").inputValue(), [30, 60, 200])).toBe(true);
  const first = dialog.getByRole("list", { name: "Closest mixes" }).getByRole("listitem").first();
  await expect(first).toContainText("Ultramarine armour");
  // The photo stays inside its frame, above the results, instead of spilling over them.
  const frame = (await dialog.locator(".color-sampler-frame").boundingBox())!;
  const photo = (await canvas.boundingBox())!;
  const results = (await dialog.getByRole("list", { name: "Closest mixes" }).boundingBox())!;
  expect(photo.y + photo.height).toBeLessThanOrEqual(frame.y + frame.height + 1);
  expect(frame.y + frame.height).toBeLessThanOrEqual(results.y);
  // Once the colour is picked, the photo can be put away; the match stays.
  await dialog.getByRole("button", { name: "Remove photo" }).click();
  await expect(canvas).toHaveCount(0);
  await expect(first).toContainText("Ultramarine armour");
  // A result opens the mix's page, in place of the matches.
  await first.getByRole("button").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(itemPage(/Ultramarine armour/)).toBeVisible();
  await expect(page).toHaveURL(/\/mixes\/[^/]+$/);
  await goBack();
  await expect(page).toHaveURL(/\/mixes$/);
});

// ---------- Mix details ----------

test("clicking a mix card opens its page, not the edit form", async () => {
  await card("Weathered bronze").locator(".paint-line").first().click();
  const details = itemPage(/Weathered bronze/);
  await expect(details).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(details).toContainText("#6F5A32");
  await expect(details.locator(".paint-line")).toHaveCount(2);
  await expect(details).toContainText("Horn tips and armour trim.");
  await expect(page.locator(".breadcrumb")).toContainText("Weathered bronze");
  await goBack();
  // The card's own buttons still do their own thing.
  await page.getByRole("button", { name: "Edit Weathered bronze" }).click();
  await expect(page.getByRole("heading", { name: /Edit colour mix/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the summary shows the latest colours as blocks that open each mix, with no card numbers", async () => {
  const summary = page.getByRole("region", { name: "Archive summary" });
  await expect(summary).not.toContainText(/\b0[123]\b/);
  const newest = [...sample.mixes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const blocks = summary.locator(".palette-strip button");
  await expect(blocks).toHaveCount(6);
  await blocks.first().click();
  await expect(itemPage(new RegExp(newest[0].name))).toBeVisible();
  await goBack();
});

test("a mix's page opens from the keyboard, and Back returns to the list", async () => {
  const open = card("Weathered bronze").getByRole("button", { name: "View Weathered bronze" });
  await open.focus();
  await page.keyboard.press("Enter");
  await expect(itemPage(/Weathered bronze/)).toBeVisible();
  await goBack();
  await expect(page).toHaveURL(/\/mixes$/);
  await expect(card("Weathered bronze")).toBeVisible();
});

test("a mix's page can star the mix and lead on to editing it", async () => {
  await card("Weathered bronze").getByRole("button", { name: "View Weathered bronze" }).click();
  const details = itemPage(/Weathered bronze/);
  const star = details.getByRole("button", { name: "Favourite" });
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await expect(details).toContainText("★ FAVOURITE");
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "false");
  await details.getByRole("button", { name: /Edit mix/ }).click();
  await expect(page.getByRole("heading", { name: /Edit colour mix/ })).toBeVisible();
  await expect(page.getByPlaceholder("e.g. Stormy midnight blue")).toHaveValue("Weathered bronze");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await goBack();
});

// ---------- My paints and the shopping list ----------

test("My paints starts empty and offers the paints the mixes use", async () => {
  await page.getByRole("link", { name: "My paints" }).click();
  await expect(page).toHaveURL(/\/paints$/);
  await expect(page.getByText("Put your shelf on the list")).toBeVisible();
  const uniquePaints = new Set(sample.mixes.flatMap((mix) => mix.paints.map((paint) => `${paint.brand}|${paint.name}`))).size;
  await expect(page.getByRole("heading", { name: /In your mixes, not on your list/ })).toContainText(String(uniquePaints));
  // With nothing on the list yet, nothing counts as missing, so the shopping list stays empty.
  await expect(page.getByRole("link", { name: /Shopping list/ })).toContainText("0");
});

test("paints can be added from the mixes and by hand", async () => {
  await page.getByRole("button", { name: "I own Nuln Oil" }).click();
  await expect(page.getByText("Nuln Oil added to My paints")).toBeVisible();
  await page.getByRole("button", { name: /Add paint/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Paint name").fill("Kraken Ink");
  // A new paint starts with no brand chosen, and every brand is offered.
  await expect(dialog.getByLabel("Brand", { exact: true })).toHaveValue("");
  await dialog.getByLabel("Brand", { exact: true }).selectOption("The Army Painter");
  await dialog.getByLabel("Paint swatch colour").fill("#2f4a5f");
  await dialog.getByLabel("Wishlist").check();
  await dialog.getByRole("button", { name: "Add paint" }).click();
  await expect(dialog).toBeHidden();
  // My paints opens on one card per brand.
  await expect(page.locator(".brand-card")).toHaveText([/Citadels*1 paints*On the shelfs*1/, /The Army Painters*1 paint.*Wishlists*1/]);
  // Each card shows its brand's logo, over its colours.
  await expect(page.locator(".brand-card", { hasText: "Citadel" }).locator(".card-media .brand-logo img")).toHaveAttribute("src", "/brands/citadel.png");
  await expect(page.locator(".brand-card", { hasText: "The Army Painter" }).locator(".brand-logo img")).toHaveAttribute("src", "/brands/the-army-painter.png");
  await openBrand("The Army Painter");
  await expect(page.locator(".paint-card", { hasText: "Kraken Ink" })).toBeVisible();
  await expect(page.locator(".paint-card", { hasText: "Nuln Oil" })).toHaveCount(0);
  // The same paint can't be added twice.
  await page.getByRole("button", { name: /Add paint/ }).first().click();
  await page.getByRole("dialog").getByLabel("Paint name").fill("kraken ink");
  await page.getByRole("dialog").getByLabel("Brand", { exact: true }).selectOption("The Army Painter");
  await page.getByRole("dialog").getByRole("button", { name: "Add paint" }).click();
  await expect(page.getByRole("dialog").getByText("already on your list")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Discard your changes?" }).getByRole("button", { name: "Discard" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the paint form suggests paints from the built-in list and fills in their colour", async () => {
  await page.getByRole("button", { name: /Add paint/ }).first().click();
  const dialog = page.getByRole("dialog");
  const name = dialog.getByRole("combobox", { name: "Paint name" });
  await name.fill("hexed vi");
  const suggestions = dialog.getByRole("listbox", { name: "Paints from the built-in list" });
  await expect(suggestions.getByRole("option").first()).toContainText("Hexed Violet");
  await expect(suggestions.getByRole("option").first()).toContainText("The Army Painter · Warpaints Fanatic");
  // Escape closes the suggestions, not the form.
  await name.press("Escape");
  await expect(suggestions).toHaveCount(0);
  await expect(dialog).toBeVisible();
  // Picking a suggestion with the keyboard fills in the name, brand and colour.
  await name.press("ArrowDown");
  await name.press("Enter");
  await expect(name).toHaveValue("Hexed Violet");
  await expect(dialog.getByLabel("Brand", { exact: true })).toHaveValue("The Army Painter");
  await expect(dialog.getByLabel("Paint swatch colour")).toHaveValue("#8d81be");
  await expect(dialog.getByText("Approximate colour for Hexed Violet (Warpaints Fanatic)")).toBeVisible();
  // The range comes with it, and choosing another range switches to that version's colour.
  await expect(dialog.getByLabel("Range", { exact: true })).toHaveValue("Warpaints Fanatic");
  await name.fill("Absolution Green");
  await expect(dialog.getByLabel("Range", { exact: true })).toHaveValue("Speedpaint Set 2.0");
  await expect(dialog.getByLabel("Paint swatch colour")).toHaveValue("#214a28");
  await dialog.getByLabel("Range", { exact: true }).selectOption("Speedpaint Set");
  await expect(dialog.getByLabel("Paint swatch colour")).toHaveValue("#22311f");
  // The ranges with this paint come first in the menu.
  await expect(dialog.getByLabel("Range", { exact: true }).locator("optgroup").first()).toHaveAttribute("label", "Absolution Green comes in");
  await dialog.getByLabel("Range", { exact: true }).selectOption({ label: "Not sure" });

  // Typing an exact name for the brand applies its colour too, including other ways of writing the brand.
  // A brand that isn't in the menu is typed after choosing Other; other spellings still match the list.
  await dialog.getByLabel("Brand", { exact: true }).selectOption({ label: "Other…" });
  await dialog.getByLabel("Brand name").fill("GW");
  await name.fill("Abaddon Black");
  await expect(dialog.getByLabel("Paint swatch colour")).toHaveValue("#000000");
  // A colour picked by hand is never replaced.
  await dialog.getByLabel("Paint swatch colour").fill("#123456");
  await name.fill("Wraithbone");
  await expect(dialog.getByLabel("Paint swatch colour")).toHaveValue("#123456");
  // A paint the list doesn't know keeps the colour you choose.
  await name.fill("The Darkness");
  await expect(dialog.getByText(/Approximate colour/)).toHaveCount(0);
  await expect(dialog).toContainText("Miniature Painter Pro");
  // Something was typed, so closing asks before throwing it away.
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Discard your changes?" }).getByRole("button", { name: "Discard" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a range typed under Other is saved, and the brand's page groups the paint under it", async () => {
  await page.getByRole("button", { name: /Add paint/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox", { name: "Paint name" }).fill("The Darkness");
  await dialog.getByLabel("Brand", { exact: true }).selectOption("The Army Painter");
  await dialog.getByLabel("Range", { exact: true }).selectOption({ label: "Add a new range…" });
  await dialog.getByLabel("Range name").fill("John Blanche Masterclass");
  await dialog.getByLabel("Paint swatch colour").fill("#1a1a24");
  await dialog.getByRole("button", { name: "Add paint" }).click();
  await expect(dialog).toBeHidden();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("the-colour-archive-paints") || "[]").find((paint: { name: string }) => paint.name === "The Darkness"));
  expect(saved).toMatchObject({ brand: "The Army Painter", range: "John Blanche Masterclass", swatch: "#1a1a24" });
  await openBrand("The Army Painter");
  await expect(page.locator(".paint-group", { hasText: "The Darkness" }).locator("h3")).toHaveText(/John Blanche Masterclass\s*1/);
  // Editing keeps the range, and its profile shows it.
  await page.getByRole("button", { name: "View paint The Darkness" }).click();
  await expect(itemPage(/The Darkness/)).toContainText("THE ARMY PAINTER · JOHN BLANCHE MASTERCLASS");
  await goBack();
  // The new range is offered again for the next Army Painter paint, under Your ranges.
  await page.getByRole("button", { name: /Add paint/ }).first().click();
  const next = page.getByRole("dialog");
  await expect(next.getByLabel("Brand", { exact: true })).toHaveValue("The Army Painter");
  await expect(next.getByLabel("Range", { exact: true }).locator("optgroup[label=\"Your ranges\"] option")).toHaveText(["John Blanche Masterclass"]);
  await next.getByLabel("Range", { exact: true }).selectOption("John Blanche Masterclass");
  await expect(next.getByLabel("Range name")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Discard your changes?" }).getByRole("button", { name: "Discard" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // A range you added can be deleted from its group heading: the paint stays, without the range.
  await page.getByRole("button", { name: "Delete range John Blanche Masterclass" }).click();
  await expect(page.getByRole("dialog")).toContainText("taken off the 1 paint that uses it");
  await page.getByRole("dialog").getByRole("button", { name: "Delete range" }).click();
  await expect(page.getByText("Range “John Blanche Masterclass” deleted. 1 paint moved out of it.")).toBeVisible();
  await expect(page.locator(".paint-group", { hasText: "The Darkness" }).locator("h3")).toHaveText(/Other paints/);
  const darkness = () => page.evaluate(() => JSON.parse(localStorage.getItem("the-colour-archive-paints") || "[]").find((paint: { name: string }) => paint.name === "The Darkness"));
  expect((await darkness()).range).toBe("");

  // …or from the paint form, when one of your ranges is chosen.
  await editPaint("The Darkness");
  const form = page.getByRole("dialog");
  await form.getByLabel("Range", { exact: true }).selectOption({ label: "Add a new range…" });
  await form.getByLabel("Range name").fill("Masterclass");
  await saveAndCloseProfile(form);
  await editPaint("The Darkness");
  await expect(form.getByLabel("Range", { exact: true })).toHaveValue("Masterclass");
  await form.getByRole("button", { name: /Delete this range/ }).click();
  await page.getByRole("dialog", { name: "Delete this range?" }).getByRole("button", { name: "Delete range" }).click();
  await expect(page.getByRole("dialog", { name: "Delete this range?" })).toHaveCount(0);
  await expect(form.getByLabel("Range", { exact: true })).toHaveValue("");
  await expect(form.getByLabel("Range", { exact: true }).locator("optgroup[label=\"Your ranges\"]")).toHaveCount(0);
  await page.keyboard.press("Escape");
  expect((await darkness()).range).toBe("");
  await goBack();
  // Remove it again so the later tests see My paints as before.
  await removePaint("The Darkness");
  await expect(page.getByRole("button", { name: "View paint The Darkness" })).toHaveCount(0);
  await finishDelete(page, "The Darkness removed from My paints.");
});

test("editing a paint saved before ranges starts on the range it's grouped under", async () => {
  // Nuln Oil as an older paint: no range saved.
  await page.evaluate(() => {
    const paints = JSON.parse(localStorage.getItem("the-colour-archive-paints") || "[]") as { name: string; range?: string }[];
    for (const paint of paints) if (paint.name === "Nuln Oil") delete paint.range;
    localStorage.setItem("the-colour-archive-paints", JSON.stringify(paints));
  });
  await page.reload();
  await openBrand("Citadel");
  await expect(page.locator(".paint-group", { hasText: "Nuln Oil" }).locator("h3")).toHaveText(/Shade/);
  await editPaint("Nuln Oil");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Range", { exact: true })).toHaveValue("Shade");
  await saveAndCloseProfile(dialog);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("the-colour-archive-paints") || "[]").find((paint: { name: string }) => paint.name === "Nuln Oil"));
  expect(saved.range).toBe("Shade");
  // Choosing Not sure still clears it.
  await editPaint("Nuln Oil");
  await dialog.getByLabel("Range", { exact: true }).selectOption({ label: "Not sure" });
  await saveAndCloseProfile(dialog);
  const cleared = await page.evaluate(() => JSON.parse(localStorage.getItem("the-colour-archive-paints") || "[]").find((paint: { name: string }) => paint.name === "Nuln Oil"));
  expect(cleared.range).toBe("");
});

test("searching and status filters look across every brand, and All brands goes back", async () => {
  await page.getByRole("link", { name: "All brands" }).click();
  await expect(page.locator(".brand-card")).toHaveCount(2);
  // Search covers names and brands: "a" matches Kraken Ink and Nuln Oil (by its brand, Citadel).
  await page.getByLabel("Search paints").fill("a");
  await expect(page.locator(".paint-groups .paint-card")).toHaveText([/Nuln Oil/, /Kraken Ink/]);
  await page.getByLabel("Search paints").fill("");
  await page.getByRole("group", { name: "Filter by status" }).getByRole("button", { name: /Wishlist/ }).click();
  await expect(page.locator(".paint-groups .paint-card")).toHaveText([/Kraken Ink/]);
  await page.getByRole("group", { name: "Filter by status" }).getByRole("button", { name: "All", exact: true }).click();
  await expect(page.locator(".brand-card")).toHaveCount(2);
  // The browser's Back button returns from a brand to the cards.
  await page.locator(".brand-card", { hasText: "Citadel" }).click();
  // On a brand's page the title is the brand, and Add paint starts with that brand chosen.
  await expect(page.locator("h1")).toHaveText(/^Citadel/);
  await expect(page.locator(".breadcrumb strong")).toHaveText("My paints · Citadel");
  await page.getByRole("button", { name: /Add paint/ }).first().click();
  await expect(page.getByRole("dialog").getByLabel("Brand", { exact: true })).toHaveValue("Citadel");
  await page.keyboard.press("Escape");
  await page.goBack();
  await expect(page.locator(".brand-card")).toHaveCount(2);
});

test("changing a paint's status moves it onto the shopping list", async () => {
  await openBrand("Citadel");
  // On a brand's page, paints are grouped by the range they belong to.
  await expect(page.locator(".paint-group", { hasText: "Nuln Oil" }).locator("h3")).toHaveText(/^\s*Shade\s*1$/);
  await setPaintStatus("Nuln Oil", "Running low");
  await expect(page.getByText("Nuln Oil: running low")).toBeVisible();
  await page.getByRole("link", { name: /Shopping list/ }).click();
  await expect(page).toHaveURL(/\/paints\/shopping$/);
  const rows = page.locator(".shopping-rows .paint-row");
  await expect(rows.nth(0)).toContainText("Nuln Oil");
  await expect(rows.nth(0)).toContainText("Running low");
  await expect(rows.nth(1)).toContainText("Kraken Ink");
  await expect(rows.nth(1)).toContainText("Wishlist");
  // Now that My paints has something on it, paints the mixes need appear too.
  await expect(rows.nth(2)).toContainText("Not on your shelf");
  const count = await rows.count();
  await expect(page.locator(".shopping-count").first()).toHaveText(new RegExp(`^${count}`));
});

test("Bought takes a paint off the list and Copy list copies it as text", async () => {
  const before = await page.locator(".shopping-rows .paint-row").count();
  await page.getByRole("button", { name: "Bought Kraken Ink" }).click();
  await expect(page.locator(".shopping-rows .paint-row")).toHaveCount(before - 1);
  await page.getByRole("button", { name: "Copy list" }).click();
  // The system clipboard may turn line breaks into CR LF (Windows).
  const text = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
  expect(text.split("\n")[0]).toBe("Paint shopping list");
  expect(text).toContain("- Nuln Oil (Citadel) – running low");
  expect(text).not.toContain("Kraken Ink");
});

test("a paint's page shows its colour and every mix that uses it, and leads on to them", async () => {
  await openBrand("Citadel");
  // A click on the card opens the paint's page.
  await page.locator(".paint-groups .paint-card", { hasText: "Nuln Oil" }).click();
  const profile = itemPage(/Nuln Oil/);
  await expect(page).toHaveURL((url) => url.pathname === "/paints/paint" && url.searchParams.get("name") === "Nuln Oil");
  await expect(profile).toContainText("Running low");
  await expect(profile.getByRole("button", { name: "View mix Weathered bronze" })).toBeVisible();
  await expect(profile.getByRole("button", { name: "View mix Gunmetal" })).toBeVisible();
  await expect(profile).toContainText("In 2 mixes");
  // The status can be changed right there.
  await profile.getByLabel("Status of Nuln Oil").selectOption({ label: "On the shelf" });
  await expect(page.getByText("Nuln Oil: on the shelf.")).toBeVisible();
  await expect(profile).toContainText("On the shelf");

  // From the paint to a mix, and from the mix's recipe to another paint.
  await profile.getByRole("button", { name: "View mix Gunmetal" }).click();
  const mixDetails = itemPage(/Gunmetal/);
  await expect(mixDetails).toBeVisible();
  await mixDetails.getByRole("button", { name: "View paint Leadbelcher" }).click();
  const leadbelcher = itemPage(/Leadbelcher/);
  await expect(leadbelcher).toContainText("Not on your shelf");
  // The colour comes from the built-in list, since it isn't on My paints.
  await expect(leadbelcher).toContainText("#969696");
  await expect(leadbelcher).toContainText("Approximate colour from the paint list");
  await leadbelcher.getByRole("button", { name: /I own it/ }).click();
  await expect(page.getByText("Leadbelcher added to My paints.")).toBeVisible();
  await expect(leadbelcher).toContainText("On the shelf");
  // Back retraces the steps: the mix, then the first paint.
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(itemPage(/Gunmetal/)).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(itemPage(/Nuln Oil/)).toBeVisible();
  await goBack();
  await openBrand("Citadel");
  await expect(page.locator(".paint-groups .paint-card", { hasText: "Leadbelcher" })).toBeVisible();
  // Put My paints back as the later tests expect it.
  await removePaint("Leadbelcher");
  await expect(page.locator(".undo-toast")).toContainText("Leadbelcher removed");
  // Any other change carries out a delete that's waiting for Undo.
  await setPaintStatus("Nuln Oil", "Running low");
  await expect(page.locator(".undo-toast")).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("the-colour-archive-paints") || "[]").map((paint: { name: string }) => paint.name))).not.toContain("Leadbelcher");
});

test("mix cards mark paints that aren't owned", async () => {
  await page.getByRole("link", { name: "Mixes" }).click();
  const gunmetal = card("Gunmetal");
  await expect(gunmetal.locator(".paint-line", { hasText: "Leadbelcher" }).locator(".missing-paint")).toBeVisible();
  await expect(gunmetal.locator(".paint-line", { hasText: "Nuln Oil" }).locator(".missing-paint")).toHaveCount(0);
});

test("choosing a paint from My paints in the mix form fills in its brand", async () => {
  await page.getByRole("button", { name: /New colour mix/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Paint brand").selectOption("Vallejo");
  await dialog.getByLabel("Paint name").fill("Kraken Ink");
  await expect(dialog.getByLabel("Paint brand")).toHaveValue("The Army Painter");
  // Your own paints are suggested first, then matches from the built-in list.
  const options = await dialog.locator("#paint-name-suggestions option").evaluateAll((items) => items.map((item) => ({ value: (item as HTMLOptionElement).value, label: (item as HTMLOptionElement).label })));
  expect(options.slice(0, 2)).toEqual([{ value: "Kraken Ink", label: "The Army Painter · on your shelf" }, { value: "Nuln Oil", label: "Citadel · on your shelf" }]);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Discard your changes?" }).getByRole("button", { name: "Discard" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

// ---------- Recipes ----------

test("a recipe is built from mixes and single paints", async () => {
  await page.getByRole("link", { name: "Recipes" }).click();
  await expect(page.getByText("Write down your first scheme")).toBeVisible();
  await page.getByRole("button", { name: /New recipe/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /Save recipe/ }).click();
  await expect(dialog.getByText("Give your recipe a name")).toBeVisible();
  await dialog.getByPlaceholder("e.g. Weathered bronze armour").fill("Blue power armour");
  await dialog.getByRole("button", { name: /Save recipe/ }).click();
  await expect(dialog.getByText("Add at least one step")).toBeVisible();

  await dialog.getByLabel("Step 1 colour").selectOption({ label: "Ultramarine armour" });
  await dialog.getByLabel("Step 2 paint name").fill("Nuln Oil");
  await dialog.getByLabel("Step 2 note").fill("Recesses only");
  await dialog.getByLabel("Step 3 colour").selectOption({ label: "Icy edge highlight" });
  await dialog.getByLabel("Step 3 technique").selectOption("Edge highlight");
  await dialog.getByRole("button", { name: /Save recipe/ }).click();
  await expect(dialog).toBeHidden();

  // The card shows the steps in order; its page shows each one in full.
  await expect(page.locator(".recipe-card", { hasText: "Blue power armour" }).locator(".card-line-meta")).toHaveText(["Base", "Shade", "Edge highlight"]);
  await page.getByRole("button", { name: "View Blue power armour" }).click();
  await expect(page).toHaveURL(/\/recipes\/[^/]+$/);
  const recipe = itemPage(/Blue power armour/);
  // The fourth step had no colour, so it was left out.
  await expect(recipe.locator(".recipe-step")).toHaveCount(3);
  await expect(recipe.locator(".step-role")).toHaveText(["Base", "Shade", "Edge highlight"]);
  await expect(recipe.locator(".recipe-step").nth(1)).toContainText("Recesses only");
  await expect(recipe.locator(".recipe-step").nth(1).locator(".missing-paint")).toHaveCount(0);
  await goBack();
  await expect(page).toHaveURL(/\/recipes$/);
});

test("steps can be reordered, and the recipe search finds paints", async () => {
  await page.getByRole("button", { name: "Edit Blue power armour" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Move step 2 up" }).click();
  await dialog.getByRole("button", { name: /Save changes/ }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator(".recipe-card .card-line-meta")).toHaveText(["Shade", "Base", "Edge highlight"]);
  await page.getByLabel("Search recipes").fill("icy edge");
  await expect(page.locator(".recipe-card")).toHaveCount(1);
  await page.getByLabel("Search recipes").fill("nothing like this");
  await expect(page.getByText("No recipes found")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).first().click();
});

test("a recipe step's mix opens its page, which lists where it's used", async () => {
  await page.getByRole("button", { name: "View Blue power armour" }).click();
  await itemPage(/Blue power armour/).getByRole("button", { name: "Ultramarine armour" }).click();
  const details = itemPage(/Ultramarine armour/);
  await expect(details.getByRole("list").last()).toContainText("Blue power armour");
  // Used in leads back to the recipe's page.
  await details.getByRole("link", { name: /Blue power armour/ }).click();
  await expect(itemPage(/Blue power armour/)).toBeVisible();
});

// ---------- Projects ----------

test("a project links recipes and mixes and keeps progress photos", async () => {
  await page.getByRole("link", { name: "Projects" }).click();
  await page.getByRole("button", { name: /New project/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByPlaceholder("e.g. Ultramarines strike force").fill("Blue company");
  await dialog.getByRole("checkbox", { name: /Blue power armour/ }).check();
  await dialog.getByRole("checkbox", { name: /Gunmetal/ }).check();
  await dialog.getByRole("button", { name: /Create project/ }).click();
  await expect(page).toHaveURL(/\/projects\/[\w-]+$/);
  await expect(page.locator("h1")).toContainText("Blue company");
  await expect(page.locator(".breadcrumb strong")).toHaveText("Blue company");
  await expect(page.locator(".recipe-card")).toContainText("Blue power armour");
  await expect(page.locator(".mix-chips")).toContainText("Gunmetal");
  await page.getByRole("button", { name: "View Gunmetal" }).click();
  await expect(itemPage(/Gunmetal/).getByRole("link", { name: /Blue company/ })).toBeVisible();
  await goBack();
  await expect(page.locator("h1")).toContainText("Blue company");

  await page.locator('.progress-section input[type="file"]').setInputFiles(TWO_TONE);
  const photo = page.getByRole("dialog");
  await photo.getByLabel("Caption").fill("Base coats done");
  await photo.getByRole("button", { name: /Save photo/ }).click();
  await expect(photo).toBeHidden();
  await expect(page.locator(".progress-photo")).toHaveCount(1);
  await expect(page.locator(".progress-photo figcaption")).toContainText("Base coats done");

  await page.getByRole("button", { name: "View photo: Base coats done" }).click();
  await expect(page.getByRole("dialog").getByRole("img", { name: "Base coats done" })).toBeVisible();
  await page.keyboard.press("Escape");
});

test("the project card shows its photo, and editing keeps the photos", async () => {
  await page.getByRole("button", { name: /Edit project/ }).click();
  await page.getByRole("dialog").getByPlaceholder("e.g. Ultramarines strike force").fill("Blue company, 2nd squad");
  await page.getByRole("dialog").getByRole("button", { name: /Save project/ }).click();
  await expect(page.locator("h1")).toContainText("2nd squad");
  await expect(page.locator(".progress-photo")).toHaveCount(1);
  await page.getByRole("link", { name: "All projects" }).click();
  const projectCard = page.locator(".project-card", { hasText: "2nd squad" });
  await expect(projectCard.locator("img")).toBeVisible();
  await expect(projectCard).toContainText("1 recipe · 1 mix");
});

test("several photos go in at once, reference images have their own place, and a cover can be pinned", async () => {
  await page.locator(".project-card", { hasText: "2nd squad" }).click();
  const progress = page.locator(".progress-section .progress-photo");
  const references = page.locator(".reference-section .progress-photo");

  // Three photos chosen together open one dialog; one is left out, the other two are saved.
  await page.locator('.progress-section input[type="file"]').setInputFiles([TWO_TONE, TWO_TONE, TWO_TONE]);
  const batch = page.getByRole("dialog", { name: "Add 3 photos" });
  await batch.getByLabel("Caption for photo 1").fill("Shading");
  await batch.getByRole("button", { name: "Leave out photo 3" }).click();
  await expect(page.getByRole("dialog", { name: "Add 2 photos" })).toBeVisible();
  await page.getByRole("button", { name: "Save 2 photos" }).click();
  await expect(page.getByText("2 photos added.")).toBeVisible();
  await expect(progress).toHaveCount(3);
  await expect(progress.nth(1).locator("figcaption")).toContainText("Shading");

  // Reference images are kept apart from the progress photos.
  await expect(page.getByRole("heading", { name: /Reference images/ })).toBeVisible();
  await page.locator('.reference-section input[type="file"]').setInputFiles(TWO_TONE);
  const reference = page.getByRole("dialog", { name: "Add a reference image" });
  await reference.getByLabel("Caption").fill("Box art");
  await reference.getByRole("button", { name: "Save reference" }).click();
  await expect(page.getByText("Reference image added.")).toBeVisible();
  await expect(references).toHaveCount(1);
  await expect(progress).toHaveCount(3);

  // With no cover chosen, one progress photo stands in at random, and says so.
  await expect(page.locator(".photo-section .is-cover")).toHaveCount(1);
  await expect(page.locator(".progress-section .is-cover .photo-cover-button")).toHaveText("Random cover");

  // Pinning the box art makes it the cover, here and on the projects list.
  await page.getByRole("button", { name: "Use Box art as the project's cover" }).click();
  await expect(page.getByText("Cover chosen.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Stop using Box art as the cover" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".reference-section .is-cover .photo-cover-button")).toHaveText("Cover");
  const boxArt = await references.first().locator("img").getAttribute("src");
  await page.getByRole("link", { name: "All projects" }).click();
  await expect(page.locator(".project-card", { hasText: "2nd squad" }).locator("img")).toHaveAttribute("src", boxArt!);
  expect(await page.evaluate(() => {
    const project = JSON.parse(localStorage.getItem("the-colour-archive-projects") || "[]")[0];
    return project.coverPhotoId === project.references[0].id;
  })).toBe(true);

  // Unpinning goes back to a random progress photo.
  await page.locator(".project-card", { hasText: "2nd squad" }).click();
  await page.getByRole("button", { name: "Stop using Box art as the cover" }).click();
  await expect(page.getByText("Cover unpinned.")).toBeVisible();
  await expect(page.locator(".progress-section .is-cover .photo-cover-button")).toHaveText("Random cover");
  await page.getByRole("link", { name: "All projects" }).click();
});

test("a backup includes recipes, projects with photos and references, and paints", async () => {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  const data = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
  expect(data.version).toBe(2);
  expect(data.recipes).toHaveLength(1);
  expect(data.projects[0].photos[0]).toMatchObject({ caption: "Base coats done", image: expect.stringMatching(/^data:image\/jpeg;base64,/) });
  expect(data.projects[0].photos).toHaveLength(3);
  expect(data.projects[0].references[0]).toMatchObject({ caption: "Box art", image: expect.stringMatching(/^data:image\/jpeg;base64,/) });
  expect(data.paints.map((paint: { name: string }) => paint.name).sort()).toEqual(["Kraken Ink", "Nuln Oil"]);
  expect(data.mixes.find((mix: { name: string }) => mix.name === "Gunmetal").favorite).toBe(true);
});

test("deleting a photo and then the project can each be undone", async () => {
  await page.locator(".project-card", { hasText: "2nd squad" }).click();
  const progress = page.locator(".progress-section .progress-photo");
  await page.getByRole("button", { name: "Remove photo Base coats done" }).click();
  await expect(progress).toHaveCount(2);
  await page.locator(".undo-toast").getByRole("button", { name: "Undo" }).click();
  await expect(progress).toHaveCount(3);
  await page.getByRole("button", { name: "Remove photo Base coats done" }).click();
  await finishDelete(page, "Photo “Base coats done” removed.");
  await expect(progress).toHaveCount(2);
  // Reference images are removed the same way.
  await page.getByRole("button", { name: "Remove reference image Box art" }).click();
  await finishDelete(page, "Reference image “Box art” removed.");
  await expect(page.locator(".reference-section .progress-photo")).toHaveCount(0);

  await page.getByRole("button", { name: /Delete/ }).first().click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByText("Start your first project")).toBeVisible();
  await page.locator(".undo-toast").getByRole("button", { name: "Undo" }).click();
  await page.locator(".project-card", { hasText: "2nd squad" }).click();
  await page.getByRole("button", { name: /Delete/ }).first().click();
  await finishDelete(page, "“Blue company, 2nd squad” deleted.");
  await expect(page.getByText("Start your first project")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("the-colour-archive-projects"))).toBe("[]");
});

test("deleting a mix used by a recipe leaves a marked gap", async () => {
  await page.getByRole("link", { name: "Mixes" }).click();
  await card("Icy edge highlight").getByRole("button", { name: "Delete Icy edge highlight" }).click();
  await page.getByRole("link", { name: "Recipes" }).click();
  await expect(page.locator(".recipe-card .card-line").nth(2)).toContainText("A mix that was deleted");
  await finishDelete(page, "“Icy edge highlight” deleted.");
});

// ---------- Select mode ----------

test("several mixes can be selected and deleted together, after one confirmation", async () => {
  await page.getByRole("link", { name: "Mixes" }).click();
  // Counted from storage, not the screen, so the count can't be taken before the cards appear.
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem("the-colour-archive-mixes") || "[]").length as number);
  await expect(titles()).toHaveCount(before);
  await page.getByRole("button", { name: "Select", exact: true }).click();
  // In select mode, a click on the card picks it instead of opening its details.
  await card("Old parchment").locator(".paint-line").first().click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Select Dead grass tufts" }).check();
  const bar = page.getByRole("region", { name: "Selection" });
  await expect(bar).toContainText("2 mixes selected");
  // The card's own buttons are hidden while selecting.
  await expect(page.getByRole("button", { name: "Delete Old parchment" })).toHaveCount(0);

  await bar.getByRole("button", { name: "Delete" }).click();
  const confirm = page.getByRole("dialog", { name: "Delete 2 mixes?" });
  await expect(confirm).toContainText("Old parchment");
  await confirm.getByRole("button", { name: "Delete 2 mixes" }).click();
  await expect(page.getByText("2 mixes removed from your archive.")).toBeVisible();
  await expect(titles()).toHaveCount(before - 2);
  await expect(bar).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("the-colour-archive-mixes") || "[]").map((mix: { name: string }) => mix.name));
  expect(saved).not.toContain("Old parchment");
  expect(saved).not.toContain("Dead grass tufts");
});

test("Select all only picks what the filters show, and Escape leaves select mode", async () => {
  await page.getByRole("group", { name: "Filter by colour family" }).getByRole("button", { name: /Blues/ }).click();
  const shown = await titles().count();
  await page.getByRole("button", { name: "Select", exact: true }).click();
  const bar = page.getByRole("region", { name: "Selection" });
  await bar.getByRole("button", { name: `Select all ${shown}` }).click();
  await expect(bar).toContainText(`${shown} mixes selected`);
  await expect(bar.getByRole("button", { name: "Select none" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(bar).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Edit Ultramarine armour/ })).toBeVisible();
  await page.getByRole("group", { name: "Filter by colour family" }).getByRole("button", { name: "All colours" }).click();
});

test("several paints can be removed from My paints together", async () => {
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "My paints" }).click();
  for (const name of ["Greenskin", "Army Green"]) await page.getByRole("button", { name: `I own ${name}` }).click();
  await openBrand("The Army Painter");
  await expect(page.locator(".paint-groups .paint-card")).toHaveCount(3);
  await page.getByRole("button", { name: "Select", exact: true }).click();
  // In select mode a card picks its paint, and shows it's picked.
  await page.locator(".paint-groups .paint-card", { hasText: "Greenskin" }).click();
  await page.getByRole("button", { name: "Select Army Green" }).click();
  await expect(page.getByRole("button", { name: "Select Army Green" })).toHaveAttribute("aria-pressed", "true");
  const bar = page.getByRole("region", { name: "Selection" });
  await expect(bar).toContainText("2 paints selected");
  await bar.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Remove 2 paints" }).click();
  await expect(page.getByText("2 paints removed from My paints.")).toBeVisible();
  await expect(page.locator(".paint-groups .paint-card")).toHaveCount(1);
  await expect(page.locator(".paint-groups")).not.toContainText("Greenskin");
});

test("the My paints tabs have no scrollbar", async () => {
  const tabs = page.getByRole("navigation", { name: "Paints" });
  expect(await tabs.evaluate((element) => getComputedStyle(element).overflowX)).toBe("visible");
});

// ---------- Theme ----------

test("the theme menu picks Workbench, Lamplight or Atelier, and each keeps its light or dark mode", async () => {
  const look = () => page.evaluate(() => document.documentElement.dataset.look ?? "workbench");
  const mode = () => page.evaluate(() => document.documentElement.dataset.theme ?? "system");
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const themeButton = page.getByRole("button", { name: /^Theme:/ });
  const modeButton = page.getByRole("button", { name: /^Light or dark:/ });
  const menu = page.getByRole("menu", { name: "Theme" });
  const pick = async (name: string) => {
    await themeButton.click();
    await expect(menu.getByRole("menuitemradio")).toHaveCount(3);
    await menu.getByRole("menuitemradio", { name: new RegExp(`^${name}`) }).click();
    await expect(menu).toHaveCount(0);
  };
  expect(await look()).toBe("workbench");
  expect(await mode()).toBe("system");
  await expect(themeButton).toHaveAccessibleName(/Workbench/);

  // The mode button cycles device, light and dark for whichever theme is chosen.
  await modeButton.click();
  expect(await mode()).toBe("light");
  expect(await background()).toBe("rgb(235, 236, 232)");
  await modeButton.click();
  expect(await mode()).toBe("dark");
  expect(await background()).toBe("rgb(21, 26, 24)");

  await pick("Lamplight");
  expect(await look()).toBe("lamplight");
  expect(await mode()).toBe("dark");
  expect(await background()).toBe("rgb(22, 21, 26)");
  await expect(page.locator("link[data-theme-fonts=lamplight]")).toHaveCount(1);
  await page.reload();
  expect(await look()).toBe("lamplight");
  expect(await background()).toBe("rgb(22, 21, 26)");
  await expect(themeButton).toHaveAccessibleName(/Lamplight/);
  // Loaded once, before the page painted, not again by the app.
  await expect(page.locator("link[data-theme-fonts=lamplight]")).toHaveCount(1);

  await pick("Atelier");
  expect(await background()).toBe("rgb(26, 21, 19)");
  await modeButton.click();
  expect(await mode()).toBe("system");
  await modeButton.click();
  expect(await mode()).toBe("light");
  expect(await background()).toBe("rgb(245, 240, 230)");
  expect(await page.evaluate(() => getComputedStyle(document.querySelector("h1")!).textTransform)).toBe("none");

  await pick("Lamplight");
  expect(await background()).toBe("rgb(238, 235, 228)");

  await pick("Workbench");
  expect(await look()).toBe("workbench");
  expect(await background()).toBe("rgb(235, 236, 232)");
  await modeButton.click();
  await modeButton.click();
  expect(await mode()).toBe("system");
  expect(await page.evaluate(() => [localStorage.getItem("the-colour-archive-look"), localStorage.getItem("the-colour-archive-theme")])).toEqual([null, null]);
});

test("the theme menu works from the keyboard", async () => {
  const button = page.getByRole("button", { name: /^Theme:/ });
  const menu = page.getByRole("menu", { name: "Theme" });
  await button.focus();
  await page.keyboard.press("Enter");
  // Opens on the current theme, marked as chosen.
  await expect(menu.getByRole("menuitemradio", { name: /^Workbench/ })).toBeFocused();
  await expect(menu.getByRole("menuitemradio", { name: /^Workbench/ })).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("ArrowUp");
  await expect(menu.getByRole("menuitemradio", { name: /^Atelier/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(button).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.dataset.look ?? "workbench")).toBe("workbench");

  await page.keyboard.press("Enter");
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => document.documentElement.dataset.look)).toBe("lamplight");
  await expect(button).toBeFocused();

  // A click elsewhere closes it without changing anything.
  await button.click();
  await page.locator("h1").click();
  await expect(menu).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.dataset.look)).toBe("lamplight");
  await button.click();
  await menu.getByRole("menuitemradio", { name: /^Workbench/ }).click();
});

test("following the device picks each theme's light or dark version, and a chosen mode wins", async ({ browser, baseURL }) => {
  const dark = await browser.newContext({ baseURL, colorScheme: "dark" });
  const darkPage = await dark.newPage();
  const background = () => darkPage.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await darkPage.goto("/");
  expect(await background()).toBe("rgb(21, 26, 24)");
  await darkPage.evaluate(() => localStorage.setItem("the-colour-archive-look", "atelier"));
  await darkPage.reload();
  expect(await background()).toBe("rgb(26, 21, 19)");
  await darkPage.evaluate(() => localStorage.setItem("the-colour-archive-theme", "light"));
  await darkPage.reload();
  expect(await background()).toBe("rgb(245, 240, 230)");
  await dark.close();
});

test("each paint is a colour circle with its name inside, no card behind it, and a dot for its status", async () => {
  await openBrand("Citadel");
  const cards = page.locator(".paint-groups .paint-card");
  await expect(cards.first()).toBeVisible();
  const statusColors = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const rgb = (value: string) => { const probe = document.createElement("i"); probe.style.color = value; document.body.append(probe); const color = getComputedStyle(probe).color; probe.remove(); return color; };
    return { have: rgb(root.getPropertyValue("--status-have")), low: rgb(root.getPropertyValue("--status-low")), want: rgb(root.getPropertyValue("--status-want")) };
  });
  // Start from the wishlist, so the dot is seen to change below.
  await setPaintStatus("Nuln Oil", "Wishlist");
  const stored = await page.evaluate(() => Object.fromEntries((JSON.parse(localStorage.getItem("the-colour-archive-paints") || "[]") as { name: string; status: string }[]).map((paint) => [paint.name, paint.status])));
  const looks = await cards.evaluateAll((elements) => elements.map((card) => {
    const circle = card.querySelector(".paint-circle") as HTMLElement;
    const style = getComputedStyle(circle);
    const dot = card.querySelector(".paint-status-dot") as HTMLElement | null;
    return {
      name: (card.querySelector(".paint-circle-name") as HTMLElement).textContent ?? "",
      radius: style.borderRadius, text: style.color, cardBackground: getComputedStyle(card).backgroundColor,
      dot: dot ? getComputedStyle(dot).backgroundColor : null,
      extra: card.querySelectorAll("select, small, .paint-row-actions").length,
    };
  }));
  for (const look of looks) {
    expect(look.radius, look.name).toBe("50%");
    expect(["rgb(0, 0, 0)", "rgb(255, 255, 255)"], look.name).toContain(look.text);
    expect(look.cardBackground, `${look.name}: no card behind the circle`).toBe("rgba(0, 0, 0, 0)");
    expect(look.dot, `${look.name}: the dot shows its status`).toBe(statusColors[stored[look.name] as "have" | "low" | "want"]);
    expect(look.extra, `${look.name}: only the colour, the name and the status`).toBe(0);
  }
  // Changing the status changes the dot: blue for the wishlist, then green on the shelf.
  const nulnDot = page.locator(".paint-card", { hasText: "Nuln Oil" }).locator(".paint-status-dot");
  await expect(nulnDot).toHaveCSS("background-color", statusColors.want);
  await setPaintStatus("Nuln Oil", "On the shelf");
  await expect(nulnDot).toHaveCSS("background-color", statusColors.have);
  // Pressing a card opens the paint's page.
  await cards.first().click();
  await expect(page).toHaveURL(/\/paints\/paint\?/);
  await expect(page.locator(".item-view")).toBeVisible();
  await goBack();
});

// ---------- Phones ----------

test("on a phone, the bottom tabs reach every page without sideways scrolling", async () => {
  await page.setViewportSize({ width: 360, height: 760 });
  const tabs = page.getByRole("navigation", { name: "Main" });
  for (const [name, url] of [["Collections", /\/collections$/], ["Recipes", /\/recipes$/], ["Projects", /\/projects$/], ["My paints", /\/paints$/], ["Mixes", /\/mixes$/], ["Home", /\/$/]] as const) {
    await tabs.getByRole("link", { name }).click();
    await expect(page).toHaveURL(url);
    // Six tabs share the width: every label is shown whole.
    expect(await tabs.getByRole("link", { name }).locator(".nav-label").evaluate((label) => label.scrollWidth <= label.clientWidth), name).toBe(true);
    // Polled, because the page slides over for 0.28 s when the window narrows and the sidebar hides.
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), { message: name }).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
});
