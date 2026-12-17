"use client";
import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { completeness } from "@/lib/completeness";
import { newId, type Achievement, type Profile, type Role } from "@/lib/types";

export default function ProfilePage() {
  const { t, profile, setProfile, saveState, user } = useApp();
  const set = (patch: Partial<Profile>) => setProfile((p) => ({ ...p, ...patch }));
  const pct = completeness(profile);

  const updateRole = (id: string, patch: Partial<Role>) => setProfile((p) => ({ ...p, roles: p.roles.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  const updateAch = (id: string, patch: Partial<Achievement>) =>
    setProfile((p) => ({ ...p, achievements: p.achievements.map((a) => (a.id === id ? { ...a, ...patch } : a)) }));

  function exportJson() {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "my-profile.json";
    a.click();
  }

  async function deleteAll() {
    if (user) await fetch("/api/profile", { method: "DELETE" });
    localStorage.clear();
    location.href = "/";
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">{t("profile.title")}</h1>
          <p className="mt-1 text-sm text-muted">{saveState === "saved" ? t("profile.saved") : saveState === "local" ? t("profile.savedLocal") : saveState === "saving" ? "…" : ""}</p>
        </div>
        <div className="w-60">
          <div className="flex justify-between text-xs text-muted"><span>{t("profile.completeness")}</span><span>{pct}%</span></div>
          <div className="mt-1 h-2 rounded-full bg-line"><div className="h-2 rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>
        </div>
      </div>

      {!profile.roles.length && !profile.name && (
        <p className="mt-6 rounded-xl bg-mark px-5 py-4">
          {t("profile.empty")} <Link className="font-medium text-accent underline" href="/build">{t("nav.build")}</Link>
        </p>
      )}

      <section className="card mt-8 grid gap-4 p-6 md:grid-cols-2">
        <Field label={t("profile.name")} value={profile.name} onChange={(v) => set({ name: v })} />
        <Field label={t("profile.headline")} value={profile.headline ?? ""} onChange={(v) => set({ headline: v })} />
        <Field label={t("profile.email")} value={profile.contact.email ?? ""} onChange={(v) => set({ contact: { ...profile.contact, email: v } })} />
        <Field label={t("profile.phone")} value={profile.contact.phone ?? ""} onChange={(v) => set({ contact: { ...profile.contact, phone: v } })} />
        <Field label={t("profile.location")} value={profile.contact.location ?? ""} onChange={(v) => set({ contact: { ...profile.contact, location: v } })} />
        <div>
          <label className="label">{t("profile.links")}</label>
          <textarea className="field" rows={2} value={(profile.contact.links ?? []).join("\n")} onChange={(e) => set({ contact: { ...profile.contact, links: e.target.value.split("\n") } })} />
        </div>
        <div className="md:col-span-2">
          <label className="label">{t("profile.summary")}</label>
          <textarea className="field" rows={3} value={profile.summary ?? ""} onChange={(e) => set({ summary: e.target.value })} />
        </div>
      </section>

      <SectionTitle title={t("profile.experience")} action={t("profile.addRole")} onAdd={() => setProfile((p) => ({ ...p, roles: [{ id: newId(), employer: "", title: "" }, ...p.roles] }))} />
      <div className="space-y-5">
        {profile.roles.map((r) => (
          <div key={r.id} className="card p-5">
            <div className="grid gap-3 md:grid-cols-4">
              <Field label={t("profile.jobTitle")} value={r.title} onChange={(v) => updateRole(r.id, { title: v })} />
              <Field label={t("profile.employer")} value={r.employer} onChange={(v) => updateRole(r.id, { employer: v })} />
              <Field label={t("profile.start")} value={r.start ?? ""} onChange={(v) => updateRole(r.id, { start: v || undefined })} />
              <Field label={t("profile.end")} value={r.end ?? ""} onChange={(v) => updateRole(r.id, { end: v || undefined })} />
            </div>
            <p className="label mt-4">{t("profile.achievements")}</p>
            <ul className="space-y-2">
              {profile.achievements.filter((a) => a.roleId === r.id).map((a) => (
                <AchievementRow key={a.id} a={a} onChange={(patch) => updateAch(a.id, patch)} onDelete={() => setProfile((p) => ({ ...p, achievements: p.achievements.filter((x) => x.id !== a.id) }))} />
              ))}
            </ul>
            <div className="mt-3 flex justify-between">
              <button className="text-sm font-medium text-accent" onClick={() => setProfile((p) => ({ ...p, achievements: [...p.achievements, { id: newId(), roleId: r.id, text: "", verified: true }] }))}>
                + {t("profile.addAchievement")}
              </button>
              <button className="text-sm text-muted hover:text-warn" onClick={() => setProfile((p) => ({ ...p, roles: p.roles.filter((x) => x.id !== r.id), achievements: p.achievements.filter((a) => a.roleId !== r.id) }))}>
                {t("profile.delete")}
              </button>
            </div>
          </div>
        ))}
      </div>

      <SectionTitle title={t("profile.skills")} />
      <SkillsEditor />

      <SectionTitle title={t("profile.education")} action={t("profile.addEducation")} onAdd={() => setProfile((p) => ({ ...p, education: [...p.education, { id: newId(), institution: "" }] }))} />
      <div className="space-y-3">
        {profile.education.map((e) => (
          <div key={e.id} className="card grid gap-3 p-4 md:grid-cols-[2fr_2fr_1fr_1fr_auto]">
            <Field label={t("profile.institution")} value={e.institution} onChange={(v) => setProfile((p) => ({ ...p, education: p.education.map((x) => (x.id === e.id ? { ...x, institution: v } : x)) }))} />
            <Field label={t("profile.qualification")} value={e.qualification ?? ""} onChange={(v) => setProfile((p) => ({ ...p, education: p.education.map((x) => (x.id === e.id ? { ...x, qualification: v } : x)) }))} />
            <Field label={t("profile.start")} value={e.start ?? ""} onChange={(v) => setProfile((p) => ({ ...p, education: p.education.map((x) => (x.id === e.id ? { ...x, start: v } : x)) }))} />
            <Field label={t("profile.end")} value={e.end ?? ""} onChange={(v) => setProfile((p) => ({ ...p, education: p.education.map((x) => (x.id === e.id ? { ...x, end: v } : x)) }))} />
            <button className="self-end pb-2 text-sm text-muted hover:text-warn" onClick={() => setProfile((p) => ({ ...p, education: p.education.filter((x) => x.id !== e.id) }))}>✕</button>
          </div>
        ))}
      </div>

      <SectionTitle title={t("profile.certifications")} action={t("profile.addCertification")} onAdd={() => setProfile((p) => ({ ...p, certifications: [...p.certifications, { id: newId(), name: "" }] }))} />
      <div className="space-y-3">
        {profile.certifications.map((c) => (
          <div key={c.id} className="card grid gap-3 p-4 md:grid-cols-[2fr_2fr_1fr_auto]">
            <Field label={t("profile.certName")} value={c.name} onChange={(v) => setProfile((p) => ({ ...p, certifications: p.certifications.map((x) => (x.id === c.id ? { ...x, name: v } : x)) }))} />
            <Field label={t("profile.issuer")} value={c.issuer ?? ""} onChange={(v) => setProfile((p) => ({ ...p, certifications: p.certifications.map((x) => (x.id === c.id ? { ...x, issuer: v } : x)) }))} />
            <Field label="Date" value={c.date ?? ""} onChange={(v) => setProfile((p) => ({ ...p, certifications: p.certifications.map((x) => (x.id === c.id ? { ...x, date: v } : x)) }))} />
            <button className="self-end pb-2 text-sm text-muted hover:text-warn" onClick={() => setProfile((p) => ({ ...p, certifications: p.certifications.filter((x) => x.id !== c.id) }))}>✕</button>
          </div>
        ))}
      </div>

      <SectionTitle title={t("profile.extras")} action={t("profile.addExtra")} onAdd={() => setProfile((p) => ({ ...p, extras: [...p.extras, { id: newId(), type: "language", text: "" }] }))} />
      <div className="space-y-2">
        {profile.extras.map((x) => (
          <div key={x.id} className="flex gap-2">
            <select className="field !w-40" value={x.type} onChange={(e) => setProfile((p) => ({ ...p, extras: p.extras.map((y) => (y.id === x.id ? { ...y, type: e.target.value as typeof x.type } : y)) }))}>
              {["language", "award", "publication", "volunteering", "talk"].map((o) => <option key={o}>{o}</option>)}
            </select>
            <input className="field" value={x.text} onChange={(e) => setProfile((p) => ({ ...p, extras: p.extras.map((y) => (y.id === x.id ? { ...y, text: e.target.value } : y)) }))} />
            <button className="px-2 text-muted hover:text-warn" onClick={() => setProfile((p) => ({ ...p, extras: p.extras.filter((y) => y.id !== x.id) }))}>✕</button>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap gap-3 border-t border-line pt-6">
        <Link href="/tailor" className="btn-primary">{t("build.next")}</Link>
        <button className="btn-ghost" onClick={exportJson}>{t("profile.export")}</button>
        <button className="btn-ghost !text-warn" onClick={deleteAll}>{t("profile.deleteAccount")}</button>
      </div>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="field" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function SectionTitle({ title, action, onAdd }: { title: string; action?: string; onAdd?: () => void }) {
  return (
    <div className="mt-10 mb-4 flex items-baseline justify-between">
      <h2 className="font-serif text-2xl font-semibold">{title}</h2>
      {action && onAdd && <button className="btn-ghost !py-1.5" onClick={onAdd}>+ {action}</button>}
    </div>
  );
}

function SkillsEditor() {
  const { t, profile, setProfile } = useApp();
  const [v, setV] = useState("");
  const add = () => {
    const names = v.split(",").map((s) => s.trim()).filter(Boolean);
    if (!names.length) return;
    setProfile((p) => ({ ...p, skills: [...p.skills, ...names.filter((n) => !p.skills.some((s) => s.name.toLowerCase() === n.toLowerCase())).map((name) => ({ id: newId(), name }))] }));
    setV("");
  };
  return (
    <div className="card p-4">
      <div className="flex flex-wrap gap-2">
        {profile.skills.map((s) => (
          <span key={s.id} className="chip gap-1 border-line">
            {s.name}
            <button aria-label={t("profile.delete")} className="text-muted hover:text-warn" onClick={() => setProfile((p) => ({ ...p, skills: p.skills.filter((x) => x.id !== s.id) }))}>×</button>
          </span>
        ))}
      </div>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <input className="field" value={v} onChange={(e) => setV(e.target.value)} placeholder="React, Excel, Negotiation" />
        <button className="btn-ghost">{t("profile.addSkill")}</button>
      </form>
    </div>
  );
}

function AchievementRow({ a, onChange, onDelete }: { a: Achievement; onChange: (p: Partial<Achievement>) => void; onDelete: () => void }) {
  const { t, locale } = useApp();
  const [qs, setQs] = useState<string[] | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function ask() {
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch("/api/quantify", { method: "POST", body: JSON.stringify({ text: a.text, language: locale }) });
      if (!res.ok) return setNote(res.status === 429 ? t("build.chatCapped") : t("build.chatUnavailable"));
      const d = (await res.json()) as { vague: boolean; questions: string[] };
      if (!d.vague || !d.questions.length) return setNote(t("profile.notVague"));
      setQs(d.questions);
      setAnswers(d.questions.map(() => ""));
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    if (!qs) return;
    setBusy(true);
    try {
      const res = await fetch("/api/quantify", { method: "POST", body: JSON.stringify({ text: a.text, language: locale, answers: qs.map((q, i) => ({ q, a: answers[i] ?? "" })) }) });
      if (res.ok) {
        const d = (await res.json()) as { text: string };
        onChange({ text: d.text, verified: true });
      }
      setQs(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={`rounded-lg border p-2 ${a.verified === false ? "border-warn/40 bg-mark/40" : "border-line"}`}>
      <div className="flex gap-2">
        <textarea className="field min-h-[2.5rem] flex-1 resize-y" rows={1} value={a.text} onChange={(e) => onChange({ text: e.target.value })} />
        <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
          {a.verified === false && (
            <button className="rounded-full bg-accent px-2.5 py-1 text-white" onClick={() => onChange({ verified: true })}>{t("profile.confirm")}</button>
          )}
          <button className="text-accent disabled:opacity-50" disabled={busy || !a.text.trim()} onClick={ask}>{t("profile.quantify")}</button>
          <button className="text-muted hover:text-warn" onClick={onDelete}>{t("profile.delete")}</button>
        </div>
      </div>
      {a.verified === false && <p className="mt-1 text-xs text-warn">{t("profile.unconfirmedBadge")}</p>}
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
      {qs && (
        <div className="mt-3 space-y-2 rounded-lg bg-paper p-3">
          {qs.map((q, i) => (
            <div key={i}>
              <label className="text-sm">{q}</label>
              <input className="field mt-1" value={answers[i] ?? ""} onChange={(e) => setAnswers((s) => s.map((x, j) => (j === i ? e.target.value : x)))} />
            </div>
          ))}
          <div className="flex gap-2">
            <button className="btn-primary !py-1.5" disabled={busy} onClick={apply}>{t("profile.quantifyApply")}</button>
            <button className="btn-ghost !py-1.5" onClick={() => setQs(null)}>{t("common.cancel")}</button>
          </div>
        </div>
      )}
    </li>
  );
}
