import Link from "next/link";
import { t, type Copy } from "@/lib/copy";
import { audience } from "@/lib/site";
import { ArrowRight } from "./ui";

/* Three readers of one package, each drawn as the sheet that reader works
   from: the yard cuts to the schedule, the engineer checks the detail, the
   contractor takes the quantities off the plan. Captions are HTML, not SVG
   text, so they keep their size when the plate shrinks on a phone. The
   section sits on the dark band, so the art reads from the ink token. */

const BAR = "var(--accent)";
const MONO = "var(--font-plex), monospace";

const SCHEDULE_ROWS = [
  { mark: "B01", size: "#5", qty: "24", cut: "18'-4\"", shape: "M136 62 H172 v-10" },
  { mark: "B02", size: "#6", qty: "18", cut: "22'-0\"", shape: "M136 90 H168 l14 -13" },
  { mark: "B03", size: "#4", qty: "36", cut: "6'-9\"", shape: "M138 100 v12 h40 v-12" },
  { mark: "B04", size: "#5", qty: "12", cut: "9'-2\"", shape: "M136 130 H172 v10" },
];

function Schedule() {
  return (
    <g>
      <rect x="16" y="18" width="288" height="128" fill="none" stroke="currentColor" strokeWidth="1" />
      <line x1="16" y1="42" x2="304" y2="42" stroke="currentColor" strokeWidth="1" />
      <g stroke="currentColor" strokeWidth="0.6" strokeOpacity="0.45">
        {[68, 94, 120].map((y) => (
          <line key={y} x1="16" y1={y} x2="304" y2={y} />
        ))}
        {[84, 126, 222, 258].map((x) => (
          <line key={x} x1={x} y1="42" x2={x} y2="146" />
        ))}
      </g>
      <g fontFamily={MONO} fontSize="9" letterSpacing="0.9" fill="currentColor" fillOpacity="0.85">
        <text x="24" y="34">MARK</text>
        <text x="92" y="34">SIZE</text>
        <text x="134" y="34">SHAPE</text>
        <text x="232" y="34">QTY</text>
        <text x="264" y="34">CUT</text>
      </g>
      {SCHEDULE_ROWS.map((row, i) => {
        const y = 42 + i * 26 + 16;
        return (
          <g key={row.mark}>
            <g fontFamily={MONO} fontSize="9" letterSpacing="0.5" fill="currentColor">
              <text x="24" y={y}>{row.mark}</text>
              <text x="92" y={y}>{row.size}</text>
              <text x="232" y={y}>{row.qty}</text>
              <text x="264" y={y}>{row.cut}</text>
            </g>
            <path d={row.shape} stroke={BAR} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      })}
      <g stroke={BAR} strokeWidth="0.8">
        <line x1="136" y1="156" x2="176" y2="156" />
        <line x1="136" y1="152" x2="136" y2="160" />
        <line x1="176" y1="152" x2="176" y2="160" />
      </g>
      <text x="182" y="159" fontFamily={MONO} fontSize="8.5" letterSpacing="0.8" fill="currentColor" fillOpacity="1">
        CUT LENGTH
      </text>
    </g>
  );
}

function SectionDetail() {
  return (
    <g>
      <rect x="30" y="56" width="260" height="70" fill="none" stroke="currentColor" strokeWidth="1" strokeOpacity="0.85" />
      <g stroke={BAR} strokeWidth="1" strokeOpacity="0.55">
        {[50, 78, 106, 134, 162, 190, 218, 246, 268].map((x) => (
          <line key={x} x1={x} y1="60" x2={x} y2="122" />
        ))}
      </g>
      <g stroke={BAR} strokeWidth="2" strokeLinecap="round">
        <line x1="42" y1="66" x2="278" y2="66" />
        <line x1="42" y1="71" x2="278" y2="71" />
        <line x1="42" y1="110" x2="278" y2="110" />
        <line x1="42" y1="114.5" x2="278" y2="114.5" />
        <line x1="42" y1="119" x2="278" y2="119" />
      </g>
      <g stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 3" strokeOpacity="0.7">
        <line x1="228" y1="64" x2="236" y2="42" />
        <line x1="250" y1="110" x2="250" y2="140" />
        <line x1="60" y1="62" x2="70" y2="42" />
      </g>
      <g fontFamily={MONO} fontSize="9" letterSpacing="0.8" fill="currentColor">
        <text x="240" y="36">2-#5 TOP</text>
        <text x="44" y="36">#4 @ 8&quot; c/c</text>
        <text x="214" y="152">3-#6 BOTTOM</text>
        <text x="30" y="152" fillOpacity="1">COVER 1-1/2&quot;</text>
      </g>
      <text x="30" y="166" fontFamily={MONO} fontSize="8.5" letterSpacing="0.8" fill="currentColor" fillOpacity="1">
        SECTION A-A
      </text>
    </g>
  );
}

const TAKEOFF = [
  { mark: "M1", qty: "24", lb: "1,180" },
  { mark: "M2", qty: "18", lb: "940" },
  { mark: "M3", qty: "36", lb: "610" },
];

function Plan() {
  return (
    <g>
      <text x="14" y="20" fontFamily={MONO} fontSize="8.5" letterSpacing="1" fill="currentColor" fillOpacity="0.85">
        LEVEL 02
      </text>
      <rect x="14" y="26" width="164" height="122" fill="none" stroke="currentColor" strokeWidth="1" strokeOpacity="0.85" />
      <defs>
        <clipPath id="about-plan-area">
          <rect x="14" y="26" width="164" height="122" />
        </clipPath>
      </defs>
      <g clipPath="url(#about-plan-area)">
        <g stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.4">
          {[36, 60, 84, 108, 132, 156].map((x) => (
            <line key={x} x1={x} y1="26" x2={x} y2="148" />
          ))}
        </g>
        <g stroke={BAR} strokeWidth="1.8" strokeLinecap="round">
          {[44, 62, 80, 98, 116, 134].map((y) => (
            <line key={y} x1="14" y1={y} x2="178" y2={y} />
          ))}
        </g>
      </g>
      <text x="14" y="166" fontFamily={MONO} fontSize="8.5" letterSpacing="0.8" fill="currentColor" fillOpacity="1">
        1/2&quot; @ 8&quot; EACH WAY
      </text>
      <rect x="192" y="26" width="116" height="122" fill="none" stroke="currentColor" strokeWidth="1" strokeOpacity="0.85" />
      <text x="200" y="42" fontFamily={MONO} fontSize="8.5" letterSpacing="1.1" fill="currentColor" fillOpacity="0.85">
        TAKE-OFF
      </text>
      <line x1="192" y1="48" x2="308" y2="48" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.45" />
      <g fontFamily={MONO} fontSize="9" letterSpacing="0.6" fill="currentColor">
        {TAKEOFF.map((row, i) => {
          const y = 66 + i * 20;
          return (
            <g key={row.mark}>
              <text x="200" y={y}>{row.mark}</text>
              <text x="236" y={y}>{row.qty}</text>
              <text x="302" y={y} textAnchor="end">{row.lb}</text>
            </g>
          );
        })}
      </g>
      <line x1="192" y1="128" x2="308" y2="128" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.45" />
      <g fontFamily={MONO} fontSize="9" letterSpacing="0.8" fill={BAR}>
        <text x="200" y="143">TOTAL</text>
        <text x="302" y="143" textAnchor="end">2,730</text>
      </g>
      <text x="200" y="158" fontFamily={MONO} fontSize="7.5" letterSpacing="1" fill="currentColor" fillOpacity="1">
        LB
      </text>
    </g>
  );
}

const ART = [Schedule, SectionDetail, Plan];

export function AboutAudience({ copy, className = "" }: { copy?: Copy; className?: string }) {
  return (
    <ul className={`grid gap-px border border-line bg-line md:grid-cols-3 ${className}`}>
      {audience.map(({ no, title, body, sheet, points, href, cta }, i) => {
        const Art = ART[i] ?? Schedule;
        return (
          <li key={href} className="group bg-bg">
            <Link
              href={href}
              className="flex h-full flex-col p-5 outline-none transition-colors group-hover:bg-surface group-focus-visible:bg-surface group-focus-visible:ring-1 group-focus-visible:ring-inset group-focus-visible:ring-accent"
            >
              <div className="flex items-baseline justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.18em] text-faint">
                <span data-field={`about.audience.${i}.no`}>{no}</span>
                <span data-field={`about.audience.${i}.sheet`} className="text-right">
                  {t(copy, `about.audience.${i}.sheet`, sheet)}
                </span>
              </div>
              <div className="mt-4 border border-line bg-bg-deep p-3">
                <svg
                  viewBox="0 0 320 180"
                  aria-hidden
                  className="block aspect-[16/9] w-full text-ink/75 transition-colors duration-200 group-hover:text-ink group-focus-visible:text-ink"
                >
                  <Art />
                </svg>
              </div>
              <h3 className="t-h3 mt-5 text-ink" data-field={`about.audience.${i}.title`}>
                {t(copy, `about.audience.${i}.title`, title)}
              </h3>
              <p className="mt-2 text-[15px] leading-[1.6] text-muted" data-field={`about.audience.${i}.body`}>
                {t(copy, `about.audience.${i}.body`, body)}
              </p>
              <ul className="mt-4 space-y-2">
                {points.map((point, p) => (
                  <li key={point} className="flex gap-2.5 text-[13px] leading-snug text-ink-2">
                    <span aria-hidden className="mt-[7px] h-px w-3 shrink-0 bg-accent" />
                    <span data-field={`about.audience.${i}.point${p}`}>{t(copy, `about.audience.${i}.point${p}`, point)}</span>
                  </li>
                ))}
              </ul>
              <span className="mt-auto inline-flex items-center gap-2 pt-5 font-mono text-[12px] uppercase tracking-[0.14em] text-faint transition-colors group-hover:text-accent group-focus-visible:text-accent">
                <span data-field={`about.audience.${i}.cta`}>{t(copy, `about.audience.${i}.cta`, cta)}</span>
                <ArrowRight size={14} />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
