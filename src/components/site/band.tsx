import type { ReactNode } from "react";

type BandProps = {
  tone?: "iron" | "bone";
  id?: string;
  className?: string;
  children: ReactNode;
};

/**
 * Page band. `bone` flips the whole colour token set to the light palette, so any
 * bg, text or border utility inside it resolves to the light values without a
 * second set of classes in each section.
 */
export function Band({ tone = "iron", id, className = "", children }: BandProps) {
  if (tone === "iron") {
    return (
      <div id={id} className={`relative ${className}`}>
        {children}
      </div>
    );
  }

  return (
    <div id={id} className={`tone-bone relative ${className}`}>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[rgba(245,241,230,0.5)]" />
      {children}
    </div>
  );
}
