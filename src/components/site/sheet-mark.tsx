/** Placeholder drawn where a set has no cover image yet: a plain A1 sheet outline. */
export function SheetMark() {
  return (
    <span className="sample-stamp" aria-hidden="true">
      <svg viewBox="0 0 48 62" fill="none" stroke="currentColor" strokeWidth="1.2">
        <rect x="1" y="1" width="46" height="60" />
        <path d="M1 12h46" />
        <path d="M8 20h18M8 26h24M8 32h12" />
        <rect x="26" y="38" width="15" height="16" />
        <path d="M8 42h12M8 47h12M8 52h12" />
      </svg>
    </span>
  );
}
