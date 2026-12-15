export const company = {
  name: "BBS Rebar",
  wordmarkPrimary: "BBS",
  wordmarkSecondary: "REBAR",
  location: "India",
  tagline: "Rebar detailing for US & Canadian projects",
  serviceLine: "Rebar detailing · placing drawings · bar information",
};

/** Canonical origin for metadata, sitemap and structured data. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://bbsrebar.shop").replace(/\/$/, "");

export type NavItem = {
  label: string;
  href: string;
  blurb: string;
  children?: { label: string; href: string; blurb: string }[];
};

export const nav: NavItem[] = [
  {
    label: "Home",
    href: "/",
    blurb: "Rebar detailing for projects in the US and Canada.",
  },
  {
    label: "Who We Are",
    href: "/about",
    blurb: "One studio in India, two project markets, a six-stage process you can audit.",
  },
  {
    label: "Services",
    href: "/services",
    blurb: "Rebar detailing, placing drawings and bar information.",
    children: [
      {
        label: "Rebar shop drawings",
        href: "/services/rebar-shop-drawings",
        blurb: "Placing drawings, bar marks, sections and details for the crew on the deck.",
      },
      {
        label: "Bar information & schedules",
        href: "/services/bar-bending-schedules",
        blurb: "Bar schedules, cutting lengths and weights the yard can work from.",
      },
    ],
  },
  {
    label: "Drawing Samples",
    href: "/samples",
    blurb: "The demonstration set — what a BBS Rebar sheet looks like.",
  },
  {
    label: "Contact",
    href: "/contact",
    blurb: "Request a quote, or ask a question about a drawing set.",
  },
];

/** The one primary action, shared by the header, footer and closing sections. */
export const quoteHref = "/contact#quote";

export const standardsRefs = [
  {
    code: "ACI 315",
    scope: "US detailing practice",
    body: "The reference for how US rebar placing drawings, bar marks and details are presented. Project specifications decide where it applies and what amendments the engineer of record adds.",
  },
  {
    code: "CRSI",
    scope: "US detailing guidance",
    body: "The Reinforcing Steel Institute manuals cover bar geometry, standard hooks, bend deductions and placing tolerances. We follow the edition named in the project documents.",
  },
  {
    code: "ASTM A615 / A706",
    scope: "US bar material",
    body: "The material standards for carbon-steel and low-alloy reinforcing bar. Bar size, grade and coating come from the structural notes, not from us.",
  },
  {
    code: "CSA A23.3",
    scope: "Canadian design and detailing",
    body: "The Canadian code for concrete design, with its own hook, lap, cover and development provisions. Canadian packages are detailed to it and to the project's supplementary specifications.",
  },
];

export const workflow = [
  {
    no: "01",
    title: "Project brief",
    body: "You send the structural set, the architectural set where it affects cover and set-downs, and the project standards: code, title block, units, layering and naming.",
    out: "A written scope, a schedule and a named query list.",
  },
  {
    no: "02",
    title: "Drawing review",
    body: "The set is read against itself before any bar is drawn — grids, levels, sections, schedules and general notes. Gaps and contradictions are listed rather than guessed.",
    out: "A query log for the engineer of record.",
  },
  {
    no: "03",
    title: "Detailing",
    body: "Bars are placed member by member in the rebar model, with laps, hooks, bend radii and cover to the project's standard. Every bar receives a mark.",
    out: "Placing drawings and bar marks for review.",
  },
  {
    no: "04",
    title: "Checking",
    body: "A second detailer checks every sheet against the structural drawings and the model before issue. The check is recorded, and nothing is issued unchecked.",
    out: "A checked sheet with its check record.",
  },
  {
    no: "05",
    title: "Issue",
    body: "Sheets, schedules and bar lists are issued in the formats the project needs, with a transmittal that names the revision and what changed.",
    out: "Issued drawings, schedules and a transmittal.",
  },
  {
    no: "06",
    title: "Revisions",
    body: "Revised drawings are compared against the issue they replace. The affected marks and sheets are updated, rechecked and reissued as one package.",
    out: "A revision package with a change list.",
  },
];

/** The six stages as the Who We Are page tells them; workflow still feeds the home page. */
export const roadmap = [
  {
    no: "01",
    title: "Share requirements",
    body: "You send the structural set, the architectural set where it affects cover and set-downs, and the project standards: code, title block, units, layering and naming.",
    out: "The full set, with the project standards attached.",
  },
  {
    no: "02",
    title: "Define the scope",
    body: "Scope, sheet list, bar-mark convention and schedule format are agreed in writing before a bar is drawn, so the first package matches what the project expects.",
    out: "A written scope, a schedule and a named query list.",
  },
  {
    no: "03",
    title: "Review information",
    body: "The set is read against itself before any bar is drawn — grids, levels, sections, schedules and general notes. Gaps and contradictions are listed rather than guessed.",
    out: "A query log for the engineer of record.",
  },
  {
    no: "04",
    title: "Prepare details",
    body: "Bars are placed member by member, with laps, hooks, bend radii and cover to the project's standard. Every bar receives a mark, and the schedule is built from the same marks.",
    out: "Placing drawings and bar marks for review.",
  },
  {
    no: "05",
    title: "Review and revise",
    body: "A second detailer checks every sheet against the structural drawings and the model before issue. Comments are worked back in, and nothing is issued unchecked.",
    out: "A checked sheet with its check record.",
  },
  {
    no: "06",
    title: "Deliver the package",
    body: "Sheets, schedules and bar lists are issued in the formats the project needs, with a transmittal that names the revision and what changed. A later revision is compared against the issue it replaces.",
    out: "Issued drawings, schedules and a transmittal.",
  },
];

export const faqs = [  {
    q: "Do you work only on US and Canadian projects?",
    a: "The studio is in India, and the work is for projects in the United States and Canada. Files move securely, reviews happen in your working hours, and everything you need is issued as drawings and schedules you can download.",
  },
  {
    q: "What do you need to start?",
    a: "The structural drawing set, the architectural set where it affects cover and set-downs, and the project standards — code, title block, units and layer naming. If the set is not fully coordinated, send it anyway; the query log comes back with the gaps named.",
  },
  {
    q: "Are the samples real project drawings?",
    a: "No. Every sheet in the Drawing Samples section is demonstration material, prepared to show how a drawing, schedule and section are set out. None of it is issued for construction, and no client project is published without written permission.",
  },
  {
    q: "Can I review a drawing example?",
    a: "Yes. Visit Drawing Samples to open the demonstration set, then tell us what your project needs. If it helps, we can also discuss the presentation, sheet size and bar-mark convention you expect before the first package starts.",
  },
];

export type Audience = {
  no: string;
  title: string;
  body: string;
  /** The sheet this reader works from, printed above the drawing. */
  sheet: string;
  points: string[];
  href: string;
  cta: string;
};

export const audience: Audience[] = [
  {
    no: "01",
    title: "Rebar fabricators",
    body: "Accurate bar bending schedules and cutting details for efficient fabrication.",
    sheet: "Bending schedule",
    points: [
      "Bar mark, size, shape code and cut length on every line",
      "Bending details at the radius your bar bender runs",
      "Schedule checked against the placing drawing before issue",
    ],
    href: "/services/bar-bending-schedules",
    cta: "See the schedule",
  },
  {
    no: "02",
    title: "Structural engineers",
    body: "Detailed reinforcement drawings based on structural design specifications.",
    sheet: "Reinforcement drawing",
    points: [
      "Sections, bar marks and lap lengths to the engineer of record's details",
      "Cover, spacing and development lengths stated, not implied",
      "Deviation and query log issued with every package",
    ],
    href: "/services/rebar-shop-drawings",
    cta: "See a drawing set",
  },
  {
    no: "03",
    title: "Concrete contractors",
    body: "Clear reinforcement layouts and quantity schedules for effective project planning.",
    sheet: "Quantity take-off",
    points: [
      "Placing drawings by level with a bar-mark index",
      "Weight of each mark, ready to price the package",
      "Revision block so the crew builds to the right sheet",
    ],
    href: "/contact",
    cta: "Ask for a package",
  },
];

export const markets = [
  {
    code: "US",
    title: "United States",
    body: "Detailing presentation to ACI 315 with CRSI guidance, and material taken from ASTM A615 or A706 as the project specifies.",
    notes: [
      "Feet and inches as standard",
      "Detailer works to the project title block",
      "Engineer of record's amendments govern",
    ],
  },
  {
    code: "CA",
    title: "Canada",
    body: "Detailing and bar information to CSA A23.3 and the project's supplementary specifications, drawn in feet and inches throughout.",
    notes: [
      "Feet and inches as standard",
      "Provincial amendments handled per project",
      "CSA S16 read with the structural steel scope",
    ],
  },
];

/** Where the retired routes send readers now; the redirects live in next.config.ts. */
export const movedRoutes = [
  { from: "/process", to: "/about#how-we-work" },
  { from: "/coverage", to: "/about#markets" },
  { from: "/who-we-are", to: "/about" },
  { from: "/projects", to: "/samples" },
  { from: "/drawings", to: "/samples/continuous-footing" },
];
