"use client";

import { useEffect, useRef } from "react";
import { DateLine, Time } from "./Clock";
import { easeInOut, lerp, onPinnedFrame, range } from "@/lib/motion";

const STEPS: [string, string][] = [
  ["The picture.", "Any wallpaper you like."],
  ["The time.", "Drawn on its own layer, big and centred."],
  ["The subject, cut out.", "A second PNG with only the dome."],
  ["Stacked.", "The dome now stands in front of the clock."],
];

/** Exploded 3D view of the three layers that collapses into the finished lock screen as you scroll. */
export default function Depth() {
  const sec = useRef<HTMLElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const steps = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const st = stack.current!;
    const [bg, clock, fg] = Array.from(st.children) as HTMLElement[];
    const items = Array.from(steps.current!.children) as HTMLElement[];
    return onPinnedFrame(sec.current!, (f, p, near) => {
      if (!near) return;
      const e = easeInOut(range(p, 0.14, 0.84));
      const small = f.vw < 900;
      const gap = (1 - e) * (small ? 70 : 170);
      st.style.transform = `translateY(${(1 - e) * (small ? 4 : 6)}vh) rotateX(${(1 - e) * 54 - f.my * 5}deg) rotateY(${f.mx * 7}deg) rotateZ(${(1 - e) * -30}deg) scale(${lerp(small ? 0.8 : 0.74, 1, e)})`;
      bg.style.transform = `translateZ(${-gap}px)`;
      fg.style.transform = `translateZ(${gap}px)`;
      const o = String(1 - range(e, 0.6, 1));
      [bg, clock, fg].forEach(pl => pl.style.setProperty("--o", o));
      const idx = p < 0.22 ? 0 : p < 0.4 ? 1 : p < 0.58 ? 2 : 3;
      items.forEach((li, i) => li.classList.toggle("is-on", i <= idx));
      clock.style.opacity = idx >= 1 || e > 0.5 ? "1" : ".25";
      fg.style.opacity = idx >= 2 || e > 0.5 ? "1" : ".25";
    });
  }, []);

  return (
    <section className="depth pin" id="depth" ref={sec} style={{ ["--len" as string]: "235vh" }}>
      <div className="pin__sticky">
        <div className="depth__copy">
          <p className="kicker">02 · How the depth clock works</p>
          <h2 className="depth__title">Three layers. <em>One illusion.</em></h2>
          <ol className="depth__steps" ref={steps}>
            {STEPS.map(([b, t], i) => <li key={b} className={i === 0 ? "is-on" : ""}><b>{b}</b> {t}</li>)}
          </ol>
        </div>
        <div className="depth__view">
          <div className="stack" ref={stack}>
            <div className="plane plane--bg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/dome-bg.avif" alt="" loading="lazy" draggable={false} />
              <span className="plane__tag">lock.jpg</span>
            </div>
            <div className="plane plane--clock">
              <div className="plane__clock"><DateLine /><Time /></div>
              <span className="plane__tag">clock</span>
            </div>
            <div className="plane plane--fg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/dome-fg.avif" alt="" loading="lazy" draggable={false} />
              <span className="plane__tag">lock_fg.png</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
