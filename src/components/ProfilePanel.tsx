"use client";
import Link from "next/link";
import { useApp } from "./AppProvider";
import { completeness } from "@/lib/completeness";

export function ProfilePanel() {
  const { t, profile, setProfile } = useApp();
  const unconfirmed = profile.achievements.filter((a) => a.verified === false).length;
  const pct = completeness(profile);
  return (
    <div className="card p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="font-serif text-xl font-semibold">{t("build.panelTitle")}</h2>
        <Link href="/profile" className="text-sm text-accent underline-offset-2 hover:underline">{t("nav.profile")} →</Link>
      </div>
      <div className="mt-3">
        <div className="flex justify-between text-xs text-muted"><span>{t("profile.completeness")}</span><span>{pct}%</span></div>
        <div className="mt-1 h-2 rounded-full bg-line"><div className="h-2 rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} /></div>
      </div>
      {profile.name && <p className="mt-4 font-medium">{profile.name}{profile.headline ? <span className="text-muted"> · {profile.headline}</span> : null}</p>}
      <ul className="mt-3 space-y-3">
        {profile.roles.map((r) => {
          const items = profile.achievements.filter((a) => a.roleId === r.id);
          return (
            <li key={r.id} className="rounded-lg border border-line p-3">
              <p className="font-medium">{r.title}</p>
              <p className="text-sm text-muted">{r.employer} · {r.start ?? "?"}–{r.end ?? t("cv.present")}</p>
              {items.slice(0, 3).map((a) => (
                <p key={a.id} className={`mt-1 truncate text-sm ${a.verified === false ? "text-warn" : ""}`}>• {a.text}</p>
              ))}
              {items.length > 3 && <p className="mt-1 text-xs text-muted">+{items.length - 3}</p>}
            </li>
          );
        })}
      </ul>
      {profile.skills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {profile.skills.slice(0, 20).map((s) => <span key={s.id} className="chip border-line">{s.name}</span>)}
        </div>
      )}
      {unconfirmed > 0 && (
        <div className="mt-4 flex items-center justify-between rounded-lg bg-mark px-3 py-2 text-sm">
          <span>{t("build.unconfirmed", { n: unconfirmed })}</span>
          <button
            className="font-medium text-accent"
            onClick={() => setProfile((p) => ({ ...p, achievements: p.achievements.map((a) => ({ ...a, verified: true })) }))}
          >
            {t("build.confirmAll")}
          </button>
        </div>
      )}
    </div>
  );
}
