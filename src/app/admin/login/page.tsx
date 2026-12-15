import Link from "next/link";
import { currentUser, userCount } from "@/lib/auth";

const ERRORS: Record<string, string> = {
  missing: "Enter your email and password.",
  credentials: "That email and password do not match an account.",
  locked: "Too many attempts. Wait 15 minutes and try again.",
  exists: "This workspace already has an owner. Sign in instead.",
  "setup-fields": "Fill in a name, a valid email and a password of at least 10 characters.",
  "setup-match": "The two passwords do not match.",
};

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const signedIn = await currentUser();
  const params = await searchParams;
  const firstRun = (await userCount()) === 0;
  const error = params.error ? ERRORS[params.error] : "";

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden flex-col justify-between border-r border-line bg-[#141312] px-12 py-10 text-[#f2eee6] lg:flex">
        <div className="flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#a29c93]">BBS Rebar</span>
          <span className="a-tag !border-[rgba(217,155,98,0.4)] !bg-[rgba(217,155,98,0.08)] !text-[#e6b98c]">
            Private workspace
          </span>
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#a29c93]">
            Drawing register · Rev C
          </p>
          <h1 className="a-title mt-4 max-w-lg text-[clamp(2.6rem,5vw,4.2rem)] text-[#f6f2ea]">
            Every bar marked.
            <br />
            Every length checked.
          </h1>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#b9b1a5]">
            Publish page copy, file drawing packages and move enquiries forward — one desk,
            no code.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-[rgba(242,238,230,0.16)] pt-5 text-[11px] uppercase tracking-[0.14em] text-[#a29c93]">
          <span>01 Content</span>
          <span>02 Files</span>
          <span>03 Enquiries</span>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[420px]">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <span className="a-title text-2xl text-ink">BBS Rebar</span>
            <Link href="/" className="text-[11px] uppercase tracking-[0.16em] text-accent">
              View site
            </Link>
          </div>

          <p className="a-label">{firstRun ? "First run · owner setup" : "Admin desk"}</p>
          <h2 className="a-title mt-2 text-[clamp(1.9rem,5vw,2.6rem)] text-ink">
            {firstRun ? "Create the owner account" : "Sign in"}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {firstRun
              ? "This is the only account that can add editors later. Use a work email you check."
              : "Use the email and password issued for this workspace."}
          </p>

          {signedIn && !firstRun ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border border-line bg-ink/[0.03] px-3 py-2.5 text-[13px] text-ink">
              <span>
                Signed in as <strong className="font-semibold">{signedIn.email}</strong>
              </span>
              <Link href="/admin" className="text-accent underline underline-offset-4">
                Open the desk
              </Link>
            </div>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="mt-5 border border-[rgba(140,47,34,0.4)] bg-[rgba(140,47,34,0.08)] px-3 py-2 text-[13px] text-[#7c2b20]"
            >
              {error}
            </p>
          ) : null}

          {firstRun ? (
            <form
              method="post"
              action="/api/admin/session"
              className="mt-6 flex flex-col gap-4"
            >
              <input type="hidden" name="intent" value="setup" />
              <label className="flex flex-col gap-1.5">
                <span className="a-field-label">Your name</span>
                <input name="name" className="a-input" autoComplete="name" required maxLength={60} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="a-field-label">Work email</span>
                <input
                  name="email"
                  type="email"
                  className="a-input"
                  autoComplete="email"
                  required
                  maxLength={120}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="a-field-label">Password</span>
                <input
                  name="password"
                  type="password"
                  className="a-input"
                  autoComplete="new-password"
                  minLength={10}
                  required
                />
                <span className="text-[11px] text-faint">At least 10 characters.</span>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="a-field-label">Repeat password</span>
                <input
                  name="confirm"
                  type="password"
                  className="a-input"
                  autoComplete="new-password"
                  minLength={10}
                  required
                />
              </label>
              <button type="submit" className="a-btn a-btn-primary mt-1 w-full">
                Create account and open the desk
              </button>
            </form>
          ) : (
            <form
              method="post"
              action="/api/admin/session"
              className="mt-6 flex flex-col gap-4"
            >
              <input type="hidden" name="intent" value="login" />
              <label className="flex flex-col gap-1.5">
                <span className="a-field-label">Email</span>
                <input
                  name="email"
                  type="email"
                  className="a-input"
                  autoComplete="username"
                  required
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="a-field-label">Password</span>
                <input
                  name="password"
                  type="password"
                  className="a-input"
                  autoComplete="current-password"
                  required
                />
              </label>
              <label className="flex items-center gap-2 text-[13px] text-muted">
                <input type="checkbox" name="remember" className="h-4 w-4 accent-[#8a4a17]" />
                Keep me signed in for 30 days
              </label>
              <button type="submit" className="a-btn a-btn-primary mt-1 w-full">
                Sign in
              </button>
            </form>
          )}

          <p className="mt-6 text-[12px] leading-relaxed text-faint">
            This workspace is private. Content edits are saved as a draft until you publish them.
          </p>
        </div>
      </div>
    </div>
  );
}
