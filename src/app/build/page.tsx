"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { ProfilePanel } from "@/components/ProfilePanel";
import { mergeProfile } from "@/lib/import/merge";
import { parseLinkedinZip } from "@/lib/import/linkedin";
import { newId, type Profile } from "@/lib/types";
import { normalize } from "@/lib/engine/text";

type Tab = "chat" | "upload" | "linkedin";

export default function BuildPage() {
  const { t } = useApp();
  const [tab, setTab] = useState<Tab>("chat");
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <h1 className="font-serif text-3xl font-semibold">{t("build.title")}</h1>
        <p className="mt-2 text-muted">{t("build.subtitle")}</p>
        <div className="mt-6 flex flex-wrap gap-2" role="tablist">
          {(
            [
              ["chat", "build.tabChat"],
              ["upload", "build.tabUpload"],
              ["linkedin", "build.tabLinkedin"],
            ] as const
          ).map(([id, key]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={tab === id ? "btn-primary" : "btn-ghost"}>
              {t(key)}
            </button>
          ))}
        </div>
        <div className="mt-6">
          {tab === "chat" && <ChatBuilder />}
          {tab === "upload" && <UploadCv />}
          {tab === "linkedin" && <LinkedinImport />}
        </div>
      </div>
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <ProfilePanel />
        <Link href="/tailor" className="btn-primary mt-4 w-full">{t("build.next")}</Link>
      </aside>
    </div>
  );
}

interface Msg {
  role: "user" | "assistant";
  content: string;
}

interface ChatResponse {
  reply: string;
  roles: { employer: string; title: string; start: string; end: string; location: string }[];
  achievements: { employer: string; text: string }[];
  skills: string[];
  education: { institution: string; qualification: string; end: string }[];
}

function applyChat(profile: Profile, r: ChatResponse): Profile {
  const roles = r.roles.map((x) => ({ id: newId(), employer: x.employer, title: x.title, start: x.start || undefined, end: x.end || undefined, location: x.location || undefined }));
  let next = mergeProfile(profile, { roles });
  const findRole = (employer: string) =>
    next.roles.find((x) => normalize(x.employer) === normalize(employer)) ??
    next.roles.find((x) => normalize(x.employer).includes(normalize(employer)) || normalize(employer).includes(normalize(x.employer)));
  next = mergeProfile(next, {
    // Typed by the user in chat, so these count as confirmed.
    achievements: r.achievements.map((a) => ({ id: newId(), roleId: findRole(a.employer)?.id ?? next.roles[0]?.id, text: a.text, verified: true })),
    skills: r.skills.map((name) => ({ id: newId(), name })),
    education: r.education.map((e) => ({ id: newId(), institution: e.institution, qualification: e.qualification || undefined, end: e.end || undefined })),
  });
  return next;
}

function ChatBuilder() {
  const { t, profile, setProfile, locale } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "assistant", content: t("build.chatIntro") }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    const history = [...msgs, { role: "user" as const, content: text }];
    setMsgs(history);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", body: JSON.stringify({ history, profile, language: locale }) });
      if (res.status === 429) return setNotice(t("build.chatCapped"));
      if (!res.ok) return setNotice(t("build.chatUnavailable"));
      const data = (await res.json()) as ChatResponse;
      setProfile((p) => applyChat(p, data));
      setMsgs((m) => [...m, { role: "assistant", content: data.reply }]);
    } catch {
      setNotice(t("build.chatUnavailable"));
    } finally {
      setBusy(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  }

  return (
    <div className="card flex h-[520px] flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-5">
        {msgs.map((m, i) => (
          <div key={i} className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${m.role === "user" ? "ml-auto bg-ink text-paper" : "bg-paper"}`}>
            {m.content}
          </div>
        ))}
        {busy && <div className="w-16 animate-pulse rounded-2xl bg-paper px-4 py-2.5">…</div>}
        {notice && <p className="rounded-lg bg-mark px-4 py-2 text-sm">{notice}</p>}
        <div ref={endRef} />
      </div>
      <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <input className="field" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("build.chatPlaceholder")} maxLength={2000} />
        <button className="btn-primary" disabled={busy || !input.trim()}>{t("build.chatSend")}</button>
      </form>
    </div>
  );
}

function countItems(p: Partial<Profile>) {
  return (p.roles?.length ?? 0) + (p.achievements?.length ?? 0) + (p.skills?.length ?? 0) + (p.education?.length ?? 0) + (p.certifications?.length ?? 0) + (p.projects?.length ?? 0);
}

function UploadCv() {
  const { t, setProfile } = useApp();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function onFile(file: File) {
    setState("busy");
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/import/cv", { method: "POST", body: fd });
      if (!res.ok) throw new Error();
      const { patch, method } = (await res.json()) as { patch: Partial<Profile>; method: "ai" | "basic" };
      setProfile((p) => mergeProfile(p, patch));
      setMsg(t("build.uploadDone", { n: countItems(patch) }) + (method === "basic" ? ` ${t("build.uploadBasic")}` : ""));
      setState("done");
    } catch {
      setMsg(t("build.uploadError"));
      setState("error");
    }
  }

  return (
    <div className="card p-6">
      <p className="text-muted">{t("build.uploadHelp")}</p>
      <label className="btn-primary mt-4 cursor-pointer">
        {state === "busy" ? t("build.uploading") : t("build.uploadButton")}
        <input type="file" accept=".pdf,.docx,.txt" className="hidden" disabled={state === "busy"} onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      </label>
      {msg && <p className={`mt-4 rounded-lg px-4 py-2 text-sm ${state === "error" ? "bg-mark text-warn" : "bg-accent-soft text-accent"}`}>{msg}</p>}
    </div>
  );
}

function LinkedinImport() {
  const { t, setProfile } = useApp();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [drag, setDrag] = useState(false);

  async function onFile(file: File) {
    try {
      const { profile: patch, filesFound } = await parseLinkedinZip(file);
      const n = countItems(patch);
      if (!n && !patch.name) throw new Error();
      setProfile((p) => mergeProfile(p, patch));
      setMsg({ ok: true, text: t("build.liDone", { n, files: filesFound.length }) });
    } catch {
      setMsg({ ok: false, text: t("build.liError") });
    }
  }

  return (
    <div className="card p-6">
      <ol className="list-decimal space-y-2 pl-5">
        <li>{t("build.liStep1")}</li>
        <li>{t("build.liStep2")}</li>
        <li>{t("build.liStep3")}</li>
        <li>{t("build.liStep4")}</li>
      </ol>
      <a href="https://www.linkedin.com/mypreferences/d/download-my-data" target="_blank" rel="noopener noreferrer" className="btn-ghost mt-4">
        {t("build.liOpen")} ↗
      </a>
      <label
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) onFile(f); }}
        className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center ${drag ? "border-accent bg-accent-soft" : "border-line"}`}
      >
        <span className="btn-primary pointer-events-none">{t("build.liChoose")}</span>
        <span className="mt-2 text-sm text-muted">.zip</span>
        <input type="file" accept=".zip" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      </label>
      {msg && <p className={`mt-4 rounded-lg px-4 py-2 text-sm ${msg.ok ? "bg-accent-soft text-accent" : "bg-mark text-warn"}`}>{msg.text}</p>}
      <p className="mt-4 text-sm text-muted">{t("build.liPdfTip")}</p>
    </div>
  );
}
