import { EnquiriesView } from "@/components/admin/enquiries-view";

export const metadata = { title: "Enquiries · search" };

export default async function EnquiriesSearch({ params }: { params: Promise<{ query: string }> }) {
  const { query } = await params;
  let decoded = query;
  try {
    decoded = decodeURIComponent(query);
  } catch {
    decoded = query;
  }
  return <EnquiriesView query={decoded.slice(0, 80)} />;
}
