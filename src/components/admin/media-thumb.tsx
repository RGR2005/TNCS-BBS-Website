"use client";

import { useEffect, useRef, useState } from "react";

const RETRY_MS = 450;
const MAX_RETRIES = 3;

function withRetry(url: string, attempt: number): string {
  if (!attempt) return url;
  return `${url}${url.includes("?") ? "&" : "?"}r=${attempt}`;
}

/**
 * A list thumbnail that never leaves a broken-image icon or an empty chip while
 * the file exists: a load that fails is retried from a fresh URL (a request
 * issued while the upload was still being written, or during a dev-server
 * recompile, answers 404 at that moment and never recovers on the same URL),
 * then it falls back to the original file, then to the file-kind label.
 *
 * The mount check matters: an image that failed before hydration never fires
 * React's onError, which left the broken icon on screen.
 */
export function MediaThumb({
  preview,
  original,
  kind,
  className = "",
}: {
  preview: string;
  original?: string;
  kind: string;
  className?: string;
}) {
  const [src, setSrc] = useState(preview);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const retryLater = () => {
    if (attempt < MAX_RETRIES) {
      if (!timer.current) timer.current = setTimeout(() => {
        timer.current = null;
        setAttempt((n) => n + 1);
      }, RETRY_MS);
      return;
    }
    if (original && src !== original) {
      setSrc(original);
      setAttempt(0);
      return;
    }
    setFailed(true);
  };

  useEffect(() => {
    const img = imgRef.current;
    if (!img || failed) return;
    if (img.complete && img.naturalWidth === 0) retryLater();
  });

  if (!preview || failed) return <span className="a-thumb-kind">{kind}</span>;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      src={withRetry(src, attempt)}
      alt=""
      decoding="async"
      className={className}
      onError={retryLater}
      onLoad={() => {
        if (timer.current) {
          clearTimeout(timer.current);
          timer.current = null;
        }
      }}
    />
  );
}
