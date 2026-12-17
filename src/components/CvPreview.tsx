"use client";
import type { TailoredCv } from "@/lib/types";
import { translate } from "@/i18n";

export const TEMPLATE_STYLE = {
  classic: { font: "'Noto Serif', Georgia, serif", accent: "#1d1b18", heading: "uppercase tracking-[0.18em] text-[11px] border-b border-current pb-1" },
  modern: { font: "'Noto Sans', 'IBM Plex Sans', sans-serif", accent: "#1f5f4a", heading: "text-[13px] font-semibold" },
  compact: { font: "'Noto Sans', 'IBM Plex Sans', sans-serif", accent: "#333", heading: "uppercase text-[10px] font-semibold tracking-wider" },
} as const;

function dates(start?: string, end?: string, present = "Present") {
  if (!start && !end) return "";
  return `${start ?? ""} – ${end ?? present}`;
}

/** On-screen preview. Mirrors the PDF layout; reworded lines are highlighted and can be toggled. */
export function CvPreview({ cv, highlight = true }: { cv: TailoredCv; highlight?: boolean }) {
  const s = TEMPLATE_STYLE[cv.template];
  const L = (k: Parameters<typeof translate>[1]) => translate(cv.language, k);
  const compact = cv.template === "compact";
  const headingStyle = { color: s.accent };
  return (
    <article
      className={`mx-auto w-full max-w-[794px] bg-white text-[#222] shadow-[0_10px_40px_-20px_rgba(0,0,0,0.4)] ${compact ? "p-8 text-[12px] leading-snug" : "p-10 text-[13px] leading-relaxed"}`}
      style={{ fontFamily: s.font }}
    >
      <header className={cv.template === "modern" ? "border-l-4 pl-4" : "text-center"} style={{ borderColor: s.accent }}>
        <h1 className={`font-bold ${compact ? "text-xl" : "text-2xl"}`} style={headingStyle}>{cv.profileName || "—"}</h1>
        {cv.headline && <p className="mt-0.5 text-[#555]">{cv.headline}</p>}
        <p className="mt-1 text-[11px] text-[#555]">
          {[cv.contact.email, cv.contact.phone, cv.contact.location, ...(cv.contact.links ?? []).filter(Boolean)].filter(Boolean).join("  ·  ")}
        </p>
      </header>

      {cv.summary && (
        <Section title={L("cv.summary")} cls={s.heading} style={headingStyle}>
          <p>{cv.summary}</p>
        </Section>
      )}

      {cv.roles.length > 0 && (
        <Section title={L("cv.experience")} cls={s.heading} style={headingStyle}>
          {cv.roles.map((r) => (
            <div key={r.role.id} className={compact ? "mb-2" : "mb-3"}>
              <div className="flex justify-between gap-4">
                <p><strong>{r.role.title}</strong>{r.role.employer && <>, {r.role.employer}</>}{r.role.location && <span className="text-[#666]"> · {r.role.location}</span>}</p>
                <p className="shrink-0 text-[#666]">{dates(r.role.start, r.role.end, L("cv.present"))}</p>
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {r.items.map((i) => (
                  <li key={i.achievementId}>
                    <span className={highlight && i.reworded ? "rounded bg-[#fff1c2] px-0.5" : ""} title={highlight && i.reworded ? i.original : undefined}>
                      {i.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Section>
      )}

      {cv.projects.length > 0 && (
        <Section title={L("cv.projects")} cls={s.heading} style={headingStyle}>
          {cv.projects.map((p) => (
            <p key={p.id}><strong>{p.name}</strong>{p.description && <>: {p.description}</>}</p>
          ))}
        </Section>
      )}

      {cv.skills.length > 0 && (
        <Section title={L("cv.skills")} cls={s.heading} style={headingStyle}>
          <p>{cv.skills.join(" · ")}</p>
        </Section>
      )}

      {cv.education.length > 0 && (
        <Section title={L("cv.education")} cls={s.heading} style={headingStyle}>
          {cv.education.map((e) => (
            <div key={e.id} className="flex justify-between gap-4">
              <p><strong>{e.qualification || e.institution}</strong>{e.qualification && <>, {e.institution}</>}{e.grade && <> · {e.grade}</>}</p>
              <p className="shrink-0 text-[#666]">{dates(e.start, e.end, L("cv.present"))}</p>
            </div>
          ))}
        </Section>
      )}

      {cv.certifications.length > 0 && (
        <Section title={L("cv.certifications")} cls={s.heading} style={headingStyle}>
          {cv.certifications.map((c) => (
            <p key={c.id}>{c.name}{c.issuer && <>, {c.issuer}</>}{c.date && <span className="text-[#666]"> ({c.date})</span>}</p>
          ))}
        </Section>
      )}

      {cv.extras.length > 0 && (
        <Section title={L("cv.additional")} cls={s.heading} style={headingStyle}>
          <p>{cv.extras.map((x) => x.text).join(" · ")}</p>
        </Section>
      )}
    </article>
  );
}

function Section({ title, cls, style, children }: { title: string; cls: string; style: React.CSSProperties; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h2 className={`mb-2 ${cls}`} style={style}>{title}</h2>
      {children}
    </section>
  );
}
