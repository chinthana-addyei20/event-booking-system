"use client";
import { useEffect, useState } from "react";

// Shows a date in the VIEWER's timezone. Done after mount to avoid server/browser mismatch.
export default function LocalTime({ iso }: { iso: string }) {
  const [text, setText] = useState("");
  useEffect(() => {
    setText(new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }));
  }, [iso]);
  return <time dateTime={iso}>{text || "\u00A0"}</time>;
}
