# Updates

Every change to The Colour Archive, newest first. The main features are described in the [README](README.md).

When an update needs a database change, signed-in users should run [`supabase/schema.sql`](supabase/schema.sql) again. It only adds what's missing.

## 8 December 2026

- **Same-sized cards:** mixes, collections, recipes, projects and brands all use one card shape.
- **Recipe cards:** show the first three steps; click one to see the whole recipe.
- **Less text:** taglines, page subtitles and the footer are gone.
- **Page fade:** the page content fades in quickly when you change page.
- **Search and link previews:** a better page title and description, and tags for shared links.
- **Behind the scenes:** the main app file split into smaller parts, and the stylesheets reorganised.

## 7 December 2026

- **Reference images:** each project has a section for the look you're aiming for. *Needs the database update.*
- **Project cover:** pin any photo as the project's cover, or let one be picked at random. *Needs the database update.*
- **Several photos at once:** add a batch of progress photos, each with its own caption.
- **New sample archive:** a painted *Nemesis: Lockdown* set with real photos.
- **New screenshots** in the README.

## 2 December 2026

- **Home page:** a dashboard of tiles, with the project or recipe you used last.
- **Navigation rail:** a slim rail with labels replaces the wide sidebar.
- **Welcome page:** an empty archive offers to start a mix, import a backup or load the sample.
- **Themes:** Lamplight and Atelier join Workbench, each in light and dark.
- **Theme buttons:** one picks the theme, the other picks light, dark or device.
- **Paint circles:** each paint shows as a circle of its colour, with a status dot.
- **Remove a paint** from its profile.
- **Sign-in by password only:** email-link sign-in is switched off for now.
- **New sample archive** and new screenshots.

## 1 December 2026

- **Search everything:** Ctrl+K or `/` finds mixes, paints, recipes, projects and collections.
- **Undo:** deletes can be undone for 7 seconds, instead of asking first.
- **Duplicate:** copy a mix or recipe to start a variation.
- **Unsaved changes:** closing a changed form asks before discarding it.
- **Photos:** paste or drop a photo, or take one with the camera on a phone.
- **Pages remember where you were:** search, filters and scroll position are kept.
- **Recently used:** a sort option for mixes and paints.
- **Remember me:** untick it to be signed out when the tab closes.
- **Keep-alive:** a GitHub Action stops the free Supabase project from pausing.

## 30 November 2026

- **Built-in paint list:** 3,768 paints from six brands, with their colours.
- **Paint profiles:** a paint's colour and everything that uses it.
- **My paints by brand:** a card per brand with its logo, and paints grouped by range. *Needs the database update.*
- **Your own ranges:** add a range the list doesn't have yet.

## 18 November 2026

- **Screenshots** in the README.

## 11 November 2026

- **Collections tab:** collections get their own page instead of a sidebar pop-out.

## 10 November 2026

- **Recipes:** whole paint schemes, step by step.
- **Projects:** models or armies, with progress photos and linked recipes and mixes.
- **My paints and the shopping list.**
- **Match a colour:** find the mixes closest to a colour from a photo.
- **Dark mode** and **install as an app** that opens offline.
- **Mix details:** a window with the full mix and where it's used.
- **Select mode:** delete several mixes or paints at once.
- **Rebuilt** in TypeScript with React Router, with real page addresses and automated tests.

## 9 November 2026

- **Accounts:** optional sign-in, with the archive synced to the cloud.
- **Profile page.**
- **Share links:** short links when signed in, or links that hold the mix itself.
- **Backup and restore:** export and import the whole archive.
- **Workbench theme.**

## 7 November 2026

- **First version:** record paint mixes with photos and group them into collections. Deployed on Netlify.
