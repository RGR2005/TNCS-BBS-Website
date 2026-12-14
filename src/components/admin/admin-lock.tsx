import Link from "next/link";

/**
 * Shown to non-super admins when the desk is locked or frozen. The page keeps
 * the admin canvas so the sign-out and view-site paths still work, but no panel
 * content renders until a super administrator opens the desk again.
 */
function LockGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 1 1 8 0v3" />
    </svg>
  );
}
export function AdminLock({
  mode,
  eyebrow,
  title,
  message,
}: {
  mode: "locked" | "frozen";
  eyebrow: string;
  title: string;
  message: string;
}) {
  const text = message.trim() ||
    (mode === "frozen"
      ? "The admin desk is closed for now. Every session was signed out; sign-in reopens the moment the hold is lifted."
      : "The admin desk is closed for now. You can sign out below, but the panel stays closed until it is reopened.");
  const kicker = eyebrow.trim() || (mode === "frozen" ? "Desk frozen" : "Desk locked");
  const heading = title.trim() || (mode === "frozen" ? "Admin desk frozen" : "Admin desk locked");
  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center px-6 text-center">
      <span className="a-tag mb-6 inline-flex items-center gap-2 text-accent">
        <LockGlyph />
        {kicker}
      </span>
      <h1 className="a-title text-[34px] leading-none text-ink">
        {heading}
      </h1>
      <p className="mt-4 max-w-md text-[14px] leading-relaxed text-muted">{text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <form method="post" action="/api/admin/session">
          <input type="hidden" name="intent" value="logout" />
          <button type="submit" className="a-btn a-btn-ghost">
            Sign out
          </button>
        </form>
        <Link href="/" className="a-btn a-btn-primary">
          View site
        </Link>
      </div>
    </div>
  );
}
