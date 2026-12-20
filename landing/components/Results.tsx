"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { SplitText } from "./SplitText";
import { clamp, easeInOut, lerp, motion } from "@/lib/motion";
import css from "./Results.module.css";

type Row = { name: string; stock: number; zenith: number; unit: string; digits?: number; delta: string; worse?: boolean };

/** Measured on the TV, one run per state: zenith-os/docs/results.md. Lower is better for every row. */
const ROWS: Row[] = [
  { name: "Idle CPU, whole TV", stock: 19.1, zenith: 4.2, unit: "%", digits: 1, delta: "−78%" },
  { name: "Settings cold start", stock: 3.4, zenith: 1.3, unit: " s", digits: 1, delta: "−62%" },
  { name: "Home screen memory", stock: 68, zenith: 44, unit: " MB", delta: "−35%" },
  { name: "Return to Home", stock: 161, zenith: 108, unit: " ms", delta: "−33%" },
  { name: "Janky frames", stock: 52, zenith: 32, unit: "%", delta: "−20 pts" },
  { name: "Focus movement", stock: 325, zenith: 415, unit: " ms", delta: "+28%", worse: true },
];

/** Every bar is drawn relative to its own stock value, so stock ends on one shared line. */
const SCALE = Math.max(...ROWS.map(r => r.zenith / r.stock), 1);
const share = (r: Row, v: number) => (v / r.stock / SCALE) * 100;
const show = (r: Row, v: number) => v.toFixed(r.digits ?? 0) + r.unit;

const FIRST = 800; // ms the stock numbers stay before the first switch
const EVERY = 5000; // ms between switches after that
const MOVE = 1100; // ms each row takes
const STAGGER = 80;

const vars = (v: Record<string, string>) => v as CSSProperties;

export default function Results() {
  const panel = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const values = useRef<(HTMLSpanElement | null)[]>([]);
  const at = useRef(ROWS.map(() => 0)); // 0 = stock, 1 = Zenith OS
  const raf = useRef(0);
  const started = useRef(false);
  const [zenith, setZenith] = useState(false);
  const [visible, setVisible] = useState(false);
  const [auto, setAuto] = useState(true); // until the visitor picks a side
  const [held, setHeld] = useState(false); // pointer or keyboard focus is on the switch

  /** Moves every row to one side from wherever it is now; the number and its bar share one value. */
  const go = useCallback((to: 0 | 1) => {
    setZenith(to === 1);
    cancelAnimationFrame(raf.current);
    const from = [...at.current], t0 = performance.now();
    const frame = (now: number) => {
      let moving = false;
      ROWS.forEach((r, i) => {
        const t = motion.reduced ? 1 : clamp((now - t0 - i * STAGGER) / MOVE);
        if (t < 1) moving = true;
        const k = lerp(from[i], to, easeInOut(t));
        if (at.current[i] === k) return;
        at.current[i] = k;
        const v = lerp(r.stock, r.zenith, k);
        rows.current[i]?.style.setProperty("--end", share(r, v) + "%");
        rows.current[i]?.style.setProperty("--k", String(k));
        const label = values.current[i], text = show(r, v);
        if (label && label.textContent !== text) label.textContent = text;
      });
      if (moving) raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting);
      if (!e.isIntersecting) setAuto(true); // picks up again on the next visit
    }, { threshold: 0.5 });
    io.observe(panel.current!);
    return () => { io.disconnect(); cancelAnimationFrame(raf.current); };
  }, []);

  // alternates while it is being watched; with reduced motion it only settles on Zenith OS
  const playing = visible && auto && !held;
  useEffect(() => {
    if (!playing || (motion.reduced && started.current)) return;
    const wait = motion.reduced ? 0 : started.current ? EVERY : FIRST;
    const timer = setTimeout(() => { started.current = true; go(zenith ? 0 : 1); }, wait);
    return () => clearTimeout(timer);
  }, [playing, zenith, go]);

  const pick = (to: 0 | 1) => { started.current = true; setAuto(false); go(to); };

  return (
    <section className={`section ${css.results}`} id="results">
      <div className={`wrap ${css.layout}`}>
        <header className={css.intro}>
          <p className="kicker">05 · Measured, not guessed</p>
          <SplitText className={css.title} text="An old TV isn't slow because the hardware *gave up.*" />
          <p className={css.sub}>The same 2016 Sony BRAVIA and the same test, before and after. Flip between them.</p>
          <div className={css.switch} role="group" aria-label="Show results for" data-side={zenith ? "zenith" : "stock"}
            onPointerEnter={e => { if (e.pointerType === "mouse") setHeld(true); }} onPointerLeave={() => setHeld(false)}
            onFocus={e => { if (e.target.matches(":focus-visible")) setHeld(true); }} onBlur={() => setHeld(false)}>
            <button type="button" aria-pressed={!zenith} onClick={() => pick(0)}>Stock</button>
            <button type="button" aria-pressed={zenith} onClick={() => pick(1)}>Zenith OS</button>
          </div>
        </header>

        <div className={css.panel} ref={panel} style={vars({ "--stock": 100 / SCALE + "%" })}>
          <p className={css.axis} aria-hidden="true"><span>Stock</span></p>
          <ul className={css.rows}>
            {ROWS.map((r, i) => (
              <li key={r.name} className={`${css.row}${r.worse ? " " + css.worse : ""}`} ref={el => { rows.current[i] = el; }}
                style={vars({ "--end": share(r, r.stock) + "%", "--k": "0" })}>
                <span className={css.name}>{r.name}</span>
                <span className={css.track} aria-hidden="true"><i /><b /></span>
                <span className={css.value} aria-hidden="true">
                  <span ref={el => { values.current[i] = el; }}>{show(r, r.stock)}</span>
                </span>
                <span className={css.delta} aria-hidden="true">{r.delta}</span>
                <span className={css.sr}>
                  Stock {show(r, r.stock)}, Zenith OS {show(r, r.zenith)}, {r.delta}{r.worse ? ", slower" : ""}
                </span>
              </li>
            ))}
          </ul>
          <p className={css.note}>
            Shorter is better. Focus got slower because the new launcher glides between tiles. Boot time didn&apos;t improve
            (53 s, then 61 s). One run per state, so small differences are noise.
          </p>
        </div>
      </div>
    </section>
  );
}
