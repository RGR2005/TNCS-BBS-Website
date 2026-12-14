/**
 * On-site assistant knowledge.
 *
 * This is deliberately not an external model: it answers from the same copy
 * the site publishes, so it costs nothing, works without a key and cannot
 * invent a price, a deadline or a project reference. When it does not know,
 * it says so and points at the enquiry form where a person replies.
 *
 * Retrieval: synonyms collapse word variants onto one key, the leading
 * question word (who / where / when / how much...) boosts the entries that
 * carry that intent, and when a second entry scores close behind the best,
 * both facts are composed into one reply so mixed questions ("how much and
 * how long") get one coherent answer.
 */

import { company } from "@/lib/site";

export type AssistantLink = { label: string; href: string };

export type AssistantReply = {
  answer: string;
  links: AssistantLink[];
  suggestions: string[];
  intent: string;
};

type Entry = {
  id: string;
  phrases?: string[];
  keywords: string[];
  /** Question words this entry answers: who, what, where, when, how, can, do, does, which. */
  tags?: string[];
  answer: string;
  links?: AssistantLink[];
  suggestions: string[];
};

const CONTACT = { label: "Request a quote", href: "/contact#quote" };
const SAMPLES = { label: "Open the drawing samples", href: "/services/rebar-shop-drawings" };
const SERVICES = { label: "See the services", href: "/services" };
const STANDARDS = { label: "Read the standards", href: "/standards" };

const COMMON = [
  "What services do you offer?",
  "Can I download a sample?",
  "What should I send to start?",
  "Which standards do you draw to?",
];

const ENTRIES: Entry[] = [
  {
    id: "hello",
    phrases: ["hello", "hi there", "good morning", "good afternoon", "good evening", "hey", "hi bbs"],
    keywords: ["hello", "hi", "hey", "greeting", "namaste"],
    tags: ["who", "what"],
    answer:
      "Hello. I am the BBS Rebar assistant. I can answer on the company, the services, the sample library, the standards we draw to, the process, the markets and what to send with an enquiry. I only answer from what this site publishes — for a scope, a person replies from the form.",
    links: [CONTACT, SERVICES],
    suggestions: COMMON,
  },
  {
    id: "thanks",
    phrases: ["thank you", "thanks", "thank", "bye", "goodbye", "see you", "that helps", "that is all"],
    keywords: ["thanks", "thank", "bye", "goodbye", "welcome"],
    answer:
      "You are welcome. If a question needs a person — a scope, a fee or a project date — the enquiry form reaches the detailing desk, and the reply comes within one working day.",
    links: [CONTACT],
    suggestions: COMMON,
  },
  {
    id: "company",
    phrases: ["tell me about", "about the company", "about your company", "who are you", "what is bbs", "what does bbs", "your firm", "your business", "company profile"],
    keywords: ["company", "firm", "business", "bbs", "rebar", "organisation", "organization", "about", "profile", "overview", "introduce", "background"],
    tags: ["who", "what"],
    answer:
      `${company.name} is a rebar detailing studio established in 2026, based in ${company.location}. It prepares rebar shop drawings, placing drawings and bar information for construction projects in the United States and Canada — one studio, two markets, and the work is the drawing.`,
    links: [{ label: "Who we are", href: "/about" }, SERVICES],
    suggestions: ["Where are you located?", "What services do you offer?", "Which markets do you work in?"],
  },
  {
    id: "founded",
    phrases: ["how old", "when founded", "when established", "when started", "when did you start", "years of experience", "how long have you been"],
    keywords: ["founded", "established", "started", "founding", "history", "experience", "old", "age", "since", "launch", "launched", "origin"],
    tags: ["when", "who"],
    answer:
      `${company.name} was established in 2026. It is a young studio in ${company.location}, set up to detail rebar for projects in the United States and Canada; every package is still checked by a second detailer before it is issued.`,
    links: [{ label: "Who we are", href: "/about" }],
    suggestions: ["Where are you located?", "What services do you offer?", "How does the process work?"],
  },
  {
    id: "team",
    phrases: ["how many people", "how many detailers", "your team", "who works", "staff"],
    keywords: ["team", "people", "detailers", "staff", "employees", "headcount", "engineers", "members", "size"],
    tags: ["who", "what"],
    answer:
      `The site describes one studio in ${company.location} rather than publishing a headcount. What it does commit to: every sheet is prepared by a detailer and checked by a second detailer who did not draw it, and nothing is issued unchecked. Ask the desk directly if you need the team behind a package named.`,
    links: [{ label: "How we work", href: "/about#how-we-work" }, CONTACT],
    suggestions: ["Do you check the drawings?", "How does the process work?"],
  },
  {
    id: "services",
    keywords: ["service", "services", "drawing", "drawings", "shop", "placing", "detailing", "produce", "offer", "bar", "work", "deliverable", "deliverables", "provide"],
    tags: ["what", "which"],
    answer:
      `${company.name} draws two things: rebar shop drawings — placing drawings, bar marks, sections and details a fixing crew works from — and bar information, the schedules, cutting lengths and weights the yard bends from. Revisions and drawing updates are part of both.`,
    links: [SERVICES, { label: "Rebar shop drawings", href: "/services/rebar-shop-drawings" }],
    suggestions: ["What should I send to start?", "How do revisions work?", "Which standards do you draw to?"],
  },
  {
    id: "samples",
    keywords: ["sample", "samples", "example", "examples", "library", "view", "preview", "see", "portfolio", "gallery", "demo", "demonstration"],
    tags: ["what", "where", "can", "which"],
    answer:
      "The sample library is grouped into three categories: rebar detailing, estimation detailing and bar bending schedules. Every sheet opens in a read-only sample room at full size with a watermark. Downloads are switched off; the signed, full-resolution set is shared on request.",
    links: [SAMPLES, CONTACT],
    suggestions: ["Can I download a sample?", "What is in estimation detailing?", "Are these real project drawings?"],
  },
  {
    id: "download",
    phrases: ["download", "save the sample", "print the sample", "save the file", "get the pdf"],
    keywords: ["download", "save", "pdf", "print", "copy", "export", "offline"],
    tags: ["can", "how"],
    answer:
      "Samples are view-only by design: sheets are served through a watermarked reader, the usual download controls are removed and no PDF is handed to the browser. If you need a full-resolution set for a live project, ask the desk and it is shared with your team directly.",
    links: [CONTACT, SAMPLES],
    suggestions: ["What should I send to start?", "What is in the sample library?"],
  },
  {
    id: "standards",
    keywords: ["standard", "standards", "code", "codes", "aci", "csa", "astm", "crsi", "aisc", "315", "a23", "a615", "a706", "s16", "specification", "spec"],
    tags: ["what", "which"],
    answer:
      "We draw to the project's named standard. For the US that is usually ACI 315 and CRSI practice, with ASTM A615/A706 bar material; for Canada, CSA A23.3 and CSA S16 where steel design applies. The project specification always decides the edition and any amendments.",
    links: [STANDARDS, SERVICES],
    suggestions: ["Can you detail to our title block?", "What should I send to start?", "Which markets do you work in?"],
  },
  {
    id: "process",
    keywords: ["process", "steps", "stage", "stages", "workflow", "procedure", "method", "pipeline"],
    tags: ["how"],
    answer:
      "The work runs in stages: brief and drawing review, a written scope, detailing, a check by a second detailer, issue with a transmittal naming the revision, then revisions. You see the same six stages on the Who We Are page.",
    links: [{ label: "See the six stages", href: "/about#how-we-work" }, CONTACT],
    suggestions: ["What do you need to start?", "How do revisions work?", "Do you check the drawings?"],
  },
  {
    id: "start",
    keywords: ["send", "need", "require", "start", "begin", "upload", "files", "dwg", "brief", "inputs", "handover"],
    tags: ["how", "what", "can"],
    answer:
      "Send the structural drawing set, the architectural set where it affects cover and set-downs, and the project standards: code, title block, units and layer naming. Add the dates you need the first package and any member list or schedule format you expect. If the set is not fully coordinated, send it anyway — the query log comes back with the gaps named.",
    links: [CONTACT],
    suggestions: ["How long does a set take?", "Which standards do you draw to?", "Can you work to our title block?"],
  },
  {
    id: "location",
    phrases: ["do you work in", "which countries", "where do you work", "where are you", "where is the company", "where located", "based in"],
    keywords: [
      "location", "where", "chennai", "india", "canada", "us", "usa", "america", "market", "markets",
      "timezone", "hours", "dubai", "uae", "gulf", "uk", "europe", "australia", "country", "countries", "address", "office", "based", "region", "regions", "international", "overseas",
    ],
    tags: ["where", "what"],
    answer:
      `The studio is in ${company.location}. The work is for projects in the United States and Canada; reviews are arranged in your working hours and files move securely. Projects outside the US and Canada are not taken on.`,
    links: [{ label: "About the studio", href: "/about" }, { label: "The two markets", href: "/about#markets" }],
    suggestions: ["How do reviews work across time zones?", "What should I send to start?", "Which standards do you draw to?"],
  },
  {
    id: "contact",
    phrases: ["how can i contact", "how to reach", "get in touch", "phone number", "email address", "speak to someone", "talk to a person"],
    keywords: ["contact", "email", "phone", "call", "talk", "whatsapp", "reach", "quote", "enquiry", "inquiry", "number", "message", "touch"],
    tags: ["how", "where"],
    answer:
      "The enquiry form reaches the detailing desk directly. Tell us the project, the code it is drawn to and when you need the first package; a person reads it and replies within one working day. If the settings on this site list an email or phone, those are shown below.",
    links: [CONTACT, { label: "Contact page", href: "/contact" }],
    suggestions: ["What should I send to start?", "How long does a set take?"],
  },
  {
    id: "price",
    phrases: ["how much", "how much does it cost", "what is the price", "your rates"],
    keywords: ["price", "pricing", "cost", "rate", "rates", "budget", "quote", "fee", "fees", "charge", "charges", "cheap", "expensive", "much", "quotation"],
    tags: ["how", "what"],
    answer:
      "Detailing is quoted after the scope is clear: member types, tonnage, drawing standard and the dates. There is no published rate card because two packages with the same tonnage can carry different work. Send the set and the desk replies with a written scope before anything starts.",
    links: [CONTACT],
    suggestions: ["What should I send to start?", "How long does a set take?"],
  },
  {
    id: "time",
    phrases: ["how long", "how fast", "how quickly", "when can you deliver", "when will i get"],
    keywords: ["time", "long", "turnaround", "deadline", "deadlines", "fast", "days", "weeks", "urgent", "delivery", "lead", "quick", "rush", "when"],
    tags: ["when", "how"],
    answer:
      "We do not publish a fixed turnaround. The schedule is agreed with the scope: when the set is complete, the dates you need the first package and how revisions will be handled. Send the drawing set with your dates and the desk answers with what can be done and when.",
    links: [CONTACT],
    suggestions: ["What should I send to start?", "How do revisions work?"],
  },
  {
    id: "revisions",
    keywords: ["revision", "revisions", "update", "updates", "change", "changes", "rev", "reissue", "cloud", "clouded", "rfi"],
    tags: ["how", "what"],
    answer:
      "Revised drawings are picked up against the issue you were given, the changes are clouded or listed in the transmittal, and a second detailer checks the reissued package. Each new issue names its revision so the site is never working from two versions.",
    links: [{ label: "Revisions and updates", href: "/services#revisions" }, CONTACT],
    suggestions: ["Do you check the drawings?", "What should I send to start?"],
  },
  {
    id: "quality",
    phrases: ["quality control", "who checks", "is it checked"],
    keywords: ["check", "checked", "quality", "review", "error", "mistake", "second", "detailer", "qc", "qa", "accuracy", "accurate"],
    tags: ["how", "what", "do"],
    answer:
      "Every package is checked by a second detailer before it is issued. The check is independent of the person who drew the sheets, and the transmittal names the revision that was issued.",
    links: [{ label: "How we work", href: "/about#how-we-work" }],
    suggestions: ["How do revisions work?", "What should I send to start?"],
  },
  {
    id: "estimation",
      keywords: ["estimation", "estimate", "estimating", "takeoff", "take-off", "quantity", "quantities", "weights", "tonnage", "costing"],
    tags: ["what", "which"],
    answer:
      "Estimation detailing is one of the sample categories: take-off and quantity sheets with bar lists, cut lengths and weights by member, so a package can be priced before it is detailed. There is also a live estimator on the bar information page — pick a bar size, drag the length and count, and the cut length, weight and tonnage follow.",
    links: [
      { label: "Try the live estimator", href: "/services/bar-bending-schedules#estimator" },
      SAMPLES,
      CONTACT,
    ],
    suggestions: ["Show me the sample library", "What is in bar bending schedules?"],
  },
  {
    id: "bbs",
    phrases: ["bar bending schedule", "what is bbs"],
    keywords: ["bbs", "bending", "schedule", "schedules", "cutting", "bend", "shape", "weight", "lengths"],
    tags: ["what"],
    answer:
      "Bar bending schedules are one of the sample categories: cutting and bending lists with bar marks, shape codes, lengths and weights — the schedule the workshop bends from.",
    links: [SAMPLES, { label: "Bar information and schedules", href: "/services/bar-bending-schedules" }],
    suggestions: ["Show me the sample library", "What is in rebar detailing?"],
  },
  {
    id: "real-samples",
    phrases: ["are these real", "real project", "actual project", "real drawings", "whose drawings"],
    keywords: ["real", "project", "client", "confidential", "published", "ndas", "actual", "genuine"],
    tags: ["do", "what"],
    answer:
      "No. Every sheet in the sample library is demonstration material prepared to show how a drawing, schedule and section are set out. None of it is issued for construction, and no client project is published without written permission.",
    links: [SAMPLES],
    suggestions: ["Can I download a sample?", "Show me the sample library"],
  },
  {
    id: "limits",
    phrases: ["do you design", "do you do design", "structural design", "do you supply", "can you procure", "do you construct", "what do you not do"],
    keywords: ["design", "designs", "structural", "engineer", "engineering", "procurement", "purchase", "purchasing", "supply", "supplying", "construct", "construction", "install", "not"],
    tags: ["do", "does", "can"],
    answer:
      "The scope is detailing and drafting only. BBS Rebar does not do structural design — bar size, grade and cover come from the engineer of record's drawings — and it does not procure, purchase or supply bar. The services page names exactly what is offered.",
    links: [SERVICES, STANDARDS],
    suggestions: ["What services do you offer?", "Which standards do you draw to?"],
  },
  {
    id: "software",
    phrases: ["which software", "what software", "do you use revit", "do you use autocad", "tekla"],
    keywords: ["software", "revit", "autocad", "tekla", "cad", "tool", "tools", "program", "model", "modelling", "modeling", "3d", "bim"],
    tags: ["what", "which", "do"],
    answer:
      "Issue is PDF, with DWG or the native model on request. The software used to prepare the drawings is not named on the site; if your project needs a specific tool or a model handover with the issue, name it in the enquiry and the desk confirms what is possible before the package starts.",
    links: [CONTACT, SERVICES],
    suggestions: ["What formats do you accept?", "What should I send to start?"],
  },
  {
    id: "files-format",
    phrases: ["what format", "file format", "which format", "title block", "your titleblock"],
    keywords: ["format", "formats", "file", "files", "titleblock", "title", "layers", "units", "dwg", "ifc", "layer"],
    tags: ["what", "which"],
    answer:
      "Send PDF or DWG. Include the title block you want, units, layer naming and the sheet size for the issue. If your team reviews in a particular format, say so in the enquiry and the first package follows it.",
    links: [CONTACT],
    suggestions: ["What should I send to start?", "Can you work to our title block?"],
  },
  {
    id: "units",
    phrases: ["imperial or metric", "do you use metric", "do you use imperial"],
    keywords: ["imperial", "metric", "unit", "units", "mm", "inch", "inches", "feet"],
    tags: ["what", "which"],
    answer:
      "Feet and inches on every drawing, for both US and Canadian projects: bar sizes, spacing, member sizes, cut lengths and weights. The units are confirmed with the scope before the first sheet, so nothing is redrawn because the presentation was wrong.",
    links: [{ label: "The two markets", href: "/about#markets" }, SERVICES],
    suggestions: ["Which standards do you draw to?", "What formats do you accept?"],
  },
  {
    id: "audience",
    phrases: ["who do you work for", "who are your clients", "who is it for"],
    keywords: ["fabricators", "fabricator", "contractors", "contractor", "clients", "client", "customers", "crew", "yard", "yards"],
    tags: ["who", "what"],
    answer:
      "Three kinds of teams use the work: rebar fabricators, who cut and bend to the schedule; structural engineers, who check the reinforcement detail against the design; and concrete contractors, who build the take-off and place the bars.",
    links: [{ label: "Who we are", href: "/about" }, SERVICES],
    suggestions: ["What services do you offer?", "What should I send to start?"],
  },
  {
    id: "security",
    phrases: ["is my data safe", "how do you share files", "is it confidential", "will you sign an nda"],
    keywords: ["secure", "security", "safe", "confidential", "confidentiality", "privacy", "private", "data", "share", "sharing", "transfer"],
    tags: ["how", "what"],
    answer:
      "Files move securely between the studio and the project team, reviews happen in your working hours, and no client project is published without written permission — the samples are demonstration sheets, not client work. If your project needs confidentiality terms agreed before the set moves, raise it in the enquiry and a person replies.",
    links: [CONTACT, SAMPLES],
    suggestions: ["Are these real project drawings?", "What should I send to start?"],
  },
  {
    id: "website",
    phrases: ["where can i find", "what is on this site", "site map", "sitemap", "navigate", "what pages", "this website", "your site", "your website"],
    keywords: ["site", "website", "page", "pages", "find", "navigate", "menu", "link", "links"],
    tags: ["where", "what"],
    answer:
      "The site has five sections: Home; Who We Are — the studio, the markets and the six-stage process; Services — rebar shop drawings and bar information & schedules; Drawing Samples — the demonstration library; and Contact — the enquiry form.",
    links: [
      { label: "Who we are", href: "/about" },
      SERVICES,
      SAMPLES,
    ],
    suggestions: ["Show me the sample library", "What services do you offer?"],
  },
  {
    id: "identity",
    phrases: ["are you a bot", "are you human", "are you ai", "is this ai", "who am i talking to"],
    keywords: ["assistant", "bot", "ai", "human", "person", "robot", "automated", "model", "chatgpt", "chatbot"],
    tags: ["who"],
    answer:
      "I am an automated assistant that answers from this site's published content — services, samples, standards, process, markets and contact. There is no external model and no account needed. A person replies on the enquiry form, and that is the place for a scope or a project question.",
    links: [CONTACT],
    suggestions: ["What services do you offer?", "What should I send to start?"],
  },
];

/**
 * Word variants collapsed onto one key before scoring, so "cost", "rates" and
 * "fees" all reach the price entry and "USA", "america" reach the US keywords.
 */
const SYNONYMS: Record<string, string> = {
  cost: "price",
  costs: "price",
  pricing: "price",
  rate: "price",
  fee: "price",
  fees: "price",
  charge: "price",
  charges: "price",
  budget: "price",
  cheap: "price",
  expensive: "price",
  quotation: "price",
  usa: "us",
  united: "us",
  states: "us",
  america: "us",
  american: "us",
  canadian: "canada",
  indian: "india",
  establishment: "founded",
  autocad: "software",
  revit: "software",
  tekla: "software",
  bim: "software",
  emails: "email",
  questions: "question",
};

function normalise(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
}

function tokens(value: string): string[] {
  return normalise(value)
    .split(" ")
    .filter((word) => word.length > 2)
    .map((word) => {
      const stem = word.length > 4 && word.endsWith("s") ? word.slice(0, -1) : word;
      return SYNONYMS[stem] ?? SYNONYMS[word] ?? stem;
    });
}

const QUESTION_WORDS = new Set(["who", "what", "where", "when", "how", "can", "do", "does", "which"]);

function score(entry: Entry, query: string, words: string[]): number {
  let value = 0;
  for (const phrase of entry.phrases ?? []) {
    if (query.includes(normalise(phrase))) value += 8;
  }
  const keys = new Set(entry.keywords.flatMap((keyword) => tokens(keyword)));
  for (const word of new Set(words)) {
    if (keys.has(word)) value += 3;
    else if ([...keys].some((key) => key.startsWith(word) || word.startsWith(key))) value += 1;
  }
  const lead = words[0];
  if (lead && QUESTION_WORDS.has(lead) && entry.tags?.includes(lead)) value += 4;
  return value;
}

function dedupe(links: AssistantLink[]): AssistantLink[] {
  const seen = new Set<string>();
  const out: AssistantLink[] = [];
  for (const link of links) {
    if (seen.has(link.href)) continue;
    seen.add(link.href);
    out.push(link);
  }
  return out.slice(0, 3);
}

const CONTACT_LINE = "Use the enquiry form and a person replies from the detailing desk.";

export function answerQuestion(
  message: string,
  contact: { email?: string | null; phone?: string | null } = {}
): AssistantReply {
  const query = normalise(message);
  const words = tokens(message);

  const ranked = ENTRIES.map((entry) => ({ entry, value: score(entry, ` ${query} `, words) }))
    .sort((a, b) => b.value - a.value);
  const bestScore = ranked[0]?.value ?? 0;
  const best = ranked[0]?.entry;
  const second = ranked.find(
    (item, index) => index > 0 && item.value >= Math.max(4, Math.round(bestScore * 0.7))
  )?.entry;

  if (!best || bestScore < 3) {
    return {
      intent: "fallback",
      answer:
        "I do not have that on the site yet. I can answer on the company, services, samples, standards, the process, markets, formats and what to send with an enquiry. For anything project-specific, a person replies from the form.",
      links: [CONTACT, SERVICES, SAMPLES],
      suggestions: COMMON,
    };
  }

  let answer =
    second && second.id !== best.id ? `${best.answer}\n\n${second.answer}` : best.answer;
  const links = dedupe([...(best.links ?? []), ...(second?.links ?? [])]);
  let intent = best.id;

  if (best.id === "contact" || second?.id === "contact") {
    const lines: string[] = [];
    const email = (contact.email ?? "").trim();
    const phone = (contact.phone ?? "").trim();
    if (email) lines.push(`Email: ${email}`);
    if (phone) lines.push(`Phone: ${phone}`);
    if (lines.length) {
      answer = `${answer}\n\n${CONTACT_LINE}\n${lines.join("\n")}`;
      intent = "contact";
    }
  }

  return {
    intent,
    answer,
    links,
    suggestions: best.suggestions,
  };
}
