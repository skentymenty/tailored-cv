// Text normalisation, light stemming and synonym groups used by the matcher.

const STOPWORDS = new Set(
  `a an the and or of to in on for with at by from as is are be been being this that these those it its you your we our they their
  will would can could should must may might have has had do does did not no yes but if then than so such very more most other some any
  all each every into over under about across per via etc e.g i.e who what when where which why how able ability strong excellent good
  great solid proven experience experienced years year plus including include includes within work working role team teams job position
  candidate candidates ideal someone looking join us company opportunity responsibilities requirements required preferred desirable
  nice bonus skills knowledge understanding familiarity using use used also well new make makes making help helps both one two three
  least minimum ideally essential key based across day days week weeks month months like get keep take part full time high level`
    .split(/\s+/)
    .filter(Boolean),
);

export function isStopword(w: string) {
  return STOPWORDS.has(w);
}

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents (also helps Greek tonos)
    .replace(/[“”‘’]/g, "'")
    .replace(/[^\p{L}\p{N}+#./\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function stem(w: string): string {
  if (w.length <= 3 || /[+#.]/.test(w)) return w;
  return w
    .replace(/(ies)$/, "y")
    .replace(/(ing|ed|es|s)$/, "")
    .replace(/(ment|ation|ions?)$/, "");
}

export function tokens(s: string): string[] {
  return normalize(s)
    .split(" ")
    .map((t) => t.replace(/^[.\-/]+|[.\-/]+$/g, ""))
    .filter((t) => t && !isStopword(t));
}

// Groups of terms that mean the same thing for matching purposes.
const SYNONYM_GROUPS: string[][] = [
  ["javascript", "js", "ecmascript"],
  ["typescript", "ts"],
  ["node.js", "nodejs", "node"],
  ["react", "react.js", "reactjs"],
  ["vue", "vue.js", "vuejs"],
  ["next.js", "nextjs"],
  ["postgresql", "postgres", "psql"],
  ["kubernetes", "k8s"],
  ["amazon web services", "aws"],
  ["google cloud", "gcp", "google cloud platform"],
  ["microsoft azure", "azure"],
  ["machine learning", "ml"],
  ["artificial intelligence", "ai"],
  ["continuous integration", "ci/cd", "ci", "cd"],
  ["user experience", "ux"],
  ["user interface", "ui"],
  ["search engine optimization", "seo", "search engine optimisation"],
  ["customer success", "client success", "customer onboarding", "onboarding"],
  ["customer service", "customer support", "client support"],
  ["project management", "project manager", "managed projects", "pm"],
  ["product management", "product manager"],
  ["stakeholder management", "stakeholders", "stakeholder"],
  ["people management", "line management", "managed a team", "team lead", "team leadership", "led a team"],
  ["leadership", "led", "lead", "leading", "managed", "mentored", "mentoring"],
  ["communication", "communicate", "presentation", "presenting", "presented"],
  ["agile", "scrum", "kanban", "sprint"],
  ["data analysis", "data analytics", "analytics", "analysed", "analyzed", "analysis"],
  ["sales", "selling", "business development", "revenue growth"],
  ["budget", "budgeting", "p&l", "cost control", "forecasting"],
  ["recruitment", "recruiting", "hiring", "talent acquisition"],
  ["microsoft excel", "excel", "spreadsheets"],
  ["english", "αγγλικά"],
  ["greek", "ελληνικά"],
];

const synonymIndex = new Map<string, string>();
for (const group of SYNONYM_GROUPS) {
  const canonical = normalize(group[0]);
  for (const term of group) synonymIndex.set(normalize(term), canonical);
}

export function canonical(term: string): string {
  const n = normalize(term);
  return synonymIndex.get(n) ?? n;
}

/** All surface forms that map to the same canonical term. */
export function variants(term: string): string[] {
  const c = canonical(term);
  const out = new Set<string>([normalize(term), c]);
  for (const [k, v] of synonymIndex) if (v === c) out.add(k);
  return [...out];
}

/** Does `text` contain the phrase (any synonym), on word boundaries? */
export function containsPhrase(text: string, phrase: string): boolean {
  const hay = ` ${normalize(text)} `;
  return variants(phrase).some((v) => {
    if (!v) return false;
    const escaped = v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, "u").test(hay);
  });
}

/** Share of the phrase's stemmed tokens that appear in text (0..1). */
export function tokenOverlap(text: string, phrase: string): number {
  const p = tokens(phrase).map(stem);
  if (!p.length) return 0;
  const t = new Set(tokens(text).map(stem));
  return p.filter((x) => t.has(x)).length / p.length;
}

export function hasNumber(s: string): boolean {
  return /\d/.test(s);
}
