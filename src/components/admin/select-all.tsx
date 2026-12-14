"use client";

/** Header checkbox for the enquiry table: ticks or clears every row's box. */
export function SelectAll() {
  return (
    <input
      type="checkbox"
      aria-label="Select every enquiry on this page"
      onChange={(event) => {
        const checked = event.currentTarget.checked;
        const form = event.currentTarget.form;
        if (!form) return;
        form.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((box) => {
          box.checked = checked;
        });
      }}
      className="h-3.5 w-3.5 accent-[#8a4a17]"
    />
  );
}
