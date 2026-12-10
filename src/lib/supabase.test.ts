/*
 * Tests for "Remember me": where a sign-in is saved, and that it isn't left behind in the other place.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { authStorage, REMEMBER_KEY, setRememberMe } from "./supabase";

const SESSION = "sb-abc-auth-token";
const VERIFIER = "sb-abc-auth-token-code-verifier";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe("Remember me", () => {
  it("keeps the session in localStorage by default", async () => {
    await authStorage.setItem(SESSION, "token");
    expect(localStorage.getItem(SESSION)).toBe("token");
    expect(sessionStorage.getItem(SESSION)).toBeNull();
    expect(await authStorage.getItem(SESSION)).toBe("token");
  });

  it("unticked, keeps the session only for this tab, and clears an older remembered one", async () => {
    localStorage.setItem(SESSION, "old");
    setRememberMe(false);
    await authStorage.setItem(SESSION, "token");
    expect(sessionStorage.getItem(SESSION)).toBe("token");
    expect(localStorage.getItem(SESSION)).toBeNull();
    expect(await authStorage.getItem(SESSION)).toBe("token");
  });

  it("keeps the email-link code verifier in localStorage either way, so another tab can finish sign-in", async () => {
    setRememberMe(false);
    await authStorage.setItem(VERIFIER, "verifier");
    expect(localStorage.getItem(VERIFIER)).toBe("verifier");
  });

  it("ticking it again moves the session back, and signing out removes it from both", async () => {
    setRememberMe(false);
    await authStorage.setItem(SESSION, "token");
    setRememberMe(true);
    expect(localStorage.getItem(REMEMBER_KEY)).toBeNull();
    await authStorage.setItem(SESSION, "refreshed");
    expect(localStorage.getItem(SESSION)).toBe("refreshed");
    expect(sessionStorage.getItem(SESSION)).toBeNull();
    sessionStorage.setItem(SESSION, "stray");
    await authStorage.removeItem(SESSION);
    expect(await authStorage.getItem(SESSION)).toBeNull();
  });
});
