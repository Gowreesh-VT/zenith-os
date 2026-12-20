"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { easeOut, INTRO_Z, motion, initMotion, onFrame, setReady, startIntroZoom } from "@/lib/motion";
import { fmtDate, fmtTime } from "@/lib/clock";
import { THEMES } from "@/lib/site";

const T = THEMES.temple;

/** The lamps in the temple photo, in % of the picture. `ry` keeps each pool of light off the sky. */
const LAMPS = [
  { x: 7.7, y: 80.2, ry: 8 },
  { x: 19.5, y: 81, ry: 15 },
  { x: 39.4, y: 80.9, ry: 14 },
  { x: 51.9, y: 80.6, ry: 14 },
  { x: 70.7, y: 75, ry: 10 },
  { x: 79.6, y: 80.4, ry: 15 },
  { x: 93.2, y: 74, ry: 9 },
];

const NIGHT = 1300; // ms the night lasts when the pictures are already there
const WAIT_AT = 0.42; // progress holds here until the pictures have loaded
const GIVE_UP = 7000; // bound the wait for stalled requests
const DAWN = 2150; // ms the night takes to dissolve; the transitions in globals.css end just inside it
const OPEN_AT = 1800; // ms into dawn when the hero's headline starts, once no night is left over the stone behind it

const vars = (v: Record<string, number>) => v as CSSProperties;

/* eslint-disable @next/next/no-img-element */

// Rasterize each tint once, leaving the CSS-filtered image in place on
// browsers without canvas filters. The courtyard reuses the sky bitmap.
function cacheNight(images: HTMLImageElement[]) {
  const tinted = new Map<string, HTMLCanvasElement>();
  for (const img of images) {
    const layer = img.nextElementSibling as HTMLCanvasElement;
    const ctx = layer.getContext("2d");
    if (!ctx || !("filter" in ctx)) return;
    layer.width = img.naturalWidth;
    layer.height = img.naturalHeight;
    const cached = tinted.get(img.src);
    if (!cached) ctx.filter = getComputedStyle(img).filter;
    ctx.drawImage(cached ?? img, 0, 0);
    tinted.set(img.src, layer);
    img.hidden = true;
  }
}

function NightImage({ foreground = false }) {
  const className = foreground ? "scene__fg" : "scene__bg";
  return (
    <>
      <img className={className} src={foreground ? T.fg : T.bg} alt="" draggable={false} />
      <canvas className={className} />
    </>
  );
}

/**
 * Night before the hero. The clock counts up to the current time while the temple's lamps light
 * one by one: they are the progress bar. Dawn is this night dissolving over the live hero, sky
 * first, then stone, in one move with the zoom and the headline.
 */
export default function Loader() {
  const stage = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLDivElement>(null);
  const [photo, setPhoto] = useState(false);
  const [lit, setLit] = useState(0);
  const [phase, setPhase] = useState<"night" | "dawn">("night");
  const [gone, setGone] = useState(false);

  useEffect(() => {
    initMotion();
    const body = document.body;
    const open = () => {
      body.classList.remove("is-loading");
      body.classList.add("is-ready");
      setReady();
    };
    let raf = 0;

    if (motion.reduced) {
      open();
      raf = requestAnimationFrame(() => setGone(true));
      return () => cancelAnimationFrame(raf);
    }

    let cancelled = false;
    let stopZoom = () => {};
    const timers: ReturnType<typeof setTimeout>[] = [];
    const after = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

    const breakDawn = () => {
      setPhase("dawn");
      after(OPEN_AT, open);
      after(DAWN, () => setGone(true));
      startIntroZoom();
      stopZoom = onFrame(() => {
        if (!stage.current) return stopZoom();
        stage.current.style.setProperty("--z", String(motion.introZ));
      });
    };

    const root = stage.current!;
    const images = Array.from(root.querySelectorAll("img"));
    const hero = document.querySelectorAll<HTMLImageElement>(".tv__screen > .scene:first-child img");
    let loaded = false;
    let failed = false;
    let finished = false;
    const ready = Promise.all([document.fonts.ready, ...[...images, ...hero].map(img => img.decode())]);
    ready.then(() => {
      if (cancelled || finished) return;
      cacheNight(images);
      last = performance.now();
      loaded = true;
      setPhoto(true);
    }).catch(() => { failed = true; });

    const now = new Date();
    const target = (now.getHours() % 12) * 60 + now.getMinutes() || 720;
    if (dateRef.current) dateRef.current.textContent = fmtDate(now);
    const start = performance.now();
    let last = start;
    let prog = 0;
    const run = (t: number) => {
      prog = Math.min(prog + Math.max(0, t - last) / NIGHT, loaded ? 1 : WAIT_AT);
      last = Math.max(last, t);
      const end = prog >= 1 || (!loaded && (failed || t - start > GIVE_UP));
      const mins = Math.round(easeOut(prog) * target);
      if (timeRef.current) {
        timeRef.current.textContent = end ? fmtTime(new Date()) : `${Math.floor(mins / 60) || 12}:${String(mins % 60).padStart(2, "0")}`;
      }
      // the last lamp catches a little before the end, so it is burning when dawn starts
      setLit(end ? LAMPS.length : Math.min(LAMPS.length, Math.floor((prog / 0.9) * LAMPS.length)));
      if (!end) { raf = requestAnimationFrame(run); return; }
      finished = true;
      if (!loaded) {
        // A late photo must never switch the loader back on mid-dissolve.
        for (const img of hero) {
          if (img.complete) continue;
          img.classList.add("is-pending");
          const reveal = () => img.classList.remove("is-pending");
          img.decode().then(reveal, reveal);
        }
      }
      breakDawn();
    };
    raf = requestAnimationFrame(run);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stopZoom();
      timers.forEach(clearTimeout);
    };
  }, []);

  if (gone) return null;
  return (
    <div className={`loader is-${phase}${photo ? " has-photo" : ""}`} aria-hidden="true">
      <div className="loader__stage scene" data-scene="temple" ref={stage} style={vars({ "--z": INTRO_Z })}>
        <div className="loader__layer loader__layer--sky"><NightImage /></div>
        <div className="scene__clock loader__clock">
          <div className="scene__date" ref={dateRef}>&nbsp;</div>
          <div className="scene__time" ref={timeRef}>12:00</div>
        </div>
        <div className="loader__layer loader__layer--stone loader__layer--ground"><NightImage /></div>
        <div className="loader__layer loader__layer--stone"><NightImage foreground /></div>
        <div className="loader__lamps">
          {LAMPS.map((l, i) => (
            <i key={l.x} className={`loader__lamp${i < lit ? " is-lit" : ""}`} style={vars({ "--x": l.x, "--y": l.y, "--ry": l.ry })} />
          ))}
        </div>
      </div>
    </div>
  );
}
