import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  CONTENT_PAGES,
  draftContent,
  lastPublishedAt,
  pendingChanges,
  pendingKeys,
  publishedContent,
} from "@/lib/content";
import { VisualEditor } from "@/components/admin/visual-editor";
import { listSections } from "@/lib/custom-sections";

export const metadata = { title: "Visual editor" };
export const dynamic = "force-dynamic";

export default async function EditorPage({
  params,
}: {
  params: Promise<{ page?: string[] }>;
}) {
  await requireUser();
  const segments = (await params).page ?? [];
  if (segments.length > 1) notFound();

  const page = segments[0]
    ? CONTENT_PAGES.find((entry) => entry.id === segments[0])
    : CONTENT_PAGES[0];
  if (!page) notFound();

  return (
    <VisualEditor
      pages={CONTENT_PAGES}
      page={page}
      initialValues={draftContent()}
      initialPublished={publishedContent()}
      initialPendingKeys={pendingKeys()}
      initialPendingCount={pendingChanges()}
      initialPublishedAt={lastPublishedAt()}
      initialSections={listSections(page.id)}
    />
  );
}
