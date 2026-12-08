# The Colour Archive

A personal archive for miniature paint mixes. Record the paints and drop ratios behind each colour, attach a photo of the result, pick the exact swatch from that photo, group mixes into collections, and share them with a link. Build whole paint schemes as step-by-step recipes, follow models and armies as projects with progress photos and reference images, and keep a list of the paints you own so the app can tell you what to buy.

It works straight away in the browser with no account, and can be installed as an app that opens offline. Sign in to sync your archive to the cloud and use it on any device. To look around first, the welcome page loads a sample archive in one click.

## Latest updates

- **December 2026:** reference images and a pinned cover for each project.
- **December 2026:** a home page dashboard, and three themes (Workbench, Lamplight and Atelier), each light or dark.
- **December 2026:** search everything from anywhere with Ctrl+K.
- **November 2026:** a built-in list of 3,768 paints with their colours, paint profiles, and My paints organised by brand and range.

Every change, small ones included, is listed in [UPDATES.md](UPDATES.md).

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

The screenshots use [`sample-archive.json`](sample-archive.json), a painted set of *Nemesis: Lockdown* miniatures. Open the app with an empty archive and choose **Load the sample** to see the same desk.

## Features

### Mixes

Each mix records its paints, the brand of each and the number of drops, with a swatch colour and notes. Attach a photo of the painted model and click on it to pick the swatch colour, with a magnifier to aim. Mixes can be searched, filtered by colour family or by a paint they use, sorted round the colour wheel, and starred as favourites.

### Match a colour

Pick a colour from a reference photo and see your six closest mixes. Closeness is measured with CIEDE2000, which follows how alike two colours look to the eye rather than how close their numbers are.

### Collections

Group mixes into collections, such as an army, a scheme or a commission. A collection can be shared as a whole.

### Recipes

A whole paint scheme in order: primer, base, wash, layer, highlight and so on. Each step uses a saved mix or a single paint, with an optional note.

### Projects

A model or an army. Link the recipes and mixes it uses, and keep progress photos and reference images of the look you're aiming for. Any photo can be pinned as the project's cover.

### My paints and the shopping list

- **The paints you own**, by brand and range, each marked as on the shelf, running low or on the wishlist.
- **A built-in list of 3,768 paints** from The Army Painter, Citadel, Vallejo, AK Interactive, Scale75 and Pro Acryl suggests names as you type and fills in each paint's colour.
- **Paint profiles** show a paint's colour and every mix, recipe and project that uses it.
- **The shopping list** is worked out for you: paints running low, wishlist paints, and paints your mixes need that you don't own.

### Home

A dashboard with the project or recipe you worked on last, ready to pick up, and tiles for your latest colours, projects, recipes, collections and paints.

### Sharing

Share a mix or a collection with a link. Signed in, it's a short link with photos included; signed out, the mix travels inside the link itself, with no server needed. Whoever opens it can save a copy to their own archive.

### Accounts and sync (optional)

Sign in with email and password to save your archive to the cloud and use it on any device. The first time you sign in, the app offers to move what's already saved in that browser into your account. Without an account, everything is kept in the browser.

### Backup and restore

Export the whole archive, photos included, as one file, and import it again, either added to your archive or replacing it.

### Install as an app

Install it from the browser on a phone or a desktop. It opens in its own window and works offline.

### Three themes

- **Workbench:** a cutting-mat green rail and primer-grey surfaces.
- **Lamplight:** gold leaf and blood red, as if under a desk lamp.
- **Atelier:** parchment, oxblood and brass.

Each comes in light and dark, or follows the device. Text meets WCAG AA contrast in every theme, and everything works from the keyboard.

## Tech stack

- [React 18](https://react.dev/) with [TypeScript](https://www.typescriptlang.org/), built with [Vite](https://vite.dev/)
- [React Router 7](https://reactrouter.com/), so every page has its own address
- [Supabase](https://supabase.com/) for accounts, the database (with row-level security) and photo storage
- A service worker for offline use
- Hand-written CSS and [Lucide](https://lucide.dev/) icons
- [Vitest](https://vitest.dev/) and [Playwright](https://playwright.dev/) tests, [ESLint](https://eslint.org/)
- Deployed on [Netlify](https://www.netlify.com/)

The app saves through one interface with two versions, one for the browser and one for Supabase, so no screen needs to know where the data lives.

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
2. In the project's **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql). It creates the tables, security policies and storage buckets, and is safe to run again; run it again after an update that needs it (see [UPDATES.md](UPDATES.md)).
3. Under **Authentication → URL Configuration**, set the **Site URL** to your deployed address, and add `http://localhost:5173/**` and `https://<your-site>/**` to **Redirect URLs**.
4. Create `.env.local` in the project root with your project's URL and publishable key (from **Project Settings → API Keys**):

   ```bash
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

   The publishable key is meant to be public; row-level security protects the data. Never put the secret or `service_role` key in the app. `.env.local` is ignored by git.
5. Restart `npm run dev`.

## Testing

```bash
npm run check       # type check, lint, unit tests and browser tests
npm run test:live   # browser tests against the real Supabase project
```

The browser tests use your installed Google Chrome and start the dev server themselves. The live tests use throwaway anonymous accounts, so switch on **Authentication → Sign In / Providers → Allow anonymous sign-ins** while they run, and switch it off afterwards.

## Privacy and security

- **Signed out,** everything stays in the browser and nothing is uploaded. Use **Export** to keep a backup.
- **Signed in,** each person can only read or change their own data, and photos are kept in a private bucket.
- **Share links** that hold the mix keep it in the part of the address browsers never send to a server.
- **Incoming data is checked:** share links and backup files are validated, and the database checks its own data again.
- **Security headers** on Netlify allow only the site's own scripts and block embedding in other sites.
- These protections are covered by the tests, including SQL injection and attempts to reach another person's data.

## Deployment

Netlify builds the site from `netlify.toml` on every push to `main`. To turn on accounts in production, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under **Site configuration → Environment variables** and redeploy.

Supabase pauses free projects after about a week without activity. The [keep-alive workflow](.github/workflows/supabase-keep-alive.yml) prevents that: add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` as repository secrets under **GitHub → Settings → Secrets and variables → Actions**.

## Credits

Paint names and colours come from the [miniature-paints](https://github.com/Arcturus5404/miniature-paints) list by the Miniature Painter Pro team (MIT License, Copyright (c) 2022 Rick Fleuren). Paint and brand names belong to their owners. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the full licence texts.

The sample archive's photos show painted miniatures from the board game *Nemesis: Lockdown* by Awaken Realms. The game, its names and its miniature designs belong to their owners; the photos are used here only as example data.
