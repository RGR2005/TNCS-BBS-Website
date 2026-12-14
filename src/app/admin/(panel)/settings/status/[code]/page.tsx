import { notFound } from "next/navigation";
import { SettingsView } from "@/components/admin/settings-view";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

const CODES = [
  "saved",
  "password-changed",
  "password-current",
  "password-short",
  "password-match",
  "password-same",
];

export default async function SettingsResultPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  await requireUser();
  const { code } = await params;
  if (!CODES.includes(code) && !code.startsWith("invalid-")) notFound();
  return <SettingsView code={code} />;
}
