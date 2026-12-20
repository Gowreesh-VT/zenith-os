"use client";

/* One requestAnimationFrame loop shared by every animated section.
   Components subscribe with onFrame(); the loop also smooths the pointer
   and tracks scroll velocity so effects can react to how fast you scroll. */

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const range = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t: number) => t * t * t;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const bell = (t: number, inEnd = 0.3, outStart = 0.7) =>
  t <= 0 || t >= 1 ? 0 : t < inEnd ? t / inEnd : t > outStart ? (1 - t) / (1 - outStart) : 1;

export type FrameInfo = {
  now: number;
  y: number;
  vel: number;
  frames: number; // elapsed time in 60 Hz frames
  vw: number;
  vh: number;
  /** pointer in -1..1, smoothed */
  mx: number;
  my: number;
};

type FrameCb = (f: FrameInfo) => void;

/** Zoom the loader hands over to the hero at. Any closer and the temple's spire leaves the frame. */
export const INTRO_Z = 1.05;

export const motion = {
  reduced: false,
  fine: false,
  ready: false,
  introZ: INTRO_Z,
};

// Advance once before subscribers run, independent of their registration order.
let zoomStart: number | null = null;
export function startIntroZoom() {
  zoomStart = performance.now();
}

const reads = new Set<FrameCb>();
const subs = new Set<FrameCb>();
const readySubs = new Set<() => void>();
const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
let started = false;
let lastY = 0;
let vel = 0;
let lastTime = 0;

function loop(now: number) {
  const y = window.scrollY;
  // Keep the same response at 60 Hz, on high-refresh screens and after missed frames.
  const frames = lastTime ? clamp((now - lastTime) * 0.06, 0.1, 4) : 1;
  lastTime = now;
  vel = lerp(vel, (y - lastY) / frames, 1 - 0.8 ** frames);
  if (Math.abs(vel) < 0.001) vel = 0;
  lastY = y;
  const follow = 1 - 0.94 ** frames;
  pointer.sx = lerp(pointer.sx, pointer.x, follow);
  pointer.sy = lerp(pointer.sy, pointer.y, follow);
  const f: FrameInfo = {
    now, y, vel, frames, vw: window.innerWidth, vh: window.innerHeight,
    mx: motion.reduced ? 0 : pointer.sx, my: motion.reduced ? 0 : pointer.sy,
  };
  if (zoomStart !== null) {
    const t = clamp((now - zoomStart) / 3400);
    motion.introZ = lerp(INTRO_Z, 1, (1 - Math.cos(Math.PI * t)) / 2);
    if (t >= 1) zoomStart = null;
  }
  // Finish every geometry read before the first component writes styles.
  reads.forEach(cb => cb(f));
  subs.forEach(cb => cb(f));
  requestAnimationFrame(loop);
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  motion.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  motion.fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (motion.reduced) motion.introZ = 1;
  lastY = scrollY;
  addEventListener("pointermove", e => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  requestAnimationFrame(loop);
}

export function initMotion() { start(); }

export function onFrame(cb: FrameCb, measure?: FrameCb) {
  start();
  if (measure) reads.add(measure);
  subs.add(cb);
  return () => { subs.delete(cb); if (measure) reads.delete(measure); };
}

/** Called once by the loader when the intro may play. */
export function setReady() {
  if (motion.ready) return;
  motion.ready = true;
  readySubs.forEach(cb => cb());
}
export function onReady(cb: () => void) {
  if (motion.ready) { cb(); return () => {}; }
  readySubs.add(cb);
  return () => { readySubs.delete(cb); };
}

/** Progress 0..1 of a pinned section (height > viewport), smoothed. */
export function onPinnedFrame(el: HTMLElement, draw: (f: FrameInfo, p: number, near: boolean) => void) {
  let p = 0, near = false;
  return onFrame(f => draw(f, p, near), f => {
    const r = el.getBoundingClientRect();
    near = r.bottom > -f.vh * 0.5 && r.top < f.vh * 1.5;
    const target = clamp(-r.top / Math.max(1, r.height - f.vh));
    p = motion.reduced || !near ? target : lerp(p, target, 1 - 0.86 ** f.frames);
    if (Math.abs(p - target) < 0.0004) p = target;
  });
}
