"use client";

import { useEffect, useRef, useState } from "react";

/** Clipboard API first; the old way for plain-http pages (e.g. opened over the local network). */
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const focused = document.activeElement as HTMLElement | null;
    const box = document.createElement("textarea");
    box.value = text;
    box.readOnly = true;
    box.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.append(box);
    box.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch {}
    box.remove();
    focused?.focus({ preventScroll: true });
    return ok;
  }
}

/** A command with a button that copies it and says so for two seconds. */
export function CopyCommand({ command }: { command: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const code = useRef<HTMLElement>(null);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onClick = async () => {
    const ok = await copy(command);
    // if the browser refuses, leave the command selected so it can be copied by hand
    if (!ok) window.getSelection()?.selectAllChildren(code.current!);
    setState(ok ? "done" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  };

  return (
    <div className="cmd" data-state={state}>
      <code ref={code}>{command}</code>
      <button type="button" className="cmd__btn" onClick={onClick} aria-label={`Copy command: ${command}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <g className="cmd__copy"><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5.5 15H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h8.5A1.5 1.5 0 0 1 15 5v.5" /></g>
          <path className="cmd__tick" d="M5 12.5l4.6 4.6L19 7.5" pathLength="1" />
        </svg>
        <span className="cmd__label" aria-hidden="true">{state === "done" ? "Copied" : state === "failed" ? "Selected" : "Copy"}</span>
      </button>
      <span className="cmd__status" role="status">{state === "done" ? "Copied" : state === "failed" ? "Couldn't copy. The command is selected." : ""}</span>
    </div>
  );
}
