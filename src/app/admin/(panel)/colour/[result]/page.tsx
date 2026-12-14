import { notFound } from "next/navigation";
import ColourScreen from "@/components/admin/colour-screen";
import type { ColourResult } from "@/components/admin/colour-editor";

const RESULTS: ColourResult[] = ["saved", "error", "reset"];

export default async function ColourResultPage({
  params,
}: {
  params: Promise<{ result: string }>;
}) {
  const { result } = await params;
  if (!RESULTS.includes(result as ColourResult)) notFound();
  return <ColourScreen result={result as ColourResult} />;
}
