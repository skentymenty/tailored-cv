"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useApp } from "./AppProvider";
import { LOCALES, LOCALE_LABELS, type Locale } from "@/i18n";
import { signIn, signOut, type OAuthProvider } from "@/lib/supabase/browser";

export function Header() {
  const { t, locale, setLocale, user, authAvailable } = useApp();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const nav: [string, Parameters<typeof t>[0]][] = [
    ["/build", "nav.build"],
    ["/profile", "nav.profile"],
    ["/tailor", "nav.tailor"],
  ];
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3">
        <Link href="/" className="font-serif text-lg font-semibold tracking-tight">
          Tailored<span className="text-accent">CV</span>
        </Link>
        <nav className="flex gap-1 text-sm">
          {nav.map(([href, key]) => (
            <Link key={href} href={href} className={`rounded-full px-3 py-1.5 ${path.startsWith(href) ? "bg-ink text-paper" : "hover:bg-line/60"}`}>
              {t(key)}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <label className="sr-only" htmlFor="lang">{t("nav.language")}</label>
          <select id="lang" value={locale} onChange={(e) => setLocale(e.target.value as Locale)} className="rounded-full border border-line bg-card px-3 py-1.5">
            {LOCALES.map((l) => (
              <option key={l} value={l}>{LOCALE_LABELS[l]}</option>
            ))}
          </select>
          {authAvailable &&
            (user ? (
              <button className="btn-ghost !py-1.5" onClick={() => signOut().then(() => location.reload())} title={user.email}>
                {t("nav.signOut")}
              </button>
            ) : (
              <div className="relative">
                <button className="btn-ghost !py-1.5" onClick={() => setOpen((o) => !o)}>{t("nav.signIn")}</button>
                {open && <SignInMenu onPick={(p) => signIn(p)} />}
              </div>
            ))}
        </div>
      </div>
    </header>
  );
}

export function SignInMenu({ onPick }: { onPick: (p: OAuthProvider) => void }) {
  const providers: [OAuthProvider, string][] = [
    ["linkedin_oidc", "LinkedIn"],
    ["google", "Google"],
    ["azure", "Microsoft"],
  ];
  return (
    <div className="card absolute right-0 mt-2 w-52 p-2 shadow-lg">
      {providers.map(([p, label]) => (
        <button key={p} onClick={() => onPick(p)} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-paper">
          {label}
        </button>
      ))}
    </div>
  );
}
