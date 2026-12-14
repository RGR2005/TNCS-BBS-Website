/** Section builder types, safe for the browser: the editor imports these. */
export const SECTION_KINDS = ["text", "split", "slider"] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

export type Slide = { src: string; caption: string };

export type SectionData = {
  eyebrow: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  side: "left" | "right";
  slides: Slide[];
};

export const EMPTY_DATA: SectionData = {
  eyebrow: "",
  heading: "",
  body: "",
  ctaLabel: "",
  ctaHref: "",
  image: "",
  side: "right",
  slides: [],
};

export const KIND_LABEL: Record<SectionKind, string> = {
  text: "Text block",
  split: "Image + text",
  slider: "Image slider",
};

export const KIND_HINT: Record<SectionKind, string> = {
  text: "A heading, paragraphs and an optional button.",
  split: "One picture beside the copy, either side.",
  slider: "A swipeable set of pictures with captions.",
};
