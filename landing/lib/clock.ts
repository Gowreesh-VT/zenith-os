"use client";

import { useSyncExternalStore } from "react";

/* Live time shared by every clock on the page.
   The server render shows a fixed placeholder; the browser swaps in the real time. */

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const fmtTime = (d: Date) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
export const fmtDate = (d: Date) => `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;

const PLACEHOLDER = "4:03|Sunday, 20 December";
let snapshot = PLACEHOLDER;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function read() {
  const d = new Date();
  const next = `${fmtTime(d)}|${fmtDate(d)}`;
  if (next !== snapshot) { snapshot = next; listeners.forEach(l => l()); }
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (!timer) { read(); timer = setInterval(read, 1000); }
  return () => {
    listeners.delete(l);
    if (!listeners.size && timer) { clearInterval(timer); timer = null; }
  };
}

export function useNow() {
  const s = useSyncExternalStore(subscribe, () => snapshot, () => PLACEHOLDER);
  const [time, date] = s.split("|");
  return { time, date };
}
