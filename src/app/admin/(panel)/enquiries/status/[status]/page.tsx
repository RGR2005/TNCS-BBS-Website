import { notFound } from "next/navigation";
import { EnquiriesView } from "@/components/admin/enquiries-view";
import { ENQUIRY_STATUSES, STATUS_LABEL, type EnquiryStatus } from "@/lib/enquiries";

export default async function EnquiriesByStatus({ params }: { params: Promise<{ status: string }> }) {
  const { status } = await params;
  if (!(ENQUIRY_STATUSES as readonly string[]).includes(status)) notFound();
  return <EnquiriesView status={status as EnquiryStatus} />;
}

export async function generateMetadata({ params }: { params: Promise<{ status: string }> }) {
  const { status } = await params;
  const known = (ENQUIRY_STATUSES as readonly string[]).includes(status);
  return { title: known ? `Enquiries · ${STATUS_LABEL[status as EnquiryStatus]}` : "Enquiries" };
}
