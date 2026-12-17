"use client";
// PDF rendering in the browser with @react-pdf/renderer: no server cost, no watermark.
import { Document, Font, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import type { TailoredCv } from "@/lib/types";
import { translate } from "@/i18n";

let fontsRegistered = false;
function registerFonts() {
  if (fontsRegistered) return;
  const base = typeof window !== "undefined" ? window.location.origin : "";
  Font.register({ family: "NotoSans", fonts: [{ src: `${base}/fonts/NotoSans-Regular.ttf` }, { src: `${base}/fonts/NotoSans-Bold.ttf`, fontWeight: 700 }] });
  Font.register({ family: "NotoSerif", fonts: [{ src: `${base}/fonts/NotoSerif-Regular.ttf` }, { src: `${base}/fonts/NotoSerif-Bold.ttf`, fontWeight: 700 }] });
  Font.registerHyphenationCallback((w) => [w]);
  fontsRegistered = true;
}

const THEMES = {
  classic: { family: "NotoSerif", accent: "#1d1b18", size: 10, center: true, upper: true },
  modern: { family: "NotoSans", accent: "#1f5f4a", size: 10, center: false, upper: false },
  compact: { family: "NotoSans", accent: "#333333", size: 9, center: false, upper: true },
} as const;

function CvDocument({ cv }: { cv: TailoredCv }) {
  const th = THEMES[cv.template];
  const L = (k: Parameters<typeof translate>[1]) => translate(cv.language, k);
  const pad = cv.template === "compact" ? 30 : 40;
  const st = StyleSheet.create({
    page: { fontFamily: th.family, fontSize: th.size, color: "#222", padding: pad, lineHeight: 1.4 },
    name: { fontSize: th.size + 10, fontWeight: 700, lineHeight: 1.15, marginBottom: 2, color: th.accent, textAlign: th.center ? "center" : "left" },
    sub: { color: "#555", textAlign: th.center ? "center" : "left", marginTop: 2 },
    contact: { color: "#555", fontSize: th.size - 1, textAlign: th.center ? "center" : "left", marginTop: 3 },
    h2: {
      fontSize: th.upper ? th.size - 0.5 : th.size + 1.5,
      fontWeight: 700,
      color: th.accent,
      textTransform: th.upper ? "uppercase" : "none",
      letterSpacing: th.upper ? 1.5 : 0,
      marginTop: cv.template === "compact" ? 10 : 14,
      marginBottom: 4,
      paddingBottom: cv.template === "classic" ? 2 : 0,
      borderBottomWidth: cv.template === "classic" ? 0.7 : 0,
      borderBottomColor: th.accent,
    },
    row: { flexDirection: "row", justifyContent: "space-between" },
    muted: { color: "#666" },
    bold: { fontWeight: 700 },
    bullet: { flexDirection: "row", marginLeft: 8, marginTop: 1.5 },
    dot: { width: 10 },
    role: { marginBottom: cv.template === "compact" ? 5 : 8 },
  });
  const dates = (a?: string, b?: string) => (a || b ? `${a ?? ""} – ${b ?? L("cv.present")}` : "");
  const contact = [cv.contact.email, cv.contact.phone, cv.contact.location, ...(cv.contact.links ?? []).filter(Boolean)].filter(Boolean).join("  ·  ");

  return (
    <Document title={`${cv.profileName} CV`} author={cv.profileName} language={cv.language}>
      <Page size="A4" style={st.page}>
        <View style={cv.template === "modern" ? { borderLeftWidth: 3, borderLeftColor: th.accent, paddingLeft: 10 } : {}}>
          <Text style={st.name}>{cv.profileName}</Text>
          {cv.headline ? <Text style={st.sub}>{cv.headline}</Text> : null}
          <Text style={st.contact}>{contact}</Text>
        </View>

        {cv.summary ? (
          <View>
            <Text style={st.h2}>{L("cv.summary")}</Text>
            <Text>{cv.summary}</Text>
          </View>
        ) : null}

        {cv.roles.length ? <Text style={st.h2}>{L("cv.experience")}</Text> : null}
        {cv.roles.map((r) => (
          <View key={r.role.id} style={st.role} wrap={r.items.length > 6}>
            <View style={st.row}>
              <Text style={{ flex: 1 }}>
                <Text style={st.bold}>{r.role.title}</Text>
                {r.role.employer ? `, ${r.role.employer}` : ""}
                {r.role.location ? <Text style={st.muted}>{` · ${r.role.location}`}</Text> : null}
              </Text>
              <Text style={st.muted}>{dates(r.role.start, r.role.end)}</Text>
            </View>
            {r.items.map((i) => (
              <View key={i.achievementId} style={st.bullet}>
                <Text style={st.dot}>•</Text>
                <Text style={{ flex: 1 }}>{i.text}</Text>
              </View>
            ))}
          </View>
        ))}

        {cv.projects.length ? <Text style={st.h2}>{L("cv.projects")}</Text> : null}
        {cv.projects.map((p) => (
          <Text key={p.id}>
            <Text style={st.bold}>{p.name}</Text>
            {p.description ? `: ${p.description}` : ""}
          </Text>
        ))}

        {cv.skills.length ? (
          <View wrap={false}>
            <Text style={st.h2}>{L("cv.skills")}</Text>
            <Text>{cv.skills.join(" · ")}</Text>
          </View>
        ) : null}

        {cv.education.length ? <Text style={st.h2}>{L("cv.education")}</Text> : null}
        {cv.education.map((e) => (
          <View key={e.id} style={st.row}>
            <Text style={{ flex: 1 }}>
              <Text style={st.bold}>{e.qualification || e.institution}</Text>
              {e.qualification ? `, ${e.institution}` : ""}
              {e.grade ? ` · ${e.grade}` : ""}
            </Text>
            <Text style={st.muted}>{dates(e.start, e.end)}</Text>
          </View>
        ))}

        {cv.certifications.length ? <Text style={st.h2}>{L("cv.certifications")}</Text> : null}
        {cv.certifications.map((c) => (
          <Text key={c.id}>
            {c.name}
            {c.issuer ? `, ${c.issuer}` : ""}
            {c.date ? ` (${c.date})` : ""}
          </Text>
        ))}

        {cv.extras.length ? (
          <View wrap={false}>
            <Text style={st.h2}>{L("cv.additional")}</Text>
            <Text>{cv.extras.map((x) => x.text).join(" · ")}</Text>
          </View>
        ) : null}
      </Page>
    </Document>
  );
}

export async function downloadCvPdf(cv: TailoredCv) {
  registerFonts();
  const blob = await pdf(<CvDocument cv={cv} />).toBlob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const safe = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  a.download = `${safe(cv.profileName || "CV")}-${safe(cv.listing.title).slice(0, 40)}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
