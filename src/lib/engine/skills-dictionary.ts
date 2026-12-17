// A compact open skill and keyword list used to pull requirements out of job
// listings without AI. It is seeded from common ESCO / O*NET skill names and
// can be replaced by the full ESCO export later.

export const SKILL_TERMS: string[] = [
  // Software and data
  "javascript", "typescript", "python", "java", "kotlin", "swift", "objective-c", "c++", "c#", "golang", "rust", "ruby",
  "php", "scala", "matlab", "sql", "nosql", "html", "css", "sass", "react", "react native", "angular", "vue", "svelte",
  "next.js", "node.js", "express", "django", "flask", "fastapi", "spring", "spring boot", ".net", "laravel", "rails",
  "graphql", "rest api", "apis", "microservices", "postgresql", "mysql", "mongodb", "redis", "elasticsearch",
  "kafka", "rabbitmq", "spark", "hadoop", "airflow", "dbt", "snowflake", "bigquery", "redshift", "databricks", "tableau",
  "power bi", "looker", "excel", "pandas", "numpy", "scikit-learn", "tensorflow", "pytorch", "machine learning",
  "deep learning", "nlp", "computer vision", "llm", "data science", "data engineering", "data analysis", "statistics",
  "etl", "data modeling", "data visualization", "aws", "azure", "google cloud", "docker", "kubernetes", "terraform",
  "ansible", "jenkins", "github actions", "gitlab", "ci/cd", "git", "linux", "bash", "devops", "sre", "observability",
  "monitoring", "security", "cybersecurity", "penetration testing", "iam", "networking", "tcp/ip", "testing",
  "unit testing", "test automation", "selenium", "cypress", "jest", "playwright", "qa", "mobile development", "ios",
  "android", "flutter", "embedded", "firmware", "system design", "distributed systems", "architecture", "performance",
  "accessibility", "figma", "sketch", "adobe xd", "photoshop", "illustrator", "indesign", "after effects", "premiere pro",
  "ux", "user research", "prototyping", "wireframing", "design systems", "product design", "graphic design",
  "salesforce", "hubspot", "sap", "oracle", "erp", "crm", "jira", "confluence", "notion", "wordpress", "shopify",
  // Business, marketing, finance
  "project management", "product management", "program management", "agile", "scrum", "kanban", "prince2", "pmp",
  "stakeholder management", "change management", "risk management", "strategy", "business analysis", "operations",
  "process improvement", "lean", "six sigma", "supply chain", "logistics", "procurement", "inventory management",
  "budget", "forecasting", "financial modeling", "financial analysis", "accounting", "bookkeeping", "audit", "tax",
  "ifrs", "gaap", "payroll", "invoicing", "compliance", "regulatory", "gdpr", "legal", "contracts", "negotiation",
  "sales", "b2b", "b2c", "saas", "account management", "business development", "lead generation", "cold calling",
  "customer success", "customer service", "marketing", "digital marketing", "content marketing", "email marketing",
  "seo", "sem", "ppc", "google ads", "google analytics", "social media", "copywriting", "content writing", "branding",
  "public relations", "events", "market research", "growth", "e-commerce", "recruitment", "hr", "onboarding",
  "training", "coaching", "employee relations", "talent management",
  // Healthcare, education, trades, hospitality
  "patient care", "nursing", "clinical", "pharmacy", "first aid", "cpr", "safeguarding", "teaching", "curriculum",
  "lesson planning", "tutoring", "hospitality", "food safety", "haccp", "health and safety", "forklift", "driving licence",
  "autocad", "solidworks", "revit", "bim", "electrical", "mechanical", "civil engineering", "construction", "maintenance",
  // Soft skills
  "leadership", "people management", "communication", "teamwork", "collaboration", "problem solving",
  "critical thinking", "time management", "attention to detail", "mentoring", "presentation", "public speaking",
  "customer focus", "adaptability", "ownership", "creativity", "organisation", "multitasking", "decision making",
  // Languages
  "english", "greek", "spanish", "french", "german", "italian", "portuguese", "dutch", "polish", "arabic", "chinese",
  "mandarin", "japanese", "russian", "turkish",
];

export const MUST_HEADINGS =
  /(requirements?|qualifications?|what you('|’)?ll need|what we('|’)?re looking for|must[- ]haves?|essential|you have|you bring|about you|who you are|required|απαιτήσεις|προσόντα|requisitos|exigences|anforderungen|requisiti|requisitos|vereisten|wymagania)/i;

export const NICE_HEADINGS =
  /(nice[- ]to[- ]haves?|bonus|preferred|desirable|pluses|a plus|would be great|extra points|good to have|επιθυμητά|deseable|souhaité|wünschenswert|gradito|desejável|pré|pluspunten|mile widziane)/i;

export const OTHER_HEADINGS =
  /(responsibilities|what you('|’)?ll do|the role|about (us|the company)|benefits|perks|we offer|what we offer|salary|compensation|how to apply|αρμοδιότητες|παροχές)/i;

export const SENIORITY: { re: RegExp; level: "junior" | "mid" | "senior" | "lead" }[] = [
  { re: /\b(head of|director|principal|staff|lead|manager)\b/i, level: "lead" },
  { re: /\b(senior|sr\.?)\b/i, level: "senior" },
  { re: /\b(junior|jr\.?|graduate|entry[- ]level|intern|trainee|apprentice)\b/i, level: "junior" },
  { re: /\b(mid|intermediate)\b/i, level: "mid" },
];
