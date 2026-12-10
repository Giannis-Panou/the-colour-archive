/// <reference types="vite/client" />

/*
 * Tells TypeScript which settings from .env.local the app may read.
 * Why: a misspelt setting name is then an error while coding instead of a silent "undefined". Both are
 * optional, because without them the app still runs in browser-only mode.
 */

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
