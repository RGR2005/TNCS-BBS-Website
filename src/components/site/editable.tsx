import { t, type Copy } from "@/lib/copy";

/**
 * One editable line. Renders its written text, or the stored override for the
 * key, and marks itself so the visual editor can find and type into it.
 *
 * `as` picks the tag: most lines are inline spans, paragraphs and headings need
 * their own element to keep the layout they were designed with.
 */
export function Ed({
  c,
  k,
  d,
  as: Tag = "span",
  className,
}: {
  c?: Copy;
  k: string;
  d: string;
  as?: "span" | "p" | "h1" | "h2" | "h3" | "div" | "li" | "strong";
  className?: string;
}) {
  return (
    <Tag data-field={k} className={className}>
      {t(c, k, d)}
    </Tag>
  );
}
