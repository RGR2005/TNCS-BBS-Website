import Link from "next/link";
import type { EnquiryStatus } from "@/lib/enquiries";
import { STATUS_LABEL } from "@/lib/enquiries";

export function PageHead({
  eyebrow,
  title,
  lead,
  actions,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="border-b border-line px-5 pb-6 pt-7 sm:px-8 lg:px-10">
      <p className="a-label">{eyebrow}</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <h1 className="a-title text-[clamp(2rem,6vw,3.1rem)] text-ink">{title}</h1>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {lead ? <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{lead}</p> : null}
    </header>
  );
}

export function Card({
  title,
  aside,
  children,
  className = "",
}: {
  title?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`a-card ${className}`}>
      {title || aside ? (
        <div className="a-card-head">
          {title ? (
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">{title}</h2>
          ) : (
            <span />
          )}
          {aside}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function StatusPill({ status }: { status: EnquiryStatus }) {
  return <span className={`a-pill a-pill-${status}`}>{STATUS_LABEL[status]}</span>;
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="a-title text-2xl text-ink-2">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{body}</p>
      {action ? (
        <Link href={action.href} className="a-btn a-btn-ghost mt-5">
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

export function Kpi({
  label,
  value,
  note,
  href,
}: {
  label: string;
  value: string;
  note: React.ReactNode;
  href: string;
}) {
  return (
    <Link href={href} className="a-card group flex flex-col gap-1 px-5 py-4 transition-colors hover:border-[rgba(138,74,23,0.5)]">
      <span className="a-label">{label}</span>
      <span className="a-title text-3xl text-ink">{value}</span>
      <span className="text-[12px] leading-snug text-muted">{note}</span>
    </Link>
  );
}

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const STAMP = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

export function formatDate(iso: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return DATE.format(date);
}

export function formatStamp(iso: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${STAMP.format(date)} UTC`;
}

export function usernameFromEmail(email: string): string {
  return email.split("@")[0].replace(/[._-]+/g, " ");
}
