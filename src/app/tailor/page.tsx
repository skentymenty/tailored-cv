"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { CvPreview } from "@/components/CvPreview";
import { SignInMenu } from "@/components/Header";
import { LOCALES, LOCALE_LABELS, type TKey } from "@/i18n";
import { signIn } from "@/lib/supabase/browser";
import { refreshAts } from "@/lib/engine/tailor";
import type { ParsedListing, TailoredCv, TemplateId } from "@/lib/types";

const TEMPLATES: TemplateId[] = ["classic", "modern", "compact"];
const RESULT_KEY = "tcv.lastCv.v1";

export default function TailorPage() {
  const { t, profile, locale, loaded } = useApp();
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [language, setLanguage] = useState<string>(locale);
  const [template, setTemplate] = useState<TemplateId>("modern");
  const [decoded, setDecoded] = useState<ParsedListing | null>(null);
  const [cv, setCv] = useState<TailoredCv | null>(null);
  const [busy, setBusy] = useState<"decode" | "generate" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(RESULT_KEY);
      // Restoring the last result from browser storage after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setCv(JSON.parse(raw));
    } catch {}
  }, []);
  useEffect(() => {
    if (cv) sessionStorage.setItem(RESULT_KEY, JSON.stringify(cv));
  }, [cv]);

  const hasExperience = profile.achievements.length > 0;

  function errorFor(code?: string) {
    return code === "listing_fetch_failed" ? t("tailor.errorFetch") : t("tailor.errorShort");
  }

  async function decode() {
    setBusy("decode");
    setError(null);
    try {
      const res = await fetch("/api/listing", { method: "POST", body: JSON.stringify({ text, url: text ? undefined : url }) });
      const d = await res.json();
      if (!res.ok) return setError(errorFor(d.error));
      setDecoded(d.listing);
      if (!text) setText(d.text);
    } finally {
      setBusy(null);
    }
  }

  async function generate() {
    setBusy("generate");
    setError(null);
    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        body: JSON.stringify({ profile, listingText: text, listingUrl: text ? undefined : url, language, template }),
      });
      const d = await res.json();
      if (!res.ok) return setError(errorFor(d.error));
      setCv(d);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(null);
    }
  }

  if (cv) return <Result cv={cv} setCv={setCv} onEdit={() => setCv(null)} />;

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="font-serif text-3xl font-semibold">{t("tailor.title")}</h1>
      {loaded && !hasExperience && (
        <p className="mt-4 rounded-xl bg-mark px-5 py-3">
          {t("tailor.needProfile")} <Link className="font-medium text-accent underline" href="/build">{t("nav.build")}</Link>
        </p>
      )}
      <div className="card mt-6 space-y-4 p-6">
        <div>
          <label className="label" htmlFor="listing">{t("tailor.paste")}</label>
          <textarea id="listing" className="field min-h-[220px]" value={text} onChange={(e) => { setText(e.target.value); setDecoded(null); }} placeholder={t("tailor.pastePlaceholder")} />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted">{t("tailor.or")}</span>
          <input className="field" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder={`${t("tailor.url")} (https://…)`} />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">{t("tailor.cvLanguage")}</label>
            <select className="field" value={language} onChange={(e) => setLanguage(e.target.value)}>
              {LOCALES.map((l) => <option key={l} value={l}>{LOCALE_LABELS[l]}</option>)}
            </select>
          </div>
          <div>
            <label className="label">{t("tailor.template")}</label>
            <div className="flex gap-2">
              {TEMPLATES.map((tp) => (
                <button key={tp} onClick={() => setTemplate(tp)} className={template === tp ? "btn-primary flex-1" : "btn-ghost flex-1"}>{t(`templates.${tp}` as TKey)}</button>
              ))}
            </div>
          </div>
        </div>
        {error && <p className="rounded-lg bg-mark px-4 py-2 text-sm text-warn">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button className="btn-ghost" disabled={!!busy || (!text && !url)} onClick={decode}>{busy === "decode" ? "…" : t("tailor.decode")}</button>
          <button className="btn-primary" disabled={!!busy || (!text && !url) || !hasExperience} onClick={generate}>
            {busy === "generate" ? t("tailor.generating") : t("tailor.generate")}
          </button>
        </div>
      </div>

      {decoded && (
        <div className="card mt-6 p-6">
          <p className="font-serif text-xl font-semibold">{decoded.title}{decoded.company && <span className="text-muted"> · {decoded.company}</span>}</p>
          <p className="mt-1 text-sm text-muted">{t("tailor.seniority")}: {decoded.seniority}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <KeywordList title={t("tailor.mustHave")} items={decoded.mustHave} strong />
            <KeywordList title={t("tailor.niceToHave")} items={decoded.niceToHave} />
          </div>
        </div>
      )}
    </div>
  );
}

function KeywordList({ title, items, strong }: { title: string; items: string[]; strong?: boolean }) {
  return (
    <div>
      <p className="label">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.length ? items.map((k) => <span key={k} className={`chip ${strong ? "border-ink/30 bg-ink/5" : "border-line"}`}>{k}</span>) : <span className="text-sm text-muted">—</span>}
      </div>
    </div>
  );
}

type Panel = "fit" | "why" | "ats";

function Result({ cv, setCv, onEdit }: { cv: TailoredCv; setCv: (c: TailoredCv) => void; onEdit: () => void }) {
  const { t, user, authAvailable } = useApp();
  const [panel, setPanel] = useState<Panel>("fit");
  const [downloading, setDownloading] = useState(false);
  const [menu, setMenu] = useState(false);
  // Remember reworded text so a revert can be undone.
  const [rewrites] = useState(() => new Map(cv.roles.flatMap((r) => r.items.filter((i) => i.reworded).map((i) => [i.achievementId, i.text] as const))));

  function toggle(id: string) {
    const roles = cv.roles.map((r) => ({
      ...r,
      items: r.items.map((i) => {
        if (i.achievementId !== id) return i;
        const alt = rewrites.get(id);
        return i.reworded ? { ...i, text: i.original, reworded: false } : alt ? { ...i, text: alt, reworded: true } : i;
      }),
    }));
    setCv(refreshAts({ ...cv, roles }));
  }

  async function download() {
    setDownloading(true);
    try {
      const { downloadCvPdf } = await import("@/components/CvPdf");
      await downloadCvPdf(cv);
    } finally {
      setDownloading(false);
    }
  }

  const fitColor = cv.fit.score >= 70 ? "text-accent" : cv.fit.score >= 40 ? "text-[#8a6d00]" : "text-warn";
  const aiNote = cv.aiStatus === "unavailable" ? t("tailor.aiUnavailable") : cv.aiStatus === "capped" ? t("tailor.aiCapped") : null;
  const items = useMemo(() => cv.roles.flatMap((r) => r.items.map((i) => ({ ...i, role: r.role }))), [cv]);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button className="btn-ghost" onClick={onEdit}>← {t("tailor.edit")}</button>
        <h1 className="mr-auto font-serif text-2xl font-semibold">{cv.listing.title}</h1>
        <div className="flex gap-1 rounded-full border border-line bg-card p-1">
          {TEMPLATES.map((tp) => (
            <button key={tp} onClick={() => setCv({ ...cv, template: tp })} className={`rounded-full px-3 py-1 text-sm ${cv.template === tp ? "bg-ink text-paper" : ""}`}>{t(`templates.${tp}` as TKey)}</button>
          ))}
        </div>
        <button className="btn-primary" onClick={download} disabled={downloading}>{downloading ? t("tailor.downloading") : t("tailor.download")}</button>
      </div>
      {aiNote && <p className="mb-4 rounded-lg bg-mark px-4 py-2 text-sm">{aiNote}</p>}
      {!user && authAvailable && (
        <div className="relative mb-4 flex items-center justify-between rounded-lg border border-accent/20 bg-accent-soft px-4 py-2 text-sm text-accent">
          <span>{t("tailor.saveCta")}</span>
          <button className="font-medium underline" onClick={() => setMenu((m) => !m)}>{t("nav.signIn")}</button>
          {menu && <div className="absolute top-full right-0 z-10"><SignInMenu onPick={(p) => signIn(p)} /></div>}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="overflow-x-auto rounded-xl bg-[#e9e4d8] p-4 md:p-8">
          <CvPreview cv={cv} />
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="card overflow-hidden">
            <div className="flex border-b border-line">
              {(["fit", "why", "ats"] as const).map((p) => (
                <button key={p} onClick={() => setPanel(p)} className={`flex-1 px-3 py-3 text-sm font-medium ${panel === p ? "border-b-2 border-accent text-accent" : "text-muted"}`}>
                  {t(`tailor.${p}` as TKey)}
                </button>
              ))}
            </div>
            <div className="max-h-[70vh] overflow-y-auto p-5">
              {panel === "fit" && (
                <div>
                  <p className="label">{t("tailor.fitScore")}</p>
                  <p className={`font-serif text-5xl font-semibold ${fitColor}`}>{cv.fit.score}<span className="text-xl text-muted">/100</span></p>
                  <ul className="mt-4 space-y-1.5">
                    {cv.fit.matches.map((m) => (
                      <li key={m.importance + m.keyword} className="flex items-center justify-between gap-2 text-sm">
                        <span>{m.keyword} {m.importance === "nice" && <span className="text-xs text-muted">({t("tailor.niceToHave").toLowerCase()})</span>}</span>
                        <span className={`chip ${m.status === "met" ? "border-accent/30 bg-accent-soft text-accent" : m.status === "partial" ? "border-[#e5c96b] bg-mark" : "border-warn/30 text-warn"}`}>
                          {t(`tailor.${m.status}` as TKey)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {cv.fit.matches.some((m) => m.status === "missing") && (
                    <p className="mt-4 text-sm text-muted">{t("tailor.gapTip")} <Link href="/profile" className="text-accent underline">{t("nav.profile")}</Link></p>
                  )}
                </div>
              )}
              {panel === "why" && (
                <ul className="space-y-4">
                  {items.map((i) => (
                    <li key={i.achievementId} className="border-b border-line pb-3 text-sm last:border-0">
                      <p className="text-xs text-muted">{i.role.title} · {i.role.employer}</p>
                      <p className={`mt-1 ${i.reworded ? "rounded bg-mark px-1" : ""}`}>{i.text}</p>
                      {i.matched.length > 0 && <p className="mt-1 text-xs text-accent">✓ {t("tailor.matches", { list: i.matched.join(", ") })}</p>}
                      {(i.reworded || rewrites.has(i.achievementId)) && (
                        <div className="mt-1 text-xs">
                          {i.reworded && <span className="mr-2 text-muted">{t("tailor.reworded")}</span>}
                          <button className="text-accent underline" onClick={() => toggle(i.achievementId)}>{i.reworded ? t("tailor.revert") : t("tailor.restore")}</button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {panel === "ats" && (
                <div className="text-sm">
                  <p className="label">{t("tailor.coverage")}</p>
                  <p className="font-serif text-4xl font-semibold">{cv.ats.coverage}%</p>
                  <p className="label mt-4">{t("tailor.atsFound")}</p>
                  <div className="flex flex-wrap gap-1.5">{cv.ats.found.map((k) => <span key={k} className="chip border-accent/30 bg-accent-soft text-accent">{k}</span>)}</div>
                  <p className="label mt-4">{t("tailor.atsMissing")}</p>
                  <div className="flex flex-wrap gap-1.5">{cv.ats.missing.map((k) => <span key={k} className="chip border-line">{k}</span>)}</div>
                  <p className="mt-3 text-xs text-muted">{t("tailor.atsNote")}</p>
                  {cv.ats.warnings.length > 0 && (
                    <ul className="mt-4 space-y-1">
                      {cv.ats.warnings.map((w) => <li key={w} className="text-warn">⚠ {t(`warn.${w}` as TKey)}</li>)}
                    </ul>
                  )}
                  <p className="label mt-5">{t("tailor.atsPlain")}</p>
                  <pre className="max-h-72 overflow-auto rounded-lg bg-paper p-3 text-[11px] whitespace-pre-wrap">{cv.ats.plainText}</pre>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
