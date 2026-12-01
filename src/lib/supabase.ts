import { createClient, type SupabaseClient, type SupportedStorage } from "@supabase/supabase-js";

const url: string | undefined = import.meta.env.VITE_SUPABASE_URL;
const key: string | undefined = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** "0" when the last sign-in left "Remember me" unticked. */
export const REMEMBER_KEY = "the-colour-archive-remember";
const SESSION_PATTERN = /^sb-.+-auth-token$/;

function storages(): { local: Storage | null; session: Storage | null } {
  const get = (name: "localStorage" | "sessionStorage") => {
    try {
      return window[name];
    } catch {
      return null;
    }
  };
  return { local: get("localStorage"), session: get("sessionStorage") };
}

function remembers(): boolean {
  try {
    return localStorage.getItem(REMEMBER_KEY) !== "0";
  } catch {
    return true;
  }
}

/**
 * Choose whether the next sign-in survives closing the browser. Call it just before signing in.
 * Unticked, the session lives in sessionStorage, which the browser clears when the tab or app is closed.
 */
export function setRememberMe(remember: boolean) {
  try {
    if (remember) localStorage.removeItem(REMEMBER_KEY);
    else localStorage.setItem(REMEMBER_KEY, "0");
  } catch {
    // Without storage there is nothing to remember either way.
  }
}

/**
 * Supabase's auth storage. The session goes to localStorage or sessionStorage depending on "Remember me";
 * everything else (such as the PKCE code verifier an emailed link needs in another tab) stays in localStorage.
 */
export const authStorage: SupportedStorage = {
  getItem(name) {
    const { local, session } = storages();
    try {
      return session?.getItem(name) ?? local?.getItem(name) ?? null;
    } catch {
      return null;
    }
  },
  setItem(name, value) {
    const { local, session } = storages();
    const sessionOnly = SESSION_PATTERN.test(name) && !remembers() && session;
    const [target, other] = sessionOnly ? [session, local] : [local, session];
    target?.setItem(name, value);
    try {
      other?.removeItem(name);
    } catch {
      // Nothing to clean up.
    }
  },
  removeItem(name) {
    const { local, session } = storages();
    for (const store of [local, session]) {
      try {
        store?.removeItem(name);
      } catch {
        // Already gone.
      }
    }
  },
};

/** Without both values the app runs in browser-only mode and hides sign-in. */
export const supabase: SupabaseClient | null = url && key
  ? createClient(url, key, {
    auth: {
      // PKCE puts the sign-in code in ?code=, which keeps #s= and #share= links free for sharing.
      flowType: "pkce",
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
      storage: authStorage,
    },
  })
  : null;

/** True when this browser has a saved Supabase session, so the first render can wait for the cloud archive. */
export function hasStoredSession(): boolean {
  if (!supabase) return false;
  const { local, session } = storages();
  try {
    return [local, session].some((store) => store !== null && Object.keys(store).some((name) => SESSION_PATTERN.test(name)));
  } catch {
    return false;
  }
}

export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error("Accounts aren't set up on this copy of the app.");
  return supabase;
}
