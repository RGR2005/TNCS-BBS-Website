import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Download the project · BBS Rebar",
  description: "The complete BBS Rebar website source, ready to run on your own computer.",
  robots: { index: false, follow: false },
};

const files = [
  {
    href: "/files/TNCS-BBS-Website.zip",
    name: "Complete project",
    size: "22 MB",
    detail:
      "Everything: all pages and components, the logo and images, the 11 MB build film, uploaded drawings, the database with every line you saved in the admin, plus RUN.txt with the set-up steps.",
  },
  {
    href: "/files/TNCS-BBS-Website-code.zip",
    name: "Code only · light",
    size: "5 MB",
    detail:
      "Same code and database, without the build film and the uploaded images — for a slow connection. The site runs; those two media areas show empty until you copy public/build.mp4 and public/uploads from the complete zip.",
  },
];

export default function DownloadPage() {
  return (
    <section className="relative overflow-hidden border-b border-line pt-[92px] md:pt-[112px]">
      <div className="pointer-events-none absolute inset-0 opacity-60 blueprint" aria-hidden />
      <div className="relative shell py-16 md:py-24">
        <p className="t-eyebrow flex items-center gap-3 text-accent">
          <span className="inline-block h-1.5 w-1.5 bg-accent" aria-hidden />
          Project handover — zip files
        </p>
        <h1 className="t-display mt-5 text-[clamp(2.5rem,7vw,5rem)] text-ink">
          Take the site
          <br />
          to your computer<span className="text-accent">.</span>
        </h1>
        <p className="mt-6 max-w-[58ch] text-[15px] leading-relaxed text-muted md:text-base">
          Pick a file below. It saves as <strong className="text-ink-2">.zip</strong> to your
          Downloads folder. On a phone, if tapping does nothing, press and hold the button and
          choose <em>Download linked file</em> — some in-app browsers block direct downloads.
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {files.map((file) => (
            <a
              key={file.href}
              href={file.href}
              download
              className="group flex flex-col justify-between border border-line bg-surface p-6 transition-colors hover:border-accent md:p-8"
            >
              <div>
                <p className="t-eyebrow text-muted">{file.size}</p>
                <p className="mt-2 text-xl text-ink md:text-2xl">{file.name}</p>
                <p className="mt-3 text-[14px] leading-relaxed text-muted">{file.detail}</p>
              </div>
              <span className="mt-6 inline-flex items-center gap-2 text-[13px] uppercase tracking-[0.18em] text-accent">
                Download .zip
                <span aria-hidden className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </span>
            </a>
          ))}
        </div>

        <div className="mt-12 border-t border-line pt-8">
          <p className="t-eyebrow text-muted">After it downloads</p>
          <ol className="mt-4 grid gap-2 text-[14px] leading-relaxed text-ink-2">
            <li>1. Unzip it anywhere — you get the folder TNCS-BBS-Website.</li>
            <li>2. Install Node.js 24 from nodejs.org (the site needs it).</li>
            <li>
              <span>3. In that folder run these three commands, in order:</span>
              <span className="mt-2 flex flex-col items-start gap-1.5">
                <code className="bg-surface-2 px-2 py-1 text-[13px]">npm install</code>
                <code className="bg-surface-2 px-2 py-1 text-[13px]">npm run build</code>
                <code className="bg-surface-2 px-2 py-1 text-[13px]">npm start</code>
              </span>
            </li>
            <li>
              4. Open http://localhost:3000 — admin at /admin/login, admin@bbs.com / admin.
            </li>
          </ol>
          <p className="mt-4 text-[13px] text-muted">
            RUN.txt inside the zip repeats these steps, plus deploy and database notes.
          </p>
        </div>
      </div>
    </section>
  );
}
