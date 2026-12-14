import Link from "next/link";
import { ArrowRight, CheckMark } from "./ui";

const DELIVERABLES = [
  {
    n: "01",
    name: "Shop drawings",
    line: "Placing plans, sections and bar marks for every member, drawn to ACI 315, CRSI, ASTM or CSA A23.3.",
    tag: "PDF · DWG",
  },
  {
    n: "02",
    name: "Bar bending schedule",
    line: "Shape codes, bend deductions, cut lengths and weights, with waste shown against every bar mark.",
    tag: "XLSX · CSV",
  },
  {
    n: "03",
    name: "Cut list",
    line: "The same bars sequenced into bundles your yard can cut and tag without re-sorting on the floor.",
    tag: "By bundle",
  },
  {
    n: "04",
    name: "Clash report",
    line: "Rebar run against MEP, openings and embedments, with the fix modelled before the sheet is issued.",
    tag: "NWD · PDF",
  },
];

const PROOF = [
  { value: "24 h", label: "First trial BBS from a clean set" },
  { value: "98.6%", label: "First-pass approval, last 12 months" },
  { value: "214", label: "Packages in the record" },
  { value: "2", label: "Detailers on every sheet" },
];

/**
 * Client-facing replacement for the old process bands: what the client
 * receives, what it is worth, and the one action worth taking next.
 */
export function DeliverablesBand({ copy }: { copy?: Record<string, string> }) {
  return (
    <section id="deliverables" className="relative scroll-mt-24 border-y border-line bg-bg">
      <div className="shell relative z-10 py-20 md:py-28">
        <div className="grid gap-12 lg:grid-cols-[1.12fr_0.88fr] lg:gap-16">
          <div>
            <p className="t-label flex items-center gap-2 text-faint">
              <span className="h-1.5 w-1.5 bg-accent" aria-hidden />
              <span data-field="home.deliverables.eyebrow">
                {copy?.["home.deliverables.eyebrow"] || "What lands on your desk"}
              </span>
            </p>

            <h2 className="t-h2 mt-5 max-w-[22ch] text-ink">
              <span data-field="home.deliverables.heading">
                {copy?.["home.deliverables.heading"] || "Four documents. One mark per bar"}
              </span>
              <span className="text-accent">.</span>
            </h2>

            <p className="mt-5 max-w-[52ch] text-[15px] leading-[1.7] text-ink-2 md:text-base">
              <span data-field="home.deliverables.lead">
                {copy?.["home.deliverables.lead"] ||
                  "Every package leaves as one set your site can build from — drawings, schedule, cut list and clash report, all keyed to the same bar marks, so a bar on the drawing is the bar on the schedule and the bar in the bundle."}
              </span>
            </p>

            <ul className="mt-10 border-t border-line">
              {DELIVERABLES.map((item) => (
                <li
                  key={item.n}
                  className="grid grid-cols-[auto_1fr] items-start gap-x-5 gap-y-1 border-b border-line py-5 sm:grid-cols-[auto_1fr_auto]"
                >
                  <span className="tnum pt-0.5 font-mono text-[11px] tracking-[0.16em] text-accent">
                    {item.n}
                  </span>
                  <div>
                    <p className="text-[15px] font-medium text-ink">
                      <span data-field={`home.deliverables.item${item.n}Name`}>
                        {copy?.[`home.deliverables.item${item.n}Name`] || item.name}
                      </span>
                    </p>
                    <p className="mt-1 max-w-[46ch] text-[13px] leading-relaxed text-muted">
                      <span data-field={`home.deliverables.item${item.n}Line`}>
                        {copy?.[`home.deliverables.item${item.n}Line`] || item.line}
                      </span>
                    </p>
                  </div>
                  <span className="col-start-2 mt-1 text-[10px] uppercase tracking-[0.18em] text-faint sm:col-start-3 sm:mt-1.5 sm:text-right">
                    <span data-field={`home.deliverables.item${item.n}Tag`}>
                      {copy?.[`home.deliverables.item${item.n}Tag`] || item.tag}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:pt-14">
            <div className="border border-line bg-surface p-6 md:p-7">
              <p className="t-label text-faint">
                <span data-field="home.record.label">
                  {copy?.["home.record.label"] || "The record"}
                </span>
              </p>

              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-7">
                {PROOF.map((fact, i) => (
                  <div key={fact.label}>
                    <dt className="tnum font-display text-[clamp(1.8rem,1.4rem+1.2vw,2.4rem)] leading-none text-ink">
                      <span data-field={`home.record.fact${i + 1}Value`}>
                        {copy?.[`home.record.fact${i + 1}Value`] || fact.value}
                      </span>
                    </dt>
                    <dd className="mt-2 text-[11px] leading-snug text-muted">
                      <span data-field={`home.record.fact${i + 1}Label`}>
                        {copy?.[`home.record.fact${i + 1}Label`] || fact.label}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-7 flex flex-col gap-3 border-t border-line pt-6">
                <Link href="/drawings" className="btn btn-primary group w-full justify-center">
                  <span data-field="home.record.ctaPrimary">
                    {copy?.["home.record.ctaPrimary"] || "Open the sample set"}
                  </span>
                  <ArrowRight size={14} />
                </Link>
                <Link href="/contact" className="btn btn-ghost w-full justify-center">
                  <span data-field="home.record.ctaSecondary">
                    {copy?.["home.record.ctaSecondary"] || "Request a trial BBS"}
                  </span>
                </Link>
                <p className="mt-1 flex items-start gap-2 text-[11px] leading-snug text-faint">
                  <span className="mt-px text-accent">
                    <CheckMark size={11} />
                  </span>
                  <span data-field="home.record.note">
                    {copy?.["home.record.note"] ||
                      "A clean drawing set returns a trial schedule in one working day."}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
