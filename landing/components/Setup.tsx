"use client";

import { useEffect, useRef } from "react";
import { CopyCommand } from "./CopyCommand";
import { SplitText } from "./SplitText";
import { clamp, onFrame } from "@/lib/motion";

const STEPS: { title: string; text: React.ReactNode; code?: string; gold?: boolean }[] = [
  { title: "Get the tools ready", text: "Clone the repo and set up the small Python ADB client.", code: "git clone https://github.com/Gowreesh-VT/zenith-os" },
  { title: "Connect and back up", text: <>Read-only first: the package list, what&apos;s disabled, <code>getprop</code> and every setting go into <code>backup/</code> before a single change.</> },
  { title: "Debloat", text: <>Disable, never uninstall. One package per call through <code>tools/disable.sh</code>, which refuses HDMI, the tuner, the remote, Play Store and Android&apos;s core.</> },
  { title: "Build and install", text: "Build the launcher from source. The stock launcher is disabled only after Zenith OS is installed and confirmed as Home.", code: "launcher/build-and-install.sh" },
  { title: "Make it yours", text: <>Your wallpaper and its cut-out, clock size, dock apps, glass, glow. Every option is a key in <code>config.json</code>.</> },
  { title: "Lock screen as screensaver", text: "Point Android's screensaver at the Zenith OS clock. It takes over after five idle minutes." },
  { title: "Close ADB", text: "Switch network debugging off and check it. Only \"closed\" counts.", code: "tools/adb-closed.py 192.168.1.50" },
  { title: "Undo everything", text: "Changed your mind? One script puts every package back the way it was.", code: "tools/restore.sh", gold: true },
];

/** Sticky cards that stack; the ones underneath shrink and dim as the next arrives. */
export default function Setup() {
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stack = list.current!;
    const cards = Array.from(stack.children) as HTMLElement[];
    const numbers = cards.map(c => c.querySelector<HTMLElement>(".scard__n")!);
    const tops: number[] = [], heights: number[] = [];
    return onFrame(({ vh }) => {
      if (!tops.length) return;
      cards.forEach((c, i) => {
        let depth = 0;
        for (let j = i + 1; j < cards.length; j++) depth += clamp((vh - tops[j]) / (vh - (vh * 0.14 + j * 14)));
        c.style.transform = `scale(${1 - depth * 0.045})`;
        // numbers sit outside their cards, so each one fades as the next card slides over it
        const gap = i + 1 < cards.length ? (tops[i + 1] - tops[i]) / heights[i] : 1;
        numbers[i].style.opacity = String(clamp((gap - 0.25) / 0.65));
        c.style.filter = depth > 0.01 ? `brightness(${Math.max(0.35, 1 - depth * 0.2)})` : "";
      });
    }, ({ vh }) => {
      const r = stack.getBoundingClientRect();
      tops.length = heights.length = 0;
      if (r.top < vh * 1.5 && r.bottom > -vh) {
        for (const card of cards) {
          const c = card.getBoundingClientRect();
          tops.push(c.top);
          heights.push(c.height);
        }
      }
    });
  }, []);

  return (
    <section className="section setup" id="setup">
      <div className="wrap">
        <header className="sec-head sec-head--center">
          <p className="kicker">06 · Set up</p>
          <SplitText text="Eight steps. *All reversible.*" />
          <p className="sec-head__sub">Any Android TV or Google TV on Android 8.0+, with Network debugging on, and a laptop with Python 3, adb, JDK 17 and the Android SDK.</p>
        </header>

        <div className="stack-cards" ref={list}>
          {STEPS.map((s, i) => (
            <article key={s.title} className={`scard${s.gold ? " scard--gold" : ""}`} style={{ ["--i" as string]: i }}>
              <div className="scard__n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</div>
              <div className="scard__b">
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                {s.code && <CopyCommand command={s.code} />}
              </div>
            </article>
          ))}
        </div>

        <p className="agent-note" data-reveal>Or hand the whole job to a coding agent. Point it at the set-up guide and <code>AGENTS.md</code>, which holds the safety rules it must follow.</p>
      </div>
    </section>
  );
}
