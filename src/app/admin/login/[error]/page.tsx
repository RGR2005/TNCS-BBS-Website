import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";

const ERRORS: Record<string, string> = {
  missing: "Enter your email and password.",
  credentials: "That email and password do not match an account.",
  locked: "Too many attempts. Wait 15 minutes and try again.",
  exists: "This workspace already has an owner. Sign in instead.",
  "setup-fields": "Fill in a name, a valid email and a password of at least 10 characters.",
  "setup-match": "The two passwords do not match.",
  "desk-closed":
    "The admin desk is closed for now. Your credentials are fine — try again once the desk is reopened.",
};

export const metadata = { title: "Sign in" };

export default async function LoginErrorPage({
  params,
}: {
  params: Promise<{ error: string }>;
}) {
  if (await currentUser()) redirect("/admin");
  const key = (await params).error;
  const message = ERRORS[key] ?? "Something went wrong. Try again.";

  return (
    <div className="grid min-h-dvh place-items-center bg-white px-6">
      <div className="w-full max-w-sm rounded-md border border-line bg-white p-8">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">BBS Rebar</p>
        <h1 className="mt-3 font-display text-2xl text-ink">Sign in</h1>
        <p className="mt-4 text-sm leading-relaxed text-ink/70">{message}</p>
        <Link href="/admin/login" className="a-btn a-btn-primary mt-6 inline-flex">
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
