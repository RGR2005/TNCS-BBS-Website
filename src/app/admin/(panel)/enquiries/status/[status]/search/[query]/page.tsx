import { notFound } from "next/navigation";
import { EnquiriesView } from "@/components/admin/enquiries-view";
import { ENQUIRY_STATUSES, type EnquiryStatus } from "@/lib/enquiries";

export const metadata = { title: "Enquiries · search" };

export default async function EnquiriesStatusSearch({
  params,
}: {
  params: Promise<{ status: string; query: string }>;
}) {
  const { status, query } = await params;
  if (!(ENQUIRY_STATUSES as readonly string[]).includes(status)) notFound();
  let decoded = query;
  try {
    decoded = decodeURIComponent(query);
  } catch {
    decoded = query;
  }
  return <EnquiriesView status={status as EnquiryStatus} query={decoded.slice(0, 80)} />;
}
