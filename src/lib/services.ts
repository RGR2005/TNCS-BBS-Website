export type Service = {
  slug: string;
  no: string;
  title: string;
  short: string;
  lead: string;
  image: string;
  alt: string;
  /** Sample library category (sample_categories.slug) this service answers for. */
  categories: string[];
  facts: { value: string; label: string }[];
  intro: string[];
  scope: string[];
  inputs: string[];
  specs: [string, string][];
};

/**
 * Only the services the owner has confirmed are listed here. Take-off and
 * estimating, BIM coordination and structural steel detailing were removed
 * from the published site until the owner confirms they are offered; their
 * old URLs are handled in next.config.ts, not silently deleted.
 */
export const services: Service[] = [
  {
    slug: "rebar-shop-drawings",
    no: "01",
    title: "Rebar shop drawings",
    short: "Placing drawings, bar marks and sections",
    lead: "Placing drawings, bar marks, sections and details that a crew can build from, drawn to the project's code and title block.",
    image: "/drawings/continuous-footing/sheet-1-preview.webp",
    alt: "Demonstration rebar placing drawing sheet with bar marks and a section",
    categories: ["rebar-detailing"],
    facts: [
      { value: "ACI 315", label: "US presentation" },
      { value: "CSA A23.3", label: "Canadian presentation" },
      { value: "Checked", label: "Second detailer, every sheet" },
    ],
    intro: [
      "A placing drawing has one job: let the crew put the right bar in the right place without stopping to interpret it. Bar marks, sections, lap and hook details and the notes that go with them are set out so they read on a deck.",
      "Sheets are drawn to the code the project is specified to and to your title block, units and layer naming. The presentation is agreed before the first sheet, so nothing has to be redrawn because the border was wrong.",
    ],
    scope: [
      "Placing drawings with bar marks",
      "Sections and enlarged details",
      "Lap, hook and bend details to the project code",
      "Bar marks cross-referenced to the schedule",
      "Sheet index and issue transmittal",
      "Revisions picked up and reissued as a package",
    ],
    inputs: [
      "Structural drawing set, current issue",
      "Architectural set where it affects cover and set-downs",
      "Project standards: code, title block, units and layers",
      "Any agreed bar-mark and naming convention",
    ],
    specs: [
      ["Codes", "ACI 315 and CRSI guidance for US work; CSA A23.3 for Canadian work"],
      ["Units", "Feet and inches on every sheet: bar sizes, spacing, lengths and weights"],
      ["Format", "PDF for issue; DWG or the native model on request"],
      ["Checking", "A second detailer checks each sheet before issue"],
      ["Revisions", "Marked revision, rechecked and reissued with a change list"],
      ["Scope limit", "Detailing and drafting, not structural design"],
    ],
  },
  {
    slug: "bar-bending-schedules",
    no: "02",
    title: "Bar information & schedules",
    short: "Bar schedules, cutting lengths and weights",
    lead: "Bar schedules and bar information a yard can cut and bend from, cross-referenced to the placing drawings.",
    image: "/drawings/continuous-footing/sheet-3-preview.webp",
    alt: "Demonstration bar bending schedule with bar marks, shapes, lengths and weights",
    categories: ["estimation-detailing", "bar-bending-schedules"],
    facts: [
      { value: "Per mark", label: "Shape, length, weight" },
      { value: "Cross-checked", label: "Against the placing drawings" },
      { value: "Yard-ready", label: "Format agreed at kick-off" },
    ],
    intro: [
      "The schedule is what the yard actually works from, so every line has to be traceable: bar mark, shape, size, length, quantity and weight, all matching the drawing it came from.",
      "Totals are reconciled against the placing drawings before issue. If a revision changes a mark, the schedule is reissued as a marked revision rather than an unlabelled replacement.",
    ],
    scope: [
      "Bar schedules by member and by bar mark",
      "Bar shapes with bending dimensions",
      "Cutting lengths and weights per mark",
      "Quantity totals for procurement",
      "Schedule revisions tied to drawing revisions",
      "Yard format agreed at the start of the package",
    ],
    inputs: [
      "Placing drawings or the structural set the schedule is built from",
      "Bar-mark convention and shape-code standard in use",
      "Yard or fabricator format, if fixed",
      "Tolerances or bend-deduction rules the project requires",
    ],
    specs: [
      ["Basis", "Built from, and checked against, the placing drawings"],
      ["Content", "Bar mark, size, shape, bending dimensions, length, quantity, weight"],
      ["Format", "Spreadsheet and PDF; your own template if supplied"],
      ["Checking", "Totals reconciled before issue"],
      ["Revisions", "Marked revision with a change list"],
      ["Scope limit", "Bar information, not procurement or purchasing"],
    ],
  },
];

export function getService(slug: string) {
  return services.find((s) => s.slug === slug);
}

/**
 * The service pages a sample category is filed to. A category with no service
 * here has no public page at all, so the file library warns the owner instead
 * of letting a published set sit unpublished in practice.
 */
export function servicesForCategory(slug: string): Service[] {
  return services.filter((service) => service.categories.includes(slug));
}
