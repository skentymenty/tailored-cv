"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Profile } from "@/lib/types";
import { emptyProfile } from "@/lib/types";
import { isLocale, pickLocale, translate, type Locale, type TKey } from "@/i18n";
import { getBrowserSupabase } from "@/lib/supabase/browser";

const STORAGE_KEY = "tcv.profile.v1";

interface AppState {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
  profile: Profile;
  setProfile: (p: Profile | ((prev: Profile) => Profile)) => void;
  loaded: boolean;
  user: { email?: string; name?: string } | null;
  saveState: "idle" | "saving" | "saved" | "local";
  authAvailable: boolean;
}

const Ctx = createContext<AppState | null>(null);

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp outside AppProvider");
  return v;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [profile, setProfileState] = useState<Profile>(() => emptyProfile());
  const [loaded, setLoaded] = useState(false);
  const [user, setUser] = useState<AppState["user"]>(null);
  const [saveState, setSaveState] = useState<AppState["saveState"]>("idle");
  const signedIn = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const authAvailable = Boolean(getBrowserSupabase());

  // Load: language and browser copy first, then the account copy if signed in.
  useEffect(() => {
    const cookieLang = document.cookie.match(/(?:^|; )lang=([a-z]{2})/)?.[1];
    const lang = isLocale(cookieLang) ? cookieLang : pickLocale(navigator.languages?.join(",") ?? navigator.language);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocaleState(lang);
    document.documentElement.lang = lang;
    let local: Profile | null = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) local = JSON.parse(raw) as Profile;
    } catch {}
    // Browser storage is only readable after hydration.
    if (local) setProfileState(local);
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d: { profile: Profile | null; signedIn: boolean; user?: AppState["user"] }) => {
        signedIn.current = d.signedIn;
        if (d.signedIn) setUser(d.user ?? {});
        if (d.profile) setProfileState(d.profile);
        else if (d.signedIn && local && local.roles.length) {
          // First sign-in: move the browser profile into the account.
          fetch("/api/profile", { method: "PUT", body: JSON.stringify(local) });
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const persist = useCallback((p: Profile) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    } catch {}
    if (timer.current) clearTimeout(timer.current);
    if (!signedIn.current) {
      setSaveState("local");
      return;
    }
    setSaveState("saving");
    timer.current = setTimeout(() => {
      fetch("/api/profile", { method: "PUT", body: JSON.stringify(p) })
        .then((r) => setSaveState(r.ok ? "saved" : "local"))
        .catch(() => setSaveState("local"));
    }, 800);
  }, []);

  const setProfile = useCallback<AppState["setProfile"]>(
    (p) => {
      setProfileState((prev) => {
        const next = typeof p === "function" ? p(prev) : p;
        const stamped = { ...next, updatedAt: new Date().toISOString() };
        persist(stamped);
        return stamped;
      });
    },
    [persist],
  );

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
  }, []);

  const t = useCallback((key: TKey, vars?: Record<string, string | number>) => translate(locale, key, vars), [locale]);

  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    const { data } = sb.auth.onAuthStateChange((_e, session) => {
      signedIn.current = Boolean(session);
      if (!session) setUser(null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo(
    () => ({ locale, setLocale, t, profile, setProfile, loaded, user, saveState, authAvailable }),
    [locale, setLocale, t, profile, setProfile, loaded, user, saveState, authAvailable],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
