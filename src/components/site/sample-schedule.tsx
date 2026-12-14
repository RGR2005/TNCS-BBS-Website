import { t, type Copy } from "@/lib/copy";

const ROWS = [
  { id: "01", mark: "C12-#6-1", size: "#6", shape: "00", length: "10'-6\"", nos: "8", weight: "140", note: "Corner bar, straight" },
  { id: "02", mark: "C12-#6-2", size: "#6", shape: "00", length: "10'-6\"", nos: "4", weight: "70", note: "Face bar" },
  { id: "03", mark: "C12-#3-1", size: "#3", shape: "51", length: "6'-1\"", nos: "88", weight: "141", note: "Link, 2 × 135° hooks" },
  { id: "04", mark: "C12-#3-2", size: "#3", shape: "51", length: "6'-1\"", nos: "12", weight: "19", note: "Link at lap zone" },
  { id: "05", mark: "F12-#5-1", size: "#5", shape: "21", length: "9'-0\"", nos: "14", weight: "134", note: "Footing bottom, both ways" },
  { id: "06", mark: "F12-#4-2", size: "#4", shape: "00", length: "7'-10\"", nos: "18", weight: "85", note: "Footing top mesh" },
];

const COLUMNS = ["Bar mark", "Size", "Shape", "Cut length", "No.", "Weight lb", "Note"];

export function SampleSchedule({ copy }: { copy?: Copy }) {
  return (
    <figure className="w-full min-w-0 max-w-full border border-line bg-surface/50">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 py-3 md:px-5">
        <div>
          <p className="t-label text-accent" data-field="bbs.kicker">
            {t(copy, "bbs.kicker", "Bar bending schedule · extract")}
          </p>
          <p className="mt-1 text-[12px] text-muted" data-field="bbs.sub">
            {t(
              copy,
              "bbs.sub",
              "Riverside tower · drawing S-14 · rev C · column C-12 & footing F-12"
            )}
          </p>
        </div>
        <p className="tnum text-[11px] text-faint" data-field="bbs.codes">
          {t(copy, "bbs.codes", "ACI 315 · CRSI")}
        </p>
      </div>

      <div
        className="overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label="Bar bending schedule extract, scrollable"
      >
        <table className="w-full min-w-[620px] border-collapse text-left">
          <caption className="sr-only">
            Extract of a bar bending schedule for column C-12 and footing F-12, with bar marks,
            sizes, shape codes, cut lengths, counts and weights
          </caption>
          <thead>
            <tr className="border-b border-line bg-bg/40">
              {COLUMNS.map((h, i) => (
                <th
                  key={h}
                  scope="col"
                  data-field={`bbs.col.${i + 1}`}
                  className={`t-label px-4 py-2.5 font-medium text-faint ${i === 4 || i === 5 ? "text-right" : ""}`}
                >
                  {t(copy, `bbs.col.${i + 1}`, h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tnum">
            {ROWS.map((r) => (
              <tr key={r.id} className="border-b border-line/70 transition-colors hover:bg-surface">
                <td className="whitespace-nowrap px-4 py-2.5 text-[12.5px] text-ink" data-field={`bbs.row.${r.id}.mark`}>
                  {t(copy, `bbs.row.${r.id}.mark`, r.mark)}
                </td>
                <td className="px-4 py-2.5 text-[12.5px] text-ink-2" data-field={`bbs.row.${r.id}.size`}>
                  {t(copy, `bbs.row.${r.id}.size`, r.size)}
                </td>
                <td className="px-4 py-2.5 text-[12.5px] text-accent" data-field={`bbs.row.${r.id}.shape`}>
                  {t(copy, `bbs.row.${r.id}.shape`, r.shape)}
                </td>
                <td className="whitespace-nowrap px-4 py-2.5 text-[12.5px] text-ink-2" data-field={`bbs.row.${r.id}.length`}>
                  {t(copy, `bbs.row.${r.id}.length`, r.length)}
                </td>
                <td className="px-4 py-2.5 text-right text-[12.5px] text-ink-2" data-field={`bbs.row.${r.id}.nos`}>
                  {t(copy, `bbs.row.${r.id}.nos`, r.nos)}
                </td>
                <td className="px-4 py-2.5 text-right text-[12.5px] text-ink-2" data-field={`bbs.row.${r.id}.weight`}>
                  {t(copy, `bbs.row.${r.id}.weight`, r.weight)}
                </td>
                <td className="px-4 py-2.5 text-[12px] text-faint" data-field={`bbs.row.${r.id}.note`}>
                  {t(copy, `bbs.row.${r.id}.note`, r.note)}
                </td>
              </tr>
            ))}
            <tr className="bg-surface/80">
              <td
                className="px-4 py-3 text-[12px] uppercase tracking-[0.12em] text-faint"
                colSpan={4}
                data-field="bbs.total.label"
              >
                {t(copy, "bbs.total.label", "Package total — 1 column, 1 footing")}
              </td>
              <td className="px-4 py-3 text-right text-[12.5px] text-ink" data-field="bbs.total.nos">
                {t(copy, "bbs.total.nos", "144")}
              </td>
              <td className="px-4 py-3 text-right text-[12.5px] text-accent" data-field="bbs.total.weight">
                {t(copy, "bbs.total.weight", "266.7")}
              </td>
              <td className="px-4 py-3 text-[11px] text-faint" data-field="bbs.total.waste">
                {t(copy, "bbs.total.waste", "Waste 2.8%")}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <figcaption className="grid gap-2 border-t border-line px-4 py-3 text-[11.5px] leading-relaxed text-faint md:grid-cols-3 md:px-5">
        <span data-field="bbs.note.1">
          {t(copy, "bbs.note.1", "Shape codes and bending details on every line")}
        </span>
        <span data-field="bbs.note.2">
          {t(copy, "bbs.note.2", "Cut lengths computed from bend deductions")}
        </span>
        <span data-field="bbs.note.3">
          {t(copy, "bbs.note.3", "Weights from unit mass, reconciled to take-off")}
        </span>
      </figcaption>
    </figure>
  );
}
