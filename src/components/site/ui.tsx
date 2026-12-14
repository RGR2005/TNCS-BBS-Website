import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";

export function ArrowRight({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M2 8h11M8.5 3.5 13 8l-4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

export function ArrowUpRight({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

export function ChevronDown({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden>
      <path d="M2 4.5 6 8.5l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="square" />
    </svg>
  );
}

export function CheckMark({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M2.5 7.5 5.5 10.5 11.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
    </svg>
  );
}

export function Rule() {
  return <div className="hairline w-full" aria-hidden />;
}

export function Eyebrow({
  children,
  tone = "accent",
  className = "",
}: {
  children: ReactNode;
  tone?: "accent" | "muted" | "dark";
  className?: string;
}) {
  const color = tone === "accent" ? "text-accent" : tone === "dark" ? "text-bone-muted" : "text-muted";
  return (
    <p className={`t-eyebrow flex items-center gap-3 ${color} ${className}`}>
      <span
        className={`inline-block h-1.5 w-1.5 shrink-0 ${tone === "dark" ? "bg-bone-ink" : "bg-accent"}`}
        aria-hidden
      />
      {children}
    </p>
  );
}

export function Cta({
  href,
  children,
  variant = "primary",
  size = "md",
  className = "",
  withArrow = true,
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "ghost";
  size?: "md" | "sm";
  className?: string;
  withArrow?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`btn ${variant === "primary" ? "btn-primary" : "btn-ghost"} ${
        size === "sm" ? "btn-sm" : ""
      } ${className}`}
    >
      {children}
      {withArrow ? <ArrowRight size={15} /> : null}
    </Link>
  );
}

export function SectionHead({
  eyebrow,
  title,
  lead,
  action,
  fields,
  tone = "light",
  className = "",
}: {
  eyebrow?: string;
  title?: ReactNode;
  lead?: ReactNode;
  action?: ReactNode;
  /** Live-edit handles: each line is rendered with its own content key. */
  fields?: {
    eyebrow?: { key: string; text: string };
    title?: Array<{ key: string; text: string }>;
    lead?: { key: string; text: string };
    accent?: boolean;
    titleId?: string;
  };
  tone?: "light" | "dark";
  className?: string;
}) {
  const eyebrowNode = fields?.eyebrow ? (
    <span data-field={fields.eyebrow.key}>{fields.eyebrow.text}</span>
  ) : (
    eyebrow
  );

  const titleFields = fields?.title;
  const titleNode = titleFields ? (
    <span id={fields?.titleId} className="block">
      {titleFields.map((line, index) => (
        <span
          key={line.key}
          data-field={line.key}
          className={
            fields?.accent && index === titleFields.length - 1
              ? "display-line display-line-dot"
              : "display-line"
          }
        >
          {line.text}
        </span>
      ))}
    </span>
  ) : (
    title
  );

  const leadNode = fields?.lead ? <span data-field={fields.lead.key}>{fields.lead.text}</span> : lead;

  return (
    <div className={`flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between ${className}`}>
      <div className="max-w-3xl">
        <Eyebrow tone={tone === "dark" ? "dark" : "accent"}>{eyebrowNode}</Eyebrow>
        <h2 className={`t-h2 mt-5 ${tone === "dark" ? "text-bone-ink" : "text-ink"}`}>{titleNode}</h2>
        {leadNode ? (
          <p className={`mt-5 max-w-[58ch] text-[15px] leading-relaxed md:text-base ${tone === "dark" ? "text-bone-muted" : "text-muted"}`}>
            {leadNode}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function Figure({
  src,
  alt,
  ratio = "16/9",
  className = "",
  priority = false,
  sizes = "(max-width: 768px) 100vw, 50vw",
  caption,
  captionField,
}: {
  src: string;
  alt: string;
  ratio?: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  caption?: string;
  captionField?: string;
}) {
  return (
    <figure className={`group relative overflow-hidden bg-surface ${className}`}>
      <div className="relative w-full overflow-hidden" style={{ aspectRatio: ratio }}>
        <div className="skeleton absolute inset-0" aria-hidden />
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="relative object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(5,7,8,0) 28%, rgba(5,7,8,0.55) 72%, rgba(5,7,8,0.86) 100%)",
          }}
          aria-hidden
        />
      </div>
      {caption ? (
        <figcaption className="t-label absolute bottom-3 left-4 bg-bg/85 px-2 py-1 text-ink">
          <span data-field={captionField ?? undefined}>{caption}</span>
        </figcaption>
      ) : null}
    </figure>
  );
}

export function MetaRow({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-3">
      {items.map(([k, v]) => (
        <div key={k} className="border-t border-line py-4 sm:border-l sm:border-t-0 sm:px-5 sm:first:border-l-0 sm:first:pl-0">
          <dt className="t-label text-faint">{k}</dt>
          <dd className="mt-2 text-sm text-ink-2">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Breadcrumb({ trail }: { trail: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="t-label flex flex-wrap items-center gap-2 text-faint">
      {trail.map((item, i) => (
        <span key={item.label} className="flex items-center gap-2">
          {i > 0 ? <span aria-hidden>/</span> : null}
          {item.href ? (
            <Link href={item.href} className="hover:text-accent">
              {item.label}
            </Link>
          ) : (
            <span className="text-ink-2" aria-current="page">
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
