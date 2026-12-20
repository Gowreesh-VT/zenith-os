"use client";

import { useEffect, useRef } from "react";
import { SplitText } from "./SplitText";
import { clamp, easeInOut, lerp, motion } from "@/lib/motion";

const DIFFS: [string, string][] = [
  ["Sponsored rows & ads", "Gone"],
  ["Recommendation services", "Switched off"],
  ["20 preinstalled extras", "Disabled, not deleted"],
  ["A wall of tiles", "One clock, one dock"],
];

/** Drag-to-compare: stock Android TV home against Zenith OS, same TV, same size captures. */
export default function Compare() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cmp = ref.current!;
    let pos = 50, user = false, drag = false;
    const set = (v: number) => {
      pos = clamp(v, 0, 100);
      cmp.style.setProperty("--pos", pos + "%");
      cmp.setAttribute("aria-valuenow", String(Math.round(pos)));
    };
    const at = (e: PointerEvent) => { const r = cmp.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    const down = (e: PointerEvent) => { drag = true; user = true; cmp.classList.add("is-dragging"); cmp.setPointerCapture(e.pointerId); at(e); };
    const move = (e: PointerEvent) => { if (drag) at(e); };
    const up = () => { drag = false; cmp.classList.remove("is-dragging"); };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      user = true; set(pos + (e.key === "ArrowLeft" ? -5 : 5)); e.preventDefault();
    };
    cmp.addEventListener("pointerdown", down);
    cmp.addEventListener("pointermove", move);
    cmp.addEventListener("pointerup", up);
    cmp.addEventListener("pointercancel", up);
    cmp.addEventListener("keydown", key);

    // one demo sweep the first time it's seen
    let raf = 0;
    const demo = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      demo.disconnect();
      if (motion.reduced) return;
      const keys = [[0, 50], [900, 14], [2000, 86], [2900, 50]], t0 = performance.now();
      const f = (n: number) => {
        if (user) return;
        const t = n - t0;
        let i = 0;
        while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
        const [ta, va] = keys[i], [tb, vb] = keys[i + 1];
        set(lerp(va, vb, easeInOut(clamp((t - ta) / (tb - ta)))));
        if (t < keys[keys.length - 1][0]) raf = requestAnimationFrame(f);
      };
      raf = requestAnimationFrame(f);
    }, { threshold: 0.55 });
    demo.observe(cmp);

    return () => {
      cancelAnimationFrame(raf); demo.disconnect();
      cmp.removeEventListener("pointerdown", down); cmp.removeEventListener("pointermove", move);
      cmp.removeEventListener("pointerup", up); cmp.removeEventListener("pointercancel", up); cmp.removeEventListener("keydown", key);
    };
  }, []);

  return (
    <section className="section compare-sec" id="compare">
      <div className="wrap">
        <header className="sec-head">
          <p className="kicker">01 · Before / After</p>
          <SplitText text="Same TV. Same hardware. *Different software.*" />
          <p className="sec-head__sub">A 2016 Sony BRAVIA on Android TV 8.0. Drag the line: stock home on the left, Zenith OS on the right.</p>
        </header>

        <div className="compare-stage">
          <div className="compare" ref={ref} tabIndex={0} role="slider" aria-label="Before and after: drag to compare"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={50}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="compare__img compare__after" src="/assets/tv-home.avif" draggable={false} loading="lazy"
              alt="After: Zenith OS Home with the temple, a centred clock and a dock of app logos" />
            <div className="compare__before">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="compare__img" src="/assets/tv-stock.avif" draggable={false} loading="lazy"
                alt="Before: the stock Android TV home with sponsored rows and recommendations" />
            </div>
            <span className="compare__tag compare__tag--l">Before · stock</span>
            <span className="compare__tag compare__tag--r">After · Zenith OS</span>
            <div className="compare__handle">
              <div className="compare__knob">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
            </div>
          </div>
        </div>

        <ul className="diffs">
          {DIFFS.map(([was, now], i) => (
            <li key={was} className="diff" style={{ ["--d" as string]: i }}><s>{was}</s><b>{now}</b></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
