import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Cta, Eyebrow } from "./ui";
import { t, type Copy } from "@/lib/copy";

const FOLDER = {
  name: "Continuous footing & slab on grade",
  setNo: "Sample set · 2024-118",
  rev: "Rev A",
  status: "Issued for review",
  cover: "/drawings/continuous-footing/cover.webp",
  coverAlt:
    "Cover sheet for the sample drawing set: continuous footing and slab on grade, with a sheet index, the footing plan as reference and a title block.",
  pdf: "/drawings/continuous-footing/continuous-footing-slab-on-grade.pdf",
};

const FILES = [
  {
    n: "01",
    title: "Reinforcement plan — continuous footing (Part B)",
    meta: "Plan · footing marks WT1–WT8 · grid A–H",
    src: "/drawings/continuous-footing/sheet-1.webp",
  },
  {
    n: "02",
    title: "Slab on grade plan, wall returns & trench drain",
    meta: "Plan · slab mesh · discrete bars",
    src: "/drawings/continuous-footing/sheet-2.webp",
  },
  {
    n: "03",
    title: "Sections 1 to 7 & footing details",
    meta: "Sections · 8 in, 12 in, 16 in walls · drain",
    src: "/drawings/continuous-footing/sheet-3.webp",
  },
  {
    n: "04",
    title: "Sections 8 and 9, lap schedule & wall details",
    meta: "Sections · lap schedule · bending shapes",
    src: "/drawings/continuous-footing/sheet-4.webp",
  },
];

const NOTES = ["4 sheets", "9 sections", "ACI 315 bar marks", "Original PDF included"];

export function DrawingFolder({ copy }: { copy?: Copy }) {
  return (
    <section aria-labelledby="folder-heading" className="border-t border-line bg-bg-deep">
      <div className="shell py-14 md:py-18">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Eyebrow>
              <span data-field="folder.eyebrow">
                {t(copy, "folder.eyebrow", "The folder — files as issued")}
              </span>
            </Eyebrow>
            <h2 id="folder-heading" className="t-h2 mt-3 max-w-[24ch] text-ink">
              <span data-field="folder.name">
                {t(copy, "folder.name", FOLDER.name)}
              </span>
              <span className="text-accent">.</span>
            </h2>
            <p className="mt-3 max-w-[56ch] text-sm leading-relaxed text-muted">
              <span data-field="folder.lead">
                {t(
                  copy,
                  "folder.lead",
                  "The complete set you sent, kept the way it goes to site: cover, four sheets and the original PDF. Open any sheet to read it under the zoom lens, or take the whole folder in one file."
                )}
              </span>
            </p>
          </div>
          <Cta href="/drawings">
            <span data-field="folder.cta">{t(copy, "folder.cta", "Open with the zoom lens")}</span>
          </Cta>
        </div>

        <div className="mt-10 grid border border-line bg-bg lg:grid-cols-[1.05fr_1fr]">
          <figure className="border-b border-line lg:border-b-0 lg:border-r">
            <Image
              src={FOLDER.cover}
              alt={FOLDER.coverAlt}
              width={2600}
              height={1733}
              sizes="(max-width: 1024px) 100vw, 560px"
              loading="eager"
              className="h-auto w-full"
            />
            <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-4 py-3 text-[11px] uppercase tracking-[0.16em] text-faint md:px-5">
              <span data-field="folder.cover.label">{t(copy, "folder.cover.label", "Folder cover")}</span>
              <span className="h-1 w-1 bg-faint" aria-hidden />
              <span className="tnum" data-field="folder.rev">{t(copy, "folder.rev", FOLDER.rev)}</span>
              <span className="h-1 w-1 bg-faint" aria-hidden />
              <span data-field="folder.status">{t(copy, "folder.status", FOLDER.status)}</span>
            </figcaption>
          </figure>

          <div className="flex flex-col">
            <div className="flex items-center justify-between border-b border-line px-4 py-3 md:px-5">
              <p className="t-label text-faint" data-field="folder.setNo">
                {t(copy, "folder.setNo", FOLDER.setNo)}
              </p>
              <p className="t-label tnum text-faint" data-field="folder.count">
                {t(copy, "folder.count", "5 files")}
              </p>
            </div>
            <ul className="flex flex-1 flex-col">
              {FILES.map((file, i) => (
                <li key={file.n} className="flex-1 border-b border-line">
                  <Link
                    href="/drawings"
                    className="group flex h-full items-center gap-4 px-4 py-4 transition-colors hover:bg-surface md:px-5"
                  >
                    <span className="tnum text-[11px] text-faint">{file.n}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium leading-snug text-ink transition-colors group-hover:text-accent">
                        <span data-field={`folder.file.${i}.title`}>
                          {t(copy, `folder.file.${i}.title`, file.title)}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-faint">
                        <span data-field={`folder.file.${i}.meta`}>
                          {t(copy, `folder.file.${i}.meta`, file.meta)}
                        </span>
                      </span>
                    </span>
                    <Image
                      src={file.src}
                      alt=""
                      width={96}
                      height={64}
                      sizes="96px"
                      className="hidden h-12 w-[72px] border border-line object-cover sm:block"
                    />
                    <span className="shrink-0 text-faint transition-colors group-hover:text-accent">
                      <ArrowUpRight size={14} />
                    </span>
                  </Link>
                </li>
              ))}
              <li className="flex-1">
                <a
                  href={FOLDER.pdf}
                  download
                  className="group flex h-full items-center gap-4 px-4 py-4 transition-colors hover:bg-surface md:px-5"
                >
                  <span className="tnum text-[11px] text-faint">PDF</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium leading-snug text-ink transition-colors group-hover:text-accent">
                      <span data-field="folder.pdf.title">
                        {t(copy, "folder.pdf.title", "Original set — continuous-footing-slab-on-grade.pdf")}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-faint">
                      <span data-field="folder.pdf.meta">
                        {t(copy, "folder.pdf.meta", "All four sheets · print ready")}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-faint transition-colors group-hover:text-accent">
                    <ArrowUpRight size={14} />
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-5 text-[11px] uppercase tracking-[0.16em] text-faint">
          {NOTES.map((note, i) => (
            <span key={note} className="flex items-center gap-4">
              {i > 0 ? <span className="h-1 w-1 bg-faint" aria-hidden /> : null}
              <span className="tnum" data-field={`folder.note.${i}`}>
                {t(copy, `folder.note.${i}`, note)}
              </span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
