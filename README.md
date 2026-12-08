# The Colour Archive

A personal archive for miniature paint mixes. Record the paints and drop ratios behind each colour, attach a photo of the result, pick the exact swatch from that photo, group mixes into collections, and share them with a link. Build whole paint schemes as step-by-step recipes, follow models and armies as projects with progress photos and reference images, and keep a list of the paints you own so the app can tell you what to buy.

The home page puts it all on one desk: the project you were working on, your latest colours, recipes, collections and what's running low. It comes in three looks (Workbench, Lamplight and Atelier), each in light and dark.

It works straight away in the browser with no account, and can be installed as an app that opens offline. Sign in to sync your archive to the cloud and use it on any device. To look around first, the welcome page loads a sample archive in one click.

## Latest updates

### December 2026: One card shape, less text, and a quick page fade

- **Every card the same size:** mixes, collections, recipes, projects and brands now share one card. Each has a picture band, the name with a count, three detail lines and a footer with notes and a date, so cards line up on every page.
  - **Collections** list their mixes, with each mix's colour, brand and paint count.
  - **Recipes** show their colours and their first steps. Click one to open the whole recipe, where **Duplicate**, **Edit** and **Delete** also live.
  - **Projects** list their recipes and mixes, with the number of photos.
  - **Brands** show how many paints are on the shelf, running low or on the wishlist, and how many your mixes and recipes use.
- **Titles say what things are:** taglines, page subtitles and the footer are gone. What's left is facts: counts, dates, notes, instructions and warnings.
- **A quick page fade:** changing page fades the content in over 120ms while the rail and top bar stay still. Reduced motion turns it off.
- **Better search and link previews:** a fuller page title and description, plus tags so shared links show a proper title and summary.

No database changes are needed.

### December 2026: Photos in batches, reference images, and a cover for each project

- **Several photos at once:** on a project's page, choose, drop or paste a handful of progress photos together. They open in one window where each gets its own optional caption, and any you change your mind about can be left out before saving.
- **Reference images:** each project now has a **Reference images** section for the look you're aiming for: box art, a model you admire, a colour scheme. It works like the progress photos, with up to 12 of each.
- **Pick the project's cover:** the pin on any photo or reference image makes it the picture that stands for the project on the projects list and the home page. With nothing pinned, one of the progress photos is picked at random (and labelled **Random cover**), so the project still has a face.
- **A sample with real photos:** the sample archive is now a painted *Nemesis: Lockdown* set (the Carnomorph aliens, their Queen and the crew), with photos of the finished models and mixes and recipes taken from their colours.
- **New screenshots:** every screenshot below is retaken from that sample, including a project with a reference image and the window for adding several photos at once. *Match a colour* is shown picking a colour from a photo of the Queen.

Signed-in users need two new columns on the projects table. To add them, run [`supabase/schema.sql`](supabase/schema.sql) again (see [Connecting Supabase](#connecting-supabase-for-accounts-sync-and-short-links)). Until then, everything else keeps working, and adding a reference image or pinning a cover says the database needs updating.

### December 2026: A home page, three themes, and paints you can see

- **A home page of tiles:** `/` is now a dashboard. A large tile picks up the project or recipe you worked on last, with its newest photo and a button to carry on. Around it are tiles for your latest mix colours, projects, recipes, collections, and My paints with the shopping list. The mixes have moved to `/mixes`.
- **A slim navigation rail:** the wide sidebar is now a narrow rail with a label under each icon, plus a new **Home** item, so pages get more room. Phones have six bottom tabs.
- **A first visit with something to see:** an empty archive opens on three tiles: start a mix, import a backup, or **try the sample archive**, which loads in one click.
- **Three themes, each light or dark:** alongside Workbench there are now **Lamplight** (gold leaf and blood red, Cinzel capitals) and **Atelier** (parchment, oxblood and brass, Cormorant Garamond). The theme button picks the look and the button beside it picks device, light or dark.
- **Paints as colour circles:** on a brand's page each paint is a circle of its colour with its name inside, in black or white for contrast, and a dot for its status (green on the shelf, yellow running low, blue wishlist). Pressing one opens its profile, which now also has **Remove**.
- **A new sample archive:** [`sample-archive.json`](sample-archive.json) is a whole hobby desk: an undead legion, elven rangers, a desert tank and a painted bust, with 18 mixes, 4 recipes, 3 projects with photos and 30 real paints.
- **Sign-in by password only, for now:** signing in with an emailed link is switched off. The code is kept and one setting turns it back on.

No database changes are needed.

### December 2026: Undo, search everything, duplicate, and no more lost typing

- **Undo instead of "Are you sure?":** deleting a mix, collection, recipe, project, progress photo or paint happens straight away, with an **Undo** button at the bottom of the screen for 7 seconds (or press Ctrl+Z). Deleting several things at once in select mode still asks first.
- **Search everything:** press Ctrl+K (⌘K on a Mac) or `/`, or use the search button in the top bar, to find mixes, paints, recipes, projects, collections and pages from anywhere, and jump straight to the one you want.
- **No more lost typing:** closing a mix, recipe, paint, project or collection form with unsaved changes (Escape, a click outside, the X or Cancel) asks **Discard your changes?** first, with **Keep editing** as the default. A form you haven't changed still closes straight away.
- **Duplicate:** a mix's details and each recipe have a **Duplicate** button, which opens the form filled in from a copy ("Mossy stone (copy)") so you can save a variation without retyping it.
- **Photos without the file picker:** paste a screenshot or drop a photo onto the mix form, or anywhere on a project's page. On phones and tablets, **Take a photo** opens the camera directly.
- **Pages remember where you were:** a page keeps its search, filters and scroll position when you open something and come back, for as long as the tab is open. Sort choices are kept for good.
- **Recently used:** a new sort option for mixes, and for a brand's paints, that puts first the ones you last opened, edited, starred or changed. This is remembered on each device.

No database changes are needed.

### December 2026: Remember me, and a Supabase project that stays awake

- **Remember me on sign-in:** the password sign-in now has a **Remember me** box, ticked by default. Untick it on a shared or borrowed device, and you are signed out as soon as you close the tab or the app. Sign-ins by emailed link (since switched off) were always remembered, because the link opens in a new tab.
- **Keep-alive for the free Supabase plan:** a GitHub Actions workflow runs one harmless database query at 05:00 Athens time every 3 days, so the project is never paused for inactivity and sign-in and sync keep working. It uses only the publishable key, and it accepts the secrets even with stray quotes, spaces or a missing `https://`. To set it up in your own copy, see [Keeping a free Supabase project awake](#keeping-a-free-supabase-project-awake).

No database changes are needed.

### November 2026: My paints, by brand and range

- **Brand cards:** My paints now opens on one card per brand, showing that brand's logo. Open a card to see its paints, with the brand name as the page title.
- **Grouped by range:** a brand's paints are grouped into their ranges, such as Warpaints Fanatic, Base or Layer. Each group uses the range you chose for the paint, or else the built-in list's best guess.
- **Brand and range menus:** the paint form picks the brand and the range from menus instead of text boxes. Choosing a range switches to that version's colour when a paint comes in several. When you edit a paint, its range is already selected.
- **Your own ranges:** if a range is too new for the built-in list, choose **Add a new range…** and type it in. It is offered again for that brand's other paints. You can delete a range you added from its group or from the paint form, and its paints stay on your list without a range.
- **Paint colours filled in for you:** a built-in list of 3,768 paints from six brands suggests names as you type and fills in each paint's swatch.
- **Paint profiles:** click any paint to see its colour, brand and range, and every mix, recipe, collection and project that uses it.

Signed-in users need the paints' new `range` column. To add it, run [`supabase/schema.sql`](supabase/schema.sql) again (see [Connecting Supabase](#connecting-supabase-for-accounts-sync-and-short-links)).

## Screenshots

![The home page: the project you worked on last with its newest photo, My paints with the shopping list, and tiles for mixes and projects](docs/screenshots/home.jpg)

| | |
|---|---|
| ![The welcome page: start a mix, try the sample archive, or import a backup](docs/screenshots/welcome.jpg) | ![Mixes: summary cards, search, colour-family filters and the mix cards](docs/screenshots/mixes.jpg) |
| **First visit** — start a mix, load the sample archive in one click, or import a backup | **Mixes** — search, filter by colour family or paint, sort, and star favourites |
| ![A mix's details: the paints and drops, notes, and where the mix is used](docs/screenshots/mix-details.jpg) | ![Match a colour: a colour sampled from a reference photo, with the closest mixes ranked by CIEDE2000](docs/screenshots/match-a-colour.jpg) |
| **Mix details** — the full recipe, notes, and every collection, recipe and project that uses it | **Match a colour** — sample a reference photo and see your closest mixes, ranked by how alike they look |
| ![Collections: each card shows the colours of the mixes inside](docs/screenshots/collections.jpg) | ![Recipes: step-by-step paint schemes from primer to varnish](docs/screenshots/recipes.jpg) |
| **Collections** — mixes grouped for an army, a scheme or a commission | **Recipes** — whole schemes, step by step, using mixes or single paints |
| ![A project with a progress photo, labelled as the random cover, and a reference image below](docs/screenshots/project.jpg) | ![Adding three photos at once, each with its own caption](docs/screenshots/add-photos.jpg) |
| **Projects** — progress photos and reference images, with any of them pinned as the cover | **Several photos at once** — each with its own caption, and any can be left out |
| ![A brand's paints as colour circles, grouped by range, each with a status dot](docs/screenshots/paints.jpg) | ![The shopping list: paints running low, on the wishlist, or missing from the shelf](docs/screenshots/shopping-list.jpg) |
| **My paints** — each paint as its colour, grouped by range, with a dot for its status | **Shopping list** — worked out from My paints and the paints your mixes need |
| ![The home page in Workbench's dark mode](docs/screenshots/theme-workbench-dark.jpg) | ![The home page in the Lamplight theme, dark](docs/screenshots/theme-lamplight.jpg) |
| **Workbench at night** — dark mode follows the device, or set it yourself | **Lamplight** — gold leaf and blood red under a desk lamp (shown dark) |
| ![The home page in the Atelier theme, light](docs/screenshots/theme-atelier.jpg) | |
| **Atelier** — parchment, oxblood and brass (shown light) | |

On a phone, the sections become bottom tabs:

<p>
  <img src="docs/screenshots/phone-home.jpg" alt="The home page on a phone" width="260">
  <img src="docs/screenshots/phone-recipes.jpg" alt="Recipes on a phone" width="260">
  <img src="docs/screenshots/phone-paints.jpg" alt="A brand's paints as colour circles on a phone" width="260">
</p>

The screenshots use [`sample-archive.json`](sample-archive.json): open the app with an empty archive and choose **Load the sample**, or import the file from the top bar, to see the same desk.

## Features

### Home

- **A tile for each part of the archive:** the home page (`/`) shows your latest mix colours as a mosaic (click one to open the mix), your projects by their newest photo, recipes as bars of their step colours, collections as fans of their mixes, and My paints with what's running low, on the wishlist or missing, linked straight to the shopping list. Each tile leads to its full page.
- **Pick up where you left off:** a large tile with the project or recipe you worked on last (opened, edited, or given a photo), its newest photo or colours, and a button to carry on. The next few things you used are one click away beneath it.
- **A first visit that shows what the app does:** an empty archive opens on three tiles: start your first mix, import a backup, or **try the sample archive**, which loads [`sample-archive.json`](sample-archive.json) in one click.

### Mixes and collections

- **Mix records:** a name, a swatch colour, a list of paints (name, brand and number of drops) and notes for each mix.
- **Photo colour sampling:** attach a photo of a painted model and click or drag on it to pick the swatch colour. A magnifier helps you aim, and you can also move the picker with the arrow keys and press Enter. A photo can be chosen, pasted or dropped onto the form, and on phones **Take a photo** opens the camera. Photos are scaled down to 1200 px and compressed to JPEG before they are saved.
- **Collections:** group mixes into named collections (e.g. "Woodland bases"). Collections have their own tab: each card shows the colours inside, and opens a page where you can share the collection, change its mixes or delete it. Deleting a collection leaves its mixes in the archive.
- **Search, filters and sorting:** search across mix names, notes, paint names and brands. Filter by colour family (reds, blues, browns, greys and so on), by a paint the mix uses, or to favourites only. Sort by newest, recently used, oldest, name, or round the colour wheel. Searches and filters are kept while the tab is open, so they're still there when you come back to a page; the sort is kept for good.
- **Favourites:** star the mixes you use most. Starred mixes always sit at the top.
- **Duplicate:** start a new mix from a copy of another, paints and photo included, from the mix's details.
- **Undo:** deleting a mix, collection, recipe, project, photo or paint can be undone for 7 seconds, with the **Undo** button or Ctrl+Z. Bulk deletes in select mode ask first instead.
- **Unsaved changes are safe:** closing any form you've changed asks before throwing the changes away.
- **Search everything:** Ctrl+K (⌘K), `/` or the top bar's search button finds mixes, paints, recipes, projects, collections and pages from anywhere. Arrow keys move through the results and Enter opens one.
- **Match a colour:** pick a colour from a reference photo, or choose one, and see your six closest mixes. Closeness is measured with CIEDE2000, which tracks how alike two colours look to the eye rather than how close their numbers are.
- **Real addresses:** every page has its own address (`/mixes`, `/collections`, `/collections/:id`, `/recipes`, `/projects/:id`, `/paints`, `/profile` and so on). You can bookmark them, and the browser's Back and Forward buttons work. Each page returns to where you'd scrolled.

### Recipes, projects and My paints

- **Recipes:** a whole paint scheme in order: primer, base, wash, shade, layer, highlight, glaze and so on. Each step uses a saved mix or a single paint, with an optional note. Steps can be reordered, and a recipe can be duplicated to start a variation.
- **Projects:** a model or an army. Link the recipes and mixes it uses, and keep up to 12 progress photos and 12 reference images (the look you're aiming for), each with an optional caption. Add several at once by choosing them, pasting them anywhere on the project's page, or dropping them on a section; on a phone, the camera works too. Pin any photo or reference image as the project's cover; with none pinned, a progress photo is picked at random.
- **My paints:** the paints you own, with one card per brand showing the brand's logo. Open a card to see that brand's paints, with the brand as the page title, grouped by range (Warpaints Fanatic, Base, Layer and so on): the range chosen in the paint form, or the built-in paint list's best guess; searching and status filters look across every brand. Each paint is a circle of its colour with its name inside, in black or white, whichever reads better, and a dot on its edge for its status: green on the shelf, yellow running low, blue on the wishlist. Pressing it opens the paint's profile, where its status (on the shelf, running low or wishlist) is set and it can be edited or removed (with Undo). Within a brand, paints can be sorted by name or by the ones you used last. In the paint form, the brand and range are chosen from menus; choosing a range switches to that version's colour when a paint comes in several. A brand or range the list doesn't have yet (such as a new release) can be typed in, and a range you add is offered again for that brand's other paints. A range you added can be deleted from its group on the brand's page or from the paint form; its paints stay, without the range. One click adds the paints your mixes already use. Paint names autocomplete in the mix form and fill in the brand.
- **Paint profiles:** click a paint on My paints, the shopping list, a mix or a recipe to see its colour, brand and range, and every mix (with drops), recipe, collection and project that uses it. From there, change its status, edit or remove it, or add a paint you don't own yet.
- **Paint colours filled in for you:** start typing a paint name and the app suggests matches from a built-in list of 3,768 paints from The Army Painter, Citadel, Vallejo, AK Interactive, Scale75 and Pro Acryl, each with its swatch. Picking one, or typing an exact name for the chosen brand, fills in the colour. The colours come from the community-made [miniature-paints](https://github.com/Arcturus5404/miniature-paints) list (MIT); no brand publishes official colour values, so they are approximate and you can always change them. Paints the list doesn't have yet, such as new releases, work as before: you pick the colour yourself.
- **Not owned:** once My paints has something on it, mixes and recipes mark any paint you don't own.
- **Shopping list:** paints running low, wishlist paints, and paints your mixes need that aren't on your shelf. **Bought** moves a paint onto the shelf, and **Copy list** copies it as plain text for a note or a message.

### Install as an app

- On a phone, use **Add to Home Screen**. On a desktop, use the install icon in the address bar. The app then opens in its own window with its own icon.
- A service worker keeps the app's files, so it opens without a connection. Signed out, the archive lives in the browser, so everything works offline. Signed in, the account needs a connection to load.
- Releases arrive straight away: pages are fetched from the network first, and the cached copy is only used offline.

### Accounts and sync (optional)

- **Sign in with email and password.** Includes account creation with email confirmation and password reset. (Signing in with a one-time emailed link is built but switched off for now; `EMAIL_LINK_SIGN_IN` in `SignInDialog.tsx` turns it back on.)
- **Remember me:** ticked by default, so you stay signed in. Untick it when signing in with a password on a shared device, and you are signed out when you close the tab or the app (the session is kept in `sessionStorage` instead of `localStorage`).
- **Cloud sync:** when signed in, mixes, collections and photos are saved to [Supabase](https://supabase.com/) and appear on every device. Photos are stored in a private bucket.
- **Moving a browser archive:** the first time you sign in, the app offers to move the mixes already saved in that browser into your account.
- **Profile page:** display name, member-since date, archive statistics, your latest colours, password management, backup export and sign-out.
- **Signed out:** everything works as before, saved in the browser only.

### Sharing

Share a single mix or a whole collection. The share dialog shows a preview, a **Copy** button and, where the device supports it, the system share sheet.

| Link | When | What it holds |
|---|---|---|
| `/s/Ab3xK9q2` | Signed in | A short code for a snapshot saved in Supabase. Photos are included. Later edits don't change the snapshot. |
| `/#s=…` | Signed out, or if a short link can't be created | The recipe itself, compressed (deflate + base64url) into the link. Works with no account or server. |
| `/#share=…` | Older links | The original uncompressed format. Still opens. |

Whoever opens a link can save the recipe to their own archive. Shared photos are embedded in their copy, so it keeps working even if the original share is removed.

### Backup and restore

- **Export** downloads the whole archive (mixes, collections, recipes, projects, paints and every photo) as a JSON file. For signed-in users, photos are embedded in the file. Backups made before recipes existed still import.
- **Import** either adds a backup to your archive, skipping mixes you already have, or replaces your archive with it. Importing the same backup twice doesn't create duplicates.
- **Sample archive:** [`sample-archive.json`](sample-archive.json) is a painted set of miniatures from the board game *Nemesis: Lockdown*: the Carnomorph aliens (adults, brutes, the swarm and their Queen) and the six crew members, with real photos of the finished models. It has 18 mixes (3 of them favourites) taken from the colours on the models, 4 collections, 4 recipes, 5 projects with 11 progress photos and a reference image (one project has a pinned cover; the rest pick one at random), and 32 paints across three brands with their ranges, some running low or on the wishlist. Two paints used in mixes aren't on the shelf, so every part of the shopping list fills in. Every paint and colour comes from the built-in paint list. The browser tests use their own fixed data in `e2e/fixtures/`, so the sample can change without breaking them.

### Design

- **Three themes, each light or dark:**
  - **Workbench** (the default): the hobby desk itself. A cutting-mat green navigation rail with its grid, primer-grey surfaces and a paint-pot-cap yellow, with Barlow Condensed, Barlow and Space Mono. Dark is "the workbench at night", with charcoal-green surfaces and the same yellow.
  - **Lamplight:** painting under a desk lamp. Gold-leaf buttons, a blood-red accent, a warm glow at the top of the page and Cinzel capitals for headings, with Alegreya Sans and IBM Plex Mono. Light is pale stone beside a charcoal rail; dark is charcoal surfaces that make mix colours glow.
  - **Atelier:** display painting as fine art. An oxblood rail and buttons, brass details and Cormorant Garamond headings, with Karla and IBM Plex Mono. Light is a parchment page; dark is warm umber with the oxblood lifted to a rose.
- **Two buttons in the top bar:** the theme menu picks Workbench, Lamplight or Atelier (each with a colour preview, and arrow keys work), and the button beside it switches that theme between your device setting, light and dark. Both choices are remembered. Lamplight and Atelier fonts download only when one is picked or the menu is opened, so Workbench users never load them. A tiny script (`public/theme.js`) applies the saved theme and mode before the first paint, so the page never flashes the wrong one.
- Colours are defined as CSS custom properties: Workbench (light and dark) in `src/styles/tokens/workbench.css`, and Lamplight and Atelier (each light and dark) in `src/styles/themes/`.
- **Accessible:** text meets WCAG AA contrast in every theme, including paint names written on their own colour (black or white, whichever reads better). Controls have visible focus states, and hover and enter animations respect `prefers-reduced-motion`.
- **Dialogs work from the keyboard:**
  - focus moves into a dialog when it opens, and Tab stays inside it;
  - Escape closes only the top dialog;
  - focus returns to the button that opened the dialog.
- Responsive from phone to desktop: bottom tabs on phones (Home, Mixes, Collections, Recipes, Projects, My paints), an icon rail on tablets, and on desktops a slim rail with a label under each icon, which leaves the page the width a full sidebar would take.

## Tech stack

- [React 18](https://react.dev/) with [TypeScript](https://www.typescriptlang.org/) (strict), built with [Vite 6](https://vite.dev/)
- [React Router 7](https://reactrouter.com/) for addresses: `/` (home), `/mixes`, `/collections`, `/collections/:id`, `/recipes`, `/projects`, `/projects/:id`, `/paints`, `/paints/shopping`, `/profile`, `/s/:code`
- A web app manifest and a hand-written service worker (`public/sw.js`) for installing and offline use
- [Supabase](https://supabase.com/): Auth, Postgres with row-level security, and Storage
- Hand-written CSS with custom properties (`src/styles/`), and [Lucide](https://lucide.dev/) icons
- [Vitest](https://vitest.dev/) unit tests, [Playwright](https://playwright.dev/) browser tests, [ESLint](https://eslint.org/) with the React Hooks rules
- Deployed on [Netlify](https://www.netlify.com/)

## Getting started

You need [Node.js](https://nodejs.org/) 20 or later.

```bash
npm install
npm run dev         # start the dev server at http://localhost:5173
npm run build       # type-check, then build to dist/
npm run preview     # serve the production build locally
```

Without any configuration the app runs in browser-only mode: everything works except signing in and short links.

### Connecting Supabase (for accounts, sync and short links)

1. Create a free project at [supabase.com](https://supabase.com/).
2. In the project's **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql). It creates the tables, row-level security policies, the `get_share` function and both storage buckets, and is safe to run again.

   **Updating an existing project:** run the whole file again. It only adds what's missing: the favourite column, the `paints`, `recipes` and `projects` tables, the paints' `range` column, and the projects' `reference_photos` and `cover_photo_id` columns. Until then, signed-in users see a note saying the database needs updating, and mixes and collections keep working.
3. Under **Authentication → URL Configuration**, set the **Site URL** to your deployed address. Then add `http://localhost:5173/**` and `https://<your-site>/**` to **Redirect URLs**, so sign-in and password-reset links can return to the app.
4. Create `.env.local` in the project root with your project's URL and publishable key (from **Project Settings → API Keys**):

   ```bash
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

   The publishable key is meant to be public; the database's row-level security is what protects the data. Never put the secret or `service_role` key in the app. `.env.local` is ignored by git.
5. Restart `npm run dev`.

Supabase's built-in email sender only allows a few emails per hour. That's fine for testing, but before real users rely on sign-in emails, set up custom SMTP (for example [Resend](https://resend.com/) with your own domain) under **Authentication → Emails → SMTP Settings**.

## Testing

```bash
npm run check       # everything below except the live tests
npm run typecheck   # TypeScript, app and tests
npm run lint        # ESLint, including the React Hooks rules
npm test            # Vitest unit tests (validation, backups, share links, both stores)
npm run test:e2e    # Playwright browser tests
npm run test:live   # Playwright tests against the real Supabase project
npm run paints:update  # rebuild the built-in paint list (see scripts/build-paint-catalog.mjs)
npm run sample:update  # rebuild sample-archive.json from scripts/build-sample.mjs and scripts/sample-photos/
npm run screenshots    # retake the README screenshots (with npm run dev running)
node scripts/visual-check.mjs capture <dir>         # screenshot every page in all six looks at three sizes
node scripts/visual-check.mjs compare <before> <after>  # prove a styling change looks identical
```

| Suite | Tests | What it covers |
|---|---|---|
| Unit (`src/**/*.test.ts`) | 114 | Validation, where "Remember me" keeps the session, the "Recently used" order, backups (old and new versions), compressed links (including a "zip bomb" link), both stores, rollback when browser storage is full, CIEDE2000 against published reference values, colour families, paint matching and the shopping list, the sample archive (real paints from the built-in list, every reference valid) and the test fixtures, the built-in paint list (lookup, brand spellings, search order), where a paint is used |
| `e2e/archive.spec.ts` | 32 | The whole app signed out: the welcome page, the navigation rail, mixes, photo sampling by mouse and keyboard, collections, search, sort, deleting with Undo (also Ctrl+Z), sharing, backups, addresses, phone layout |
| `e2e/workshop.spec.ts` | 40 | Favourites, colour and paint filters, colour matching, mix details, paint cards and profiles, select mode, paint suggestions and colours from the built-in list, My paints, the shopping list, recipes, projects with several photos at once, reference images and a pinned or random cover, the theme menu and light/dark button (by mouse and keyboard, every theme in light and dark), phone tabs |
| `e2e/everyday.spec.ts` | 13 | The home page (tiles, pick up where you left off, the one-click sample archive), unsaved-changes check on forms, search everything (Ctrl+K, /, arrow keys), duplicating mixes and recipes, pasting and dropping photos, the camera button on touch screens, pages that keep their filters and scroll position, "Recently used" for mixes and paints |
| `e2e/account.spec.ts` | 15 | Sign-in dialog and "Remember me", profile page and sign-out against a mocked account; keyboard focus in dialogs; a database without the latest update |
| `e2e/security.spec.ts` | 16 | The production build under the `netlify.toml` headers: script injection (including in recipes, projects and paints), prototype pollution, frame blocking, no policy violations, the manifest, opening offline |
| `e2e/live/cloud.spec.ts` | 10 | Against Supabase: sync, stored photos, short links with photos, imports, export, profile |
| `e2e/live/database-security.spec.ts` | 6 | Against Supabase: row-level security between two users, private photos, SQL injection |
| `e2e/live/workshop.spec.ts` | 8 | Against Supabase: favourites, paints, recipes and projects with photos, reference images and a cover saved to an account; row-level security and database checks on the new tables |

- **Browser tests** (`e2e/`) start the dev server themselves. The security suite also builds the app and serves the production build.
- **Live tests** (`e2e/live/`) use throwaway anonymous accounts on your Supabase project and delete everything they create.

  Switch on **Authentication → Sign In / Providers → Allow anonymous sign-ins** while they run, and switch it off afterwards.
- **Browser:** the tests use your installed Google Chrome. To use Playwright's own Chromium instead, run `npx playwright install chromium` and set `PLAYWRIGHT_BUNDLED_BROWSER=1`.

## Project structure

```
├── index.html                # HTML entry, fonts, manifest and meta tags
├── public/                   # sw.js (service worker), manifest, icons, theme.js, brands/ (brand logos)
├── scripts/                  # build-paint-catalog.mjs (the built-in paint list), build-sample.mjs and sample-photos/ (sample-archive.json), take-screenshots.mjs, visual-check.mjs
├── THIRD_PARTY_NOTICES.md    # Licences for included third-party material
├── docs/screenshots/         # The screenshots in this README
├── .github/workflows/        # supabase-keep-alive.yml: stops a free Supabase project pausing
├── netlify.toml              # Netlify build, SPA redirect, security and cache headers
├── vite.config.ts            # Vite + React; Vitest settings
├── eslint.config.js          # ESLint with TypeScript and React Hooks rules
├── playwright.config.ts      # Browser tests (dev server and production build)
├── playwright.live.config.ts # Browser tests against the real Supabase project
├── sample-archive.json       # Example archive to import: mixes, collections, recipes, projects, paints
├── supabase/schema.sql       # Tables, row-level security, share lookup, storage buckets
├── e2e/                      # Playwright tests and shared helpers; fixtures/ holds their fixed test data
└── src/
    ├── main.tsx              # React root and router
    ├── App.tsx               # Layout, routes, the one open dialog and the actions behind it
    ├── types.ts              # Mix, Collection, Recipe, Project, OwnedPaint, Archive, share types
    ├── data/                 # paint-catalog.json: the built-in paint list (generated, see scripts/)
    ├── pages/                # HomePage, MixesPage (also a single collection), CollectionsPage, RecipesPage, ProjectsPage, ProjectPage, PaintsPage, ProfilePage
    ├── components/
    │   ├── Modal.tsx         # Accessible dialog: focus trap, Escape, scroll lock, focus return
    │   ├── ConfirmDialog.tsx # Small confirm dialogs built on Modal
    │   ├── PageHeading.tsx   # The heading and banners every page starts with
    │   ├── Card.tsx          # The title, detail lines and footer every card shares
    │   ├── SearchDialog.tsx  # Search everything (Ctrl+K, /)
    │   ├── UndoToast.tsx     # The Undo bar after a delete
    │   ├── SelectionBar.tsx  # Select mode's bar: count, Select all, Delete
    │   ├── layout/           # Sidebar (the navigation rail, bottom tabs on phones), Topbar, LookMenu (the theme menu)
    │   ├── mixes/            # MixCard, MixDetail, MixSwatch, PaintList, MixForm, ColorSampler, MatchDialog
    │   ├── recipes/          # RecipeCard (also RecipeSteps and RecipeDetail), RecipeForm
    │   ├── projects/         # ProjectForm, ProjectImages (photos or references, with the cover pin), PhotoDialog
    │   ├── paints/           # PaintDetail (the profile), PaintForm, PaintNameField, BrandLogo
    │   ├── collections/      # CollectionForm
    │   ├── sharing/          # ShareDialog, SharedPage
    │   ├── backup/           # ImportBackupDialog, MoveArchiveDialog (browser archive into an account)
    │   └── auth/             # SignInDialog, SetPasswordDialog, PasswordField
    ├── hooks/
    │   ├── useAuth.ts        # Supabase session, magic links, password recovery
    │   ├── useArchive.ts     # The archive on screen, every change to it, and deletes that can be undone
    │   ├── useBackups.ts     # Export, import and the one-click sample archive
    │   ├── useSharing.ts     # Making share links, and saving a shared mix or collection
    │   ├── useMoveOffer.ts   # After signing in, the offer to move this browser's archive into the account
    │   ├── useSectionTitle.ts # The page name in the top bar
    │   ├── useSearchShortcut.ts # Ctrl+K and / for search
    │   ├── useDiscardGuard.tsx # "Discard your changes?" when closing a changed form
    │   ├── usePageState.ts   # Searches, filters and sorts that are kept when you leave a page
    │   ├── usePaintCatalog.ts # Loads the built-in paint list when it's first needed
    │   ├── useSelection.ts   # Select mode for mixes and paints
    │   ├── useScrollMemory.ts # Each page's scroll position, restored when you come back
    │   ├── usePageTransition.ts # The 120ms fade when you change page
    │   ├── useSharedLink.ts  # The share in the address (/s/…, #s=…, #share=…)
    │   ├── useTheme.ts       # Workbench, Lamplight or Atelier, each light, dark or following the device
    │   └── useNotice.ts      # Success messages with one shared timer
    ├── lib/
    │   ├── stores/           # ArchiveStore interface, localStore (browser), cloudStore (Supabase)
    │   ├── color.ts          # CIEDE2000 colour difference, colour families, hue sorting, readable text on a colour
    │   ├── paintCatalog.ts   # The built-in paint list: search and exact-name lookup
    │   ├── paints.ts         # Which paints you own, which are used, the shopping list
    │   ├── projects.ts       # A project's cover (pinned, or random) and its two image lists
    │   ├── archive.ts        # Empty and partial archives, and their counts in words
    │   ├── sharing.ts        # Short, compressed and old share links
    │   ├── validation.ts     # Checks for anything from storage, links or backups
    │   ├── backup.ts         # Backup files: read, write, download
    │   ├── images.ts         # Photo resizing and conversion
    │   ├── photoInput.ts     # Pasted and dropped photos, and the camera on touch screens
    │   ├── recent.ts         # When each mix, paint, project and recipe was last used on this device
    │   ├── errors.ts         # Plain-language error messages
    │   └── supabase.ts       # Supabase client (null when not configured)
    └── styles/
        ├── reset.css         # Base reset (from Tailwind's preflight, MIT)
        ├── index.css         # Imports everything below, in cascade order
        ├── tokens/           # workbench.css: the default look's colours, fonts and sizes, light and dark
        ├── base/             # base.css (plain elements), motion.css (animations and easing)
        ├── layout/           # page.css (frame and headings), navigation.css (rail and tabs), topbar.css
        ├── components/       # controls.css, forms.css, dialogs.css, feedback.css (banners, empty states), cards.css (the one card shape)
        ├── features/         # home, mixes, match, collections, recipes, projects, paints, account, sharing
        └── themes/           # lamplight.css, atelier.css (each light and dark), theme-menu.css
```

**Styles:** plain CSS with custom properties, one file per purpose rather than per component, so class names stay stable for the browser tests. The files load in a fixed order (`styles/index.css`): tokens, base, layout, components, features, then themes, so a later file can build on an earlier one. When a rule overrides another at the same specificity it lives in the same file, after it, so the order never depends on which file happens to load first. The one exception is `components/cards.css`, which loads after the features on purpose: it sets the shape every card shares, so it wins over any card rule a feature file sets.

**How the pieces fit:** `useArchive` picks a store depending on whether you're signed in. `localStore` saves to the browser, and `cloudStore` saves to Supabase. Both implement the same `ArchiveStore` interface, so no component needs to know where data is saved. `App.tsx` holds the routes and a single `dialog` state, because only one dialog is ever open at a time.

## Data and privacy

**Signed out.** Everything is saved in the browser's `localStorage` under `the-colour-archive-mixes`, `-collections`, `-recipes`, `-projects` and `-paints`. Nothing is uploaded. Project photos count towards the browser's storage limit too.

- Your data stays in one browser on one device, and clearing site data deletes it. Use **Export** to keep a backup file.
- Browser storage is limited (usually about 5 MB) and photos take up most of it. If it fills up, the app shows an error instead of failing silently.

**Signed in.** Data is stored in Supabase.
- Every table uses row-level security, so each person can only read or change their own rows. A collection can only link to mixes owned by the same person.
- Mix photos, project photos and reference images are in a private bucket, with one folder per user and a 2 MB, images-only limit. The app shows them through short-lived signed links. The database refuses a project that points at a photo in another person's folder.

**Either way**, a few conveniences stay in the browser and are never synced: when each mix, paint, project and recipe was last used (`the-colour-archive-recent`, for the "Recently used" sort and the home page's "Pick up where you left off"), your theme and sort choices, and, for as long as the tab is open, each page's search, filters and scroll position (in `sessionStorage`).

**Sharing.**
- Compressed and older links keep the recipe in the URL fragment, which browsers never send to the server.
- Short links store a snapshot that anyone with the exact code can open through `get_share()`, but shares can't be listed or browsed, and only their creator can change them.
- Photos in short links are copies in a public `share-photos` bucket, so the originals stay private.

## Security

- **Netlify security headers** (`netlify.toml`):
  - a Content Security Policy that only allows the site's own scripts, Google Fonts and the Supabase project (the service worker fetches the fonts, so they're also allowed as connections);
  - `X-Frame-Options: DENY`, so the app can't be embedded in another site;
  - `nosniff`, a strict referrer policy and a restrictive permissions policy.
- **Incoming data is checked:** share links and backup files are validated before use. Photos must be JPEG, PNG or WebP data, or a link into the share bucket. Compressed links are size-capped while they're unpacked.
- **The database checks its own data:** colours, name lengths, paint statuses and share codes are checked again by the database. Share snapshots are limited to 100 KB, recipes to 30 steps, projects to 12 photos and 12 reference images, and each paint can be listed only once.
- **No SQL is built from text.** Every query goes through Supabase's query builder, which sends values as parameters. The one database function, `get_share`, compares the code as a plain value. Ids are checked to be UUIDs before they're used in list filters.
- **How it's tested:** these protections are checked by the security and live test suites above.
  - Visitors and signed-in users try to read, change, take over or link to someone else's rows and photos.
  - SQL injection is tried through the share lookup, filters, sorting, column lists and saved text, including time-delay payloads.
  - Hostile share links and backups are opened under the real security headers.
- **Dependency audit:** `npm audit --omit=dev` reports no vulnerabilities in what the site ships. A moderate advisory in `minimatch` comes only from the linter (typescript-eslint). It runs on developers' machines, never in the built site or in Netlify's build.

## Credits

Paint names and colours come from the [miniature-paints](https://github.com/Arcturus5404/miniature-paints) list by the Miniature Painter Pro team (MIT License, Copyright (c) 2022 Rick Fleuren). Paint and brand names belong to their owners. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the full licence texts.

The sample archive's photos show painted miniatures from the board game *Nemesis: Lockdown* by Awaken Realms. The game, its names and its miniature designs belong to their owners; the photos are used here only as example data.

## Deployment

Netlify builds the site from `netlify.toml`. Connect the repository in Netlify and it deploys on every push to `main`. On each build it:
- runs `npm run build`, which type-checks first, so a type error stops the deploy instead of shipping;
- publishes `dist/`;
- sends every address (`/collections/…`, `/profile`, `/s/…` short links) to `index.html`, where React Router takes over.

The build needs the dev dependencies (TypeScript), which Netlify installs by default. Don't set `NODE_ENV=production` in Netlify's environment variables, because npm then skips them.

To turn on accounts in production, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under **Site configuration → Environment variables** and redeploy. If they're missing, the deployed app runs in browser-only mode.

### Keeping a free Supabase project awake

Supabase pauses free projects after about a week without activity, which stops sign-in and sync until the project is restored. The [keep-alive workflow](.github/workflows/supabase-keep-alive.yml) runs one harmless database query at 05:00 Athens time every three days to prevent that. To turn it on, add two repository secrets under **GitHub → Settings → Secrets and variables → Actions**: `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`, with the same values as in `.env.local`. Never add the secret or `service_role` key. To check it, open **Actions → Supabase keep-alive → Run workflow**. GitHub stops scheduled workflows in a repository with no commits for 60 days; it emails a warning first, and one click turns it back on.
