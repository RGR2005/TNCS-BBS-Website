"use client";

import { useFormStatus } from "react-dom";

/**
 * Submit button that reports its own pending state, so a slow upload or a
 * folder create cannot be fired twice and the desk can see the action is
 * running.
 */
export function PendingButton({
  label,
  pendingLabel,
  className = "a-btn a-btn-primary w-full",
}: {
  label: string;
  pendingLabel: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}
