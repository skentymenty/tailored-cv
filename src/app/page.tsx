"use client";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";

export default function Landing() {
  const { t, profile } = useApp();
  const hasProfile = profile.roles.length > 0;
  return (
    <div className="mx-auto max-w-6xl px-6">
      <section className="grid items-center gap-12 py-16 md:grid-cols-[1.2fr_1fr] md:py-24">
        <div>
          <h1 className="font-serif text-4xl leading-tight font-semibold tracking-tight md:text-5xl">{t("landing.title")}</h1>
          <p className="mt-5 max-w-xl text-lg text-muted">{t("landing.subtitle")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/build" className="btn-primary !px-7 !py-3 !text-base">{t("landing.start")}</Link>
            {hasProfile && <Link href="/tailor" className="btn-ghost !px-7 !py-3 !text-base">{t("landing.haveProfile")}</Link>}
          </div>
          <p className="mt-4 text-sm text-muted">{t("landing.signInNote")}</p>
        </div>
        <div className="card relative p-6 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.35)]">
          <p className="label">{t("landing.before")}</p>
          <p className="text-muted line-through decoration-muted/40">{t("landing.sampleBefore")}</p>
          <div className="my-5 border-t border-dashed border-line" />
          <p className="label">{t("landing.after")}</p>
          <p className="rounded-md bg-mark px-2 py-1 font-medium">{t("landing.sampleAfter")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {["onboarding", "B2B", "customer success"].map((k) => (
              <span key={k} className="chip border-accent/30 bg-accent-soft text-accent">✓ {k}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-20">
        <h2 className="font-serif text-2xl font-semibold">{t("landing.how")}</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {(["landing.step1", "landing.step2", "landing.step3"] as const).map((k, i) => (
            <li key={k} className="card p-5">
              <span className="font-serif text-3xl text-accent">{i + 1}</span>
              <p className="mt-2">{t(k)}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 rounded-xl border border-accent/20 bg-accent-soft px-5 py-4 text-accent">{t("landing.honest")}</p>
      </section>
    </div>
  );
}
