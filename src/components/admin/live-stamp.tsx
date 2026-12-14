"use client";

import { useEffect, useState } from "react";

function ago(ms: number) {
  const minutes = Math.round(ms / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

export function LiveStamp({ iso, label }: { iso: string; label: string }) {
  const [age, setAge] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setAge(ago(Date.now() - Date.parse(iso)));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [iso]);

  return <time dateTime={iso}>{age ?? label}</time>;
}
