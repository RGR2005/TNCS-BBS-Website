import type { Metadata } from "next";
import { notFound } from "next/navigation";

type Params = { file: string };

const ALIASES: Record<string, { file: string; name: string; size: string }> = {
  "TNCS-BBS-Website.zip": {
    file: "TNCS-BBS-Website.zip",
    name: "Complete project",
    size: "22 MB",
  },
  "TNCS-BBS-Website-code.zip": {
    file: "TNCS-BBS-Website-code.zip",
    name: "Code only · light",
    size: "5 MB",
  },
  "bbs-rebar-tncs.zip": {
    file: "TNCS-BBS-Website.zip",
    name: "Complete project",
    size: "22 MB",
  },
};

export function generateStaticParams(): Params[] {
  return Object.keys(ALIASES).map((file) => ({ file }));
}

export const metadata: Metadata = {
  title: "Your download · BBS Rebar",
  robots: { index: false, follow: false },
};

export default async function DownloadFilePage({ params }: { params: Promise<Params> }) {
  const { file } = await params;
  const hit = ALIASES[file];
  if (!hit) notFound();

  return (
    <section className="relative overflow-hidden border-b border-line pt-[92px] md:pt-[112px]">
      <div className="pointer-events-none absolute inset-0 opacity-60 blueprint" aria-hidden />
      <div className="relative shell py-16 md:py-24">
        <p className="t-eyebrow flex items-center gap-3 text-accent">
          <span className="inline-block h-1.5 w-1.5 bg-accent" aria-hidden />
          Project handover — zip file
        </p>
        <h1 className="t-display mt-5 text-[clamp(2.5rem,7vw,5rem)] text-ink">
          Your download
          <br />
          is ready<span className="text-accent">.</span>
        </h1>
        <p className="mt-6 max-w-[58ch] text-[15px] leading-relaxed text-muted md:text-base">
          {hit.name} · {hit.size}. Tap the button to save{" "}
          <strong className="text-ink-2">{hit.file}</strong> to your Downloads folder. On a phone,
          if tapping does nothing, press and hold the button and choose{" "}
          <em>Download linked file</em> — some in-app browsers block direct downloads.
        </p>

        <a
          href={`/files/${hit.file}`}
          download
          className="mt-10 inline-flex items-center gap-3 border border-accent bg-accent px-7 py-4 text-[13px] uppercase tracking-[0.18em] text-accent-ink transition-opacity hover:opacity-90"
        >
          Download {hit.size}
          <span aria-hidden>↓</span>
        </a>

        <p className="mt-8 text-[13px] text-muted">
          Other file:{" "}
          <a href="/download" className="text-accent underline underline-offset-4">
            both zips and the set-up steps
          </a>
        </p>
      </div>
    </section>
  );
}
