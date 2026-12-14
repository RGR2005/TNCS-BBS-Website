"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { t, type Copy } from "@/lib/copy";
import { ArrowRight, CheckMark } from "./ui";

/** ASTM A615 bar data: size, nominal diameter (in) and nominal weight (lb/ft). */
const BARS = [
  { size: "#3", dia: 0.375, lb: 0.376 },
  { size: "#4", dia: 0.5, lb: 0.668 },
  { size: "#5", dia: 0.625, lb: 1.043 },
  { size: "#6", dia: 0.75, lb: 1.502 },
  { size: "#8", dia: 1, lb: 2.67 },
  { size: "#10", dia: 1.27, lb: 4.303 },
] as const;

/**
 * Standard end hooks are carried as a single 20d allowance on the cut length —
 * the quick take-off convention. Laps, waste and bend deductions are excluded;
 * the note under the figures says so.
 */
const HOOK_D = 20;

type Mark = {
  id: number;
  name: string;
  member: string;
  size: string;
  lengthFt: number;
  count: number;
  hooks: boolean;
};

/** The sample estimate: three elements, one bar group each. */
const SEED: Mark[] = [
  { id: 1, name: "F1", member: "Footings", size: "#5", lengthFt: 20, count: 115, hooks: false },
  { id: 2, name: "W1", member: "Walls", size: "#4", lengthFt: 16, count: 173, hooks: false },
  { id: 3, name: "S1", member: "Slabs", size: "#4", lengthFt: 12, count: 405, hooks: false },
];

const barFor = (size: string) => BARS.find((b) => b.size === size) ?? BARS[2];
const hookFt = (size: string, hooks: boolean) =>
  hooks ? (HOOK_D * barFor(size).dia) / 12 : 0;
const cutFor = (size: string, lengthFt: number, hooks: boolean) =>
  lengthFt + hookFt(size, hooks);
const weightFor = (mark: Pick<Mark, "size" | "lengthFt" | "count" | "hooks">) =>
  cutFor(mark.size, mark.lengthFt, mark.hooks) * barFor(mark.size).lb * mark.count;

const ftLabel = (n: number) => n.toFixed(2);
const lbLabel = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const tonLabel = (n: number) => (n / 2000).toFixed(3);
const shapeOf = (hooks: boolean) => (hooks ? "Hooked" : "Straight");

function Slider({
  id,
  label,
  display,
  value,
  min,
  max,
  step,
  onChange,
}: {
  id: string;
  label: string;
  display: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="t-label text-faint">
          {label}
        </label>
        <span className="tnum font-display text-lg leading-none text-accent">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={display}
        onChange={(event) => onChange(Number(event.target.value))}
        className="range-accent mt-3 w-full"
        style={{ "--fill": `${fill}%` } as CSSProperties}
      />
    </div>
  );
}

/**
 * The live quick estimator: pick a bar size, drag the member length and the bar
 * count, and the cut length, weight and tonnage follow. A mark can be dropped
 * into the schedule underneath, which totals the package the way a bar bending
 * schedule does — same numbers, same rules, no page reload.
 */
export function QuickEstimator({ copy }: { copy: Copy }) {
  const [sizeIndex, setSizeIndex] = useState(2);
  const [lengthFt, setLengthFt] = useState(16);
  const [count, setCount] = useState(10);
  const [hooks, setHooks] = useState(true);
  const [marks, setMarks] = useState<Mark[]>(SEED);

  const bar = BARS[sizeIndex];
  const cut = cutFor(bar.size, lengthFt, hooks);
  const perBar = cut * bar.lb;
  const groupWeight = perBar * count;
  const hookExtra = hookFt(bar.size, hooks);

  const totals = useMemo(() => {
    const weight = marks.reduce((sum, mark) => sum + weightFor(mark), 0);
    return { weight, bars: marks.reduce((sum, mark) => sum + mark.count, 0) };
  }, [marks]);

  const addMark = () => {
    setMarks((prev) => [
      ...prev,
      {
        id: Math.max(0, ...prev.map((m) => m.id)) + 1,
        name: `M${prev.length + 1}`,
        member: "Added",
        size: bar.size,
        lengthFt,
        count,
        hooks,
      },
    ]);
  };

  return (
    <div className="rounded-xl border border-line bg-surface p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="t-eyebrow flex items-center gap-2.5 text-accent">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path
              d="M2.5 2.5h11v11h-11zM2.5 10.5h11M6 2.5v3M10 2.5v3M5 13.5v-3M9 13.5v-3"
              stroke="currentColor"
              strokeWidth="1.2"
            />
          </svg>
          {t(copy, "estimator.eyebrow", "Live BBS quick estimator")}
        </p>
        <span className="t-label whitespace-nowrap rounded-full border border-line px-3 py-1.5 text-faint">
          ASTM A615 · ACI 318
        </span>
      </div>

      <h3 className="mt-5 font-display text-[1.55rem] uppercase leading-[1.04] text-ink md:text-[1.9rem]">
        {t(copy, "estimator.heading", "Calculate rebar weight & cut length")}
      </h3>
      <p className="mt-2.5 max-w-[46ch] text-[13px] leading-relaxed text-muted">
        {t(
          copy,
          "estimator.lead",
          "Choose a bar size, set the member length and the bar count, and read the cut length, weight and tonnage as you go."
        )}
      </p>

      <fieldset className="mt-6">
        <legend className="t-label text-faint">
          {t(copy, "estimator.size.label", "Bar size (ASTM #)")}
        </legend>
        <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {BARS.map((option, i) => {
            const active = i === sizeIndex;
            return (
              <button
                key={option.size}
                type="button"
                aria-pressed={active}
                onClick={() => setSizeIndex(i)}
                className={`tnum flex h-11 items-center justify-center rounded-md border text-sm font-semibold transition-colors ${
                  active
                    ? "border-accent bg-accent text-accent-ink"
                    : "border-line bg-surface-2 text-ink-2 hover:border-line-strong hover:text-ink"
                }`}
              >
                {option.size}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-6 space-y-5">
        <Slider
          id="estimator-length"
          label={t(copy, "estimator.length.label", "Member length")}
          display={`${lengthFt} ft`}
          value={lengthFt}
          min={4}
          max={40}
          step={1}
          onChange={setLengthFt}
        />
        <Slider
          id="estimator-count"
          label={t(copy, "estimator.count.label", "Number of bars")}
          display={`${count} pcs`}
          value={count}
          min={1}
          max={100}
          step={1}
          onChange={setCount}
        />
      </div>

      <label className="mt-6 flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-line bg-surface-2 px-4 py-3.5">
        <span className="text-[13px] font-medium text-ink-2">
          {t(copy, "estimator.hooks", "Include standard end hooks (20d)")}
        </span>
        <input
          type="checkbox"
          checked={hooks}
          onChange={(event) => setHooks(event.target.checked)}
          className="h-[18px] w-[18px] shrink-0 rounded-sm"
          style={{ accentColor: "var(--accent)" }}
        />
      </label>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-line bg-surface-2 px-4 py-4">
          <p className="text-[11px] leading-tight text-faint">
            {t(copy, "estimator.tile.cut", "Cut length / bar")}
          </p>
          <p className="tnum mt-1.5 font-display text-[1.5rem] leading-none text-ink">
            {ftLabel(cut)} <span className="text-sm font-normal text-muted">ft</span>
          </p>
        </div>
        <div className="rounded-lg border border-line bg-surface-2 px-4 py-4">
          <p className="text-[11px] leading-tight text-faint">
            {t(copy, "estimator.tile.unit", "Unit weight")} ({bar.size})
          </p>
          <p className="tnum mt-1.5 font-display text-[1.5rem] leading-none text-ink">
            {bar.lb.toFixed(3)} <span className="text-sm font-normal text-muted">lb/ft</span>
          </p>
        </div>
        <div className="rounded-lg border border-accent/45 bg-accent/10 px-4 py-4">
          <p className="text-[11px] leading-tight text-muted">
            {t(copy, "estimator.tile.total", "Total steel weight")}
          </p>
          <p className="tnum mt-1.5 font-display text-[1.5rem] leading-none text-accent">
            {lbLabel(groupWeight)} <span className="text-sm font-normal text-muted">lbs</span>
          </p>
        </div>
        <div className="rounded-lg border border-accent/45 bg-accent/10 px-4 py-4">
          <p className="text-[11px] leading-tight text-muted">
            {t(copy, "estimator.tile.tons", "Tonnage")}
          </p>
          <p className="tnum mt-1.5 font-display text-[1.5rem] leading-none text-accent">
            {tonLabel(groupWeight)}{" "}
            <span className="text-sm font-normal text-muted">tons</span>
          </p>
        </div>
      </div>

      <p className="tnum mt-3 text-[11px] leading-relaxed text-faint">
        {hooks
          ? `${lengthFt.toFixed(2)} ft member + ${ftLabel(hookExtra)} ft hook allowance × ${bar.lb.toFixed(3)} lb/ft × ${count} bars.`
          : `${lengthFt.toFixed(2)} ft straight cut × ${bar.lb.toFixed(3)} lb/ft × ${count} bars.`}{" "}
        {t(copy, "estimator.note", "Laps, waste and bend deductions are not included.")}
      </p>

      <button
        type="button"
        onClick={addMark}
        className="btn btn-ghost mt-4 w-full justify-between text-[12px]"
      >
        {t(copy, "estimator.add", "Add this group to the schedule")}
        <ArrowRight size={12} />
      </button>

      <div className="mt-7 border-t border-line pt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="t-label text-faint">
            {t(copy, "estimator.schedule", "Bar schedule")}
          </p>
          <p className="tnum text-[11px] text-faint">
            {marks.length} {marks.length === 1 ? "mark" : "marks"} ·{" "}
            {totals.bars.toLocaleString("en-US")} bars
          </p>
        </div>

        <table className="mt-3 w-full table-fixed border-collapse text-left">
          <caption className="sr-only">
            Live bar schedule built from the estimator above
          </caption>
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="w-[22%] pb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-faint">
                Mark
              </th>
              <th scope="col" className="w-[16%] pb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-faint">
                Size
              </th>
              <th scope="col" className="hidden w-[18%] pb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-faint sm:table-cell">
                Shape
              </th>
              <th scope="col" className="w-[18%] pb-2 text-right text-[11px] font-medium uppercase tracking-[0.12em] text-faint">
                Qty
              </th>
              <th scope="col" className="hidden w-[16%] pb-2 text-right text-[11px] font-medium uppercase tracking-[0.12em] text-faint sm:table-cell">
                Cut
              </th>
              <th scope="col" className="w-[26%] pb-2 text-right text-[11px] font-medium uppercase tracking-[0.12em] text-faint">
                Weight
              </th>
            </tr>
          </thead>
          <tbody>
            {marks.map((mark) => (
              <tr key={mark.id} className="group border-b border-line/70">
                <th scope="row" className="py-2.5 pr-1 text-left font-normal">
                  <span className="tnum block text-[13px] font-semibold text-ink">{mark.name}</span>
                  <span className="block truncate text-[11px] text-faint">{mark.member}</span>
                </th>
                <td className="tnum py-2.5 pr-1 text-[13px] text-ink-2">{mark.size}</td>
                <td className="hidden py-2.5 pr-1 text-[12px] text-muted sm:table-cell">
                  {shapeOf(mark.hooks)}
                </td>
                <td className="tnum py-2.5 pr-1 text-right text-[13px] text-ink-2">{mark.count}</td>
                <td className="tnum hidden py-2.5 pr-1 text-right text-[12px] text-muted sm:table-cell">
                  {ftLabel(cutFor(mark.size, mark.lengthFt, mark.hooks))} ft
                </td>
                <td className="py-2.5 text-right">
                  <span className="tnum block text-[13px] text-ink">
                    {lbLabel(weightFor(mark))} lb
                  </span>
                  <button
                    type="button"
                    onClick={() => setMarks((prev) => prev.filter((m) => m.id !== mark.id))}
                    className="ml-auto mt-0.5 block text-[11px] uppercase tracking-[0.12em] text-faint underline-offset-2 hover:text-accent hover:underline focus-visible:text-accent focus-visible:underline"
                    aria-label={`Remove mark ${mark.name}`}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2} className="pt-3 text-[11px] uppercase tracking-[0.12em] text-faint">
                {t(copy, "estimator.schedule.total", "Schedule total")}
              </td>
              <td className="hidden sm:table-cell" />
              <td className="tnum pt-3 text-right text-[12px] text-faint">{totals.bars}</td>
              <td className="hidden sm:table-cell" />
              <td className="pt-3 text-right">
                <span className="tnum block font-display text-[1.15rem] leading-none text-accent">
                  {lbLabel(totals.weight)} lb
                </span>
                <span className="tnum mt-1 block text-[11px] text-faint">
                  {tonLabel(totals.weight)} tons
                </span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

/** The five lines a take-off is built on, as the sample estimate states them. */
export function EstimatorMethod({ copy }: { copy: Copy }) {
  const rows = [
    {
      key: "basis",
      label: t(copy, "estimator.method.basis.label", "Basis"),
      body: t(
        copy,
        "estimator.method.basis.body",
        "Drawing numbers, issue dates and addenda used."
      ),
    },
    {
      key: "allowances",
      label: t(copy, "estimator.method.allowances.label", "Allowances"),
      body: t(
        copy,
        "estimator.method.allowances.body",
        "Assumptions for laps, hooks and waste."
      ),
    },
    {
      key: "checks",
      label: t(copy, "estimator.method.checks.label", "Checks"),
      body: t(
        copy,
        "estimator.method.checks.body",
        "Element totals compared with the overall weight."
      ),
    },
    {
      key: "format",
      label: t(copy, "estimator.method.format.label", "Format"),
      body: t(copy, "estimator.method.format.body", "Excel workbook and PDF summary."),
    },
    {
      key: "scope",
      label: t(copy, "estimator.method.scope.label", "Scope"),
      body: t(
        copy,
        "estimator.method.scope.body",
        "Estimated quantities only. Apply your own unit rates."
      ),
    },
  ];

  return (
    <dl className="border-t border-line">
      {rows.map((row) => (
        <div
          key={row.key}
          className="grid gap-1 border-b border-line py-3.5 sm:grid-cols-[110px_minmax(0,1fr)] sm:items-baseline sm:gap-5"
        >
          <dt className="t-label flex items-center gap-2 text-accent">
            <CheckMark size={10} />
            {row.label}
          </dt>
          <dd className="text-[13px] leading-relaxed text-muted">{row.body}</dd>
        </div>
      ))}
    </dl>
  );
}
