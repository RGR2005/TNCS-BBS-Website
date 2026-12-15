import Link from "next/link";
import { PageHead, Card, formatStamp } from "@/components/admin/ui";
import { CONTENT_PAGES, lastPublishedAt, pendingChanges } from "@/lib/content";

export const metadata = { title: "Website content" };

const MESSAGES: Record<string, { tone: "ok" | "bad"; text: string }> = {
  saved: { tone: "ok", text: "Draft saved. Publish when you are happy with it." },
  published: { tone: "ok", text: "Published. The live pages now show this copy." },
  discarded: { tone: "ok", text: "Draft discarded. The site is back to the published copy." },
};

export default async function ContentListPage({
  searchParams,
}: {
  searchParams: Promise<{ published?: string; saved?: string; discarded?: string; error?: string }>;
}) {
  const params = await searchParams;
  const [drafts, published] = await Promise.all([pendingChanges(), lastPublishedAt()]);

  const notice = params.error
    ? { tone: "bad" as const, text: params.error }
    : params.published
      ? MESSAGES.published
      : params.saved
        ? MESSAGES.saved
        : params.discarded
          ? MESSAGES.discarded
          : null;

  return (
    <>
      <PageHead
        eyebrow={`Content · ${CONTENT_PAGES.length} pages · every line editable`}
        title="Website content"
        lead="Every page is edited on the page itself: open the visual editor, click any line of copy in the preview, type. Drafts autosave and stay private until you publish."
        actions={
          <>
            <Link href="/admin/editor" className="a-btn a-btn-primary">
              Open visual editor
            </Link>
            <Link href="/" target="_blank" rel="noreferrer" className="a-btn a-btn-ghost">
              Open live site
            </Link>
          </>
        }
      />

      <div className="px-5 py-7 sm:px-8 lg:px-10">
        {notice ? (
          <p
            role="status"
            className={`mb-5 border px-4 py-3 text-[13px] ${
              notice.tone === "ok"
                ? "border-[rgba(47,107,79,0.35)] bg-[rgba(47,107,79,0.08)] text-[#2f6b4f]"
                : "border-[rgba(140,47,34,0.4)] bg-[rgba(140,47,34,0.08)] text-[#7c2b20]"
            }`}
          >
            {notice.text}
          </p>
        ) : null}

        <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
          <Card
            title="Pages"
            aside={
              <span className="a-tag">
                {drafts} draft line{drafts === 1 ? "" : "s"}
              </span>
            }
          >
            {CONTENT_PAGES.map((page) => (
              <Link
                key={page.id}
                href={`/admin/editor/${page.id}`}
                className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 transition-colors last:border-b-0 hover:bg-[rgba(138,74,23,0.04)]"
              >
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-faint">
                    {page.label} · {page.path}
                  </p>
                  <p className="mt-1 max-w-lg text-[12px] leading-relaxed text-muted">{page.note}</p>
                </div>
                <span className="a-btn a-btn-ghost shrink-0 !px-3 !py-1.5 !text-[10px]">Edit live</span>
              </Link>
            ))}
            <div className="px-5 py-3 text-[12px] text-faint">
              Last published {published ? formatStamp(published) : "never"}
            </div>
          </Card>

          <div className="flex flex-col gap-5">
            <Card title="How publishing works">
              <ol className="flex flex-col gap-3 px-5 py-4 text-[13px] leading-relaxed text-muted">
                <li>
                  <span className="a-tag mr-2">01</span>
                  Pick a page, then click any line of copy in the preview.
                </li>
                <li>
                  <span className="a-tag mr-2">02</span>
                  Type. The draft saves by itself; only you can see it.
                </li>
                <li>
                  <span className="a-tag mr-2">03</span>
                  Publish — every edited page is rebuilt in seconds.
                </li>
              </ol>
              <p className="border-t border-line px-5 py-3 text-[12px] leading-relaxed text-faint">
                The header, footer and every page body are editable. Clearing a line restores its
                last published copy.
              </p>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
