"use client";

import type { ChangeEvent, InputHTMLAttributes } from "react";

function size(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

/**
 * A file input that refuses a selection the server could not accept, before
 * the form is sent. Online one request carries about 4 MB, so a too-large pick
 * is caught here with a plain sentence instead of a host error page.
 */
export function SizedFileInput({
  maxEach,
  maxTotal,
  onChange,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { maxEach: number; maxTotal?: number }) {
  const check = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    const big = files.find((file) => file.size > maxEach);
    const total = files.reduce((sum, file) => sum + file.size, 0);
    let message = "";
    if (big) {
      message = `“${big.name}” is ${size(big.size)}; files can be up to ${size(maxEach)}. Compress it, or save the PDF at a lower resolution.`;
    } else if (maxTotal && total > maxTotal) {
      message = `These files add up to ${size(total)}; one upload can carry ${size(maxTotal)}. Upload them in smaller groups.`;
    }
    input.setCustomValidity(message);
    if (message) input.reportValidity();
    onChange?.(event);
  };
  return <input type="file" {...props} onChange={check} />;
}
