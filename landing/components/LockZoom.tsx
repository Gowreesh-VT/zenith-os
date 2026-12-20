"use client";

import { useEffect, useRef } from "react";
import { Scene } from "./Clock";
import { easeIn, easeOut, lerp, onPinnedFrame, range } from "@/lib/motion";

/** A giant "ZENITH" is a window onto the lock screen; scrolling flies through the "I" into it. */
export default function LockZoom() {
  const sec = useRef<HTMLElement>(null);
  const mask = useRef<HTMLDivElement>(null);
  const letterI = useRef<HTMLSpanElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const planet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const m = mask.current!, I = letterI.current!, c = copy.current!, pl = planet.current!;
    const clock = pl.querySelector<HTMLElement>(".scene__clock")!;
    const measure = () => {
      const transform = m.style.transform;
      m.style.transform = "none";
      const mr = m.getBoundingClientRect(), ir = I.getBoundingClientRect();
      m.style.transform = transform;
      m.style.transformOrigin = `${ir.left - mr.left + ir.width / 2}px ${ir.top - mr.top + ir.height / 2}px`;
    };
    measure();
    addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    const off = onPinnedFrame(sec.current!, (f, p, near) => {
      if (!near) return;
      const z = range(p, 0.06, 0.68);
      m.style.transform = `scale(${Math.pow(90, easeIn(z))})`;
      m.style.opacity = String(1 - range(p, 0.55, 0.66));
      m.style.visibility = p > 0.66 ? "hidden" : "";
      pl.style.transform = `scale(${lerp(1.35, 1, easeOut(z))}) translate3d(${f.mx * -8}px, ${f.my * -6}px, 0)`;
      clock.style.opacity = String(range(p, 0.5, 0.64));
      const k = range(p, 0.68, 0.82);
      c.style.opacity = String(k);
      c.style.transform = `translateY(${(1 - k) * 30}px)`;
    });
    return () => { off(); removeEventListener("resize", measure); };
  }, []);

  return (
    <section className="maskzoom pin" id="lock" ref={sec} style={{ ["--len" as string]: "210vh" }}>
      <div className="pin__sticky">
        <div className="maskzoom__scene">
          <Scene ref={planet} name="planet" lazy />
        </div>
        <div className="maskzoom__mask" ref={mask} aria-hidden="true">
          <div className="maskzoom__word">ZEN<span ref={letterI}>I</span>TH</div>
        </div>
        <div className="maskzoom__copy" ref={copy}>
          <p className="kicker">04 · Lock screen</p>
          <h2>After five idle minutes, <em>the TV goes quiet.</em></h2>
          <p>The lock screen becomes Android&apos;s screensaver, with its own picture and its own cut-out. Here, the planet&apos;s ring passes in front of the clock.</p>
        </div>
      </div>
    </section>
  );
}
