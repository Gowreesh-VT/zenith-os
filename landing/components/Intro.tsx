"use client";

import { useEffect, useRef, useState } from "react";
import { Scene } from "./Clock";
import { bell, clamp, easeInOut, easeOut, lerp, motion, onPinnedFrame, range } from "@/lib/motion";
import { REPO, THEMES, type SceneName } from "@/lib/site";

/** Wallpapers the hero cycles through on its own. Whichever one is showing when you scroll stays, all the way into the TV. */
const CYCLE: SceneName[] = ["temple", "city", "dome"];
const HOLD = 6000; // ms each wallpaper stays
const WIPE = 1500; // ms of the sunrise wipe
const HURRY = 5; // how much faster a wipe finishes once you scroll

const CALLOUTS = [
  { x: 0, y: 0, side: "r", title: "Depth clock", text: "drawn between the picture and its cut-out" },
  { x: 5, y: 10, side: "l", title: "Live weather", text: "only if you set a location" },
  { x: 12, y: 71, side: "l", title: "Focus colour", text: "the app's name and tint" },
  { x: 94.5, y: 87, side: "r", title: "Logo dock", text: "real icons on dark glass" },
];
/** Where the depth-clock callout points: the last digit, which sits elsewhere on each wallpaper. */
const CLOCK_AT: Record<SceneName, [number, number]> = { temple: [66, 30], city: [65, 36], dome: [65, 42], planet: [65, 50] };

/** How far the clock sinks (share of the height). The dome's cut-out ends just below its clock, so there it barely moves. */
const SINK: Record<SceneName, number> = { temple: 0.07, city: 0.07, dome: 0.015, planet: 0.04 };

/** Pieces of the real Zenith OS interface, see-through so they sit on any wallpaper, placed in 1920×1080 units. */
const UI = [
  { key: "dock", src: "/assets/ui-dock.avif", box: [96, 842, 1728, 198] },
  { key: "weather", src: "/assets/ui-weather.avif", box: [92, 62, 158, 88] },
  { key: "buttons", src: "/assets/ui-buttons.avif", box: [1496, 36, 338, 118] },
] as const;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/** Fully transparent layers are hidden too, so the browser does not keep a full-screen picture of them. */
function fade(el: HTMLElement, opacity: number) {
  el.style.opacity = String(opacity);
  el.style.visibility = opacity > 0 ? "" : "hidden";
}

function setSceneImages(el: HTMLElement, name: SceneName) {
  const t = THEMES[name];
  el.dataset.scene = name;
  const bg = el.querySelector<HTMLImageElement>(".scene__bg")!, fg = el.querySelector<HTMLImageElement>(".scene__fg")!;
  bg.src = t.bg;
  fg.src = t.fg;
  return Promise.all([bg, fg].map(i => i.decode().catch(() => {})));
}

/**
 * Hero: the depth clock on a wallpaper that changes by itself.
 * Scroll: the clock sinks behind the subject, then the whole scene settles into a TV
 * and the real Zenith OS interface assembles on top of it.
 */
export default function Intro() {
  const sec = useRef<HTMLElement>(null);
  const tv = useRef<HTMLDivElement>(null);
  const sceneA = useRef<HTMLDivElement>(null);
  const sceneB = useRef<HTMLDivElement>(null);
  const uiRefs = useRef<(HTMLImageElement | null)[]>([]);
  const focusLabel = useRef<HTMLDivElement>(null);
  const wash = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const carousel = useRef<HTMLDivElement>(null);
  const bars = useRef<(HTMLElement | null)[]>([]);
  const say1 = useRef<HTMLDivElement>(null);
  const say2 = useRef<HTMLDivElement>(null);
  const callouts = useRef<HTMLDivElement>(null);
  const current = useRef<SceneName>("temple");
  const busy = useRef(false);
  const jump = useRef<(n: SceneName) => void>(() => {});
  const [shown, setShown] = useState<SceneName>("temple");

  useEffect(() => {
    const s = sec.current!, tvEl = tv.current!;
    const bezel = tvEl.querySelector<HTMLElement>(".tv__bezel")!, stand = tvEl.querySelector<HTMLElement>(".tv__stand")!;
    const glow = tvEl.querySelector<HTMLElement>(".tv__glow")!, shine = tvEl.querySelector<HTMLElement>(".tv__shine")!;
    let front = sceneA.current!, back = sceneB.current!; // they trade places after every wipe
    const cos = Array.from(callouts.current!.children) as HTMLElement[];
    const parts = cos.map(c => ({ dot: c.children[0] as HTMLElement, line: c.children[1] as HTMLElement, pill: c.children[2] as HTMLElement }));
    let sizes = parts.map(q => [q.pill.offsetWidth, q.pill.offsetHeight]);
    const measure = () => { sizes = parts.map(q => [q.pill.offsetWidth, q.pill.offsetHeight]); };
    addEventListener("resize", measure);

    /* ---- wallpaper carousel ---- */
    let shownAt = performance.now(), scrolled = false, gone = false;
    const go = async (name: SceneName) => {
      if (busy.current || scrolled || name === current.current) return;
      busy.current = true;
      await setSceneImages(back, name);
      // scrolled away while the picture was loading: keep the one on screen
      if (gone || scrolled) { busy.current = false; return; }
      current.current = name;
      tvEl.dataset.scene = name;
      setShown(name);
      wipe = 0;
    };
    /** One frame of the wipe. Driven here, not by a CSS transition, so scrolling can hurry it without a restart. */
    let wipe = -1; // 0..1 while a wipe runs
    const drawWipe = (frames: number) => {
      wipe = motion.reduced ? 1 : Math.min(1, wipe + (frames * (1000 / 60) * (scrolled ? HURRY : 1)) / WIPE);
      const [bg, clock, fg] = Array.from(back.children) as HTMLElement[];
      const done = wipe === 1, inn = range(wipe, 0.2, 1);
      back.style.clipPath = done ? "" : `circle(${easeInOut(wipe) * 150}% at 50% 120%)`;
      bg.style.scale = fg.style.scale = done ? "" : String(1.12 - 0.12 * easeOut(wipe));
      clock.style.opacity = done ? "" : String(easeOut(inn));
      clock.style.filter = done ? "" : `blur(${(1 - easeOut(inn)) * 10}px)`;
      back.classList.add("is-on");
      if (!done) return;
      back.classList.remove("scene--next", "is-on");
      front.classList.add("scene--next");
      [front, back] = [back, front];
      wipe = -1;
      busy.current = false;
      shownAt = performance.now();
    };
    jump.current = n => { shownAt = performance.now(); go(n); };
    let lastP = -1, lastZoom = 0, lastWidth = 0, lastHeight = 0;
    let lastScene: SceneName | undefined;
    let wasReady = false;

    const off = onPinnedFrame(s, (f, p, near) => {
      scrolled = p > 0.004;
      if (wipe >= 0) drawWipe(f.frames);

      // carousel: runs only at the top of the page; scrolling keeps the wallpaper that is showing
      if (!motion.ready) shownAt = f.now; // the first wallpaper gets its full turn after the loader
      else if (!busy.current) {
        if (scrolled) shownAt = f.now;
        else if (!document.hidden && !motion.reduced && f.now - shownAt > HOLD) {
          go(CYCLE[(CYCLE.indexOf(current.current) + 1) % CYCLE.length]);
        }
      } else shownAt = f.now;
      if (!near) return;
      const fill = busy.current ? 0 : clamp((f.now - shownAt) / HOLD);
      bars.current.forEach((el, i) => {
        if (!el) return;
        const idx = CYCLE.indexOf(current.current);
        el.style.transform = `scaleX(${i < idx ? 1 : i === idx ? (busy.current ? 0 : fill) : 0})`;
      });

      const { vw, vh } = f;
      // The carousel meter can run alone once the TV has settled.
      if (p === lastP && motion.introZ === lastZoom && front.dataset.scene === lastScene && wipe < 0 &&
          vw === lastWidth && vh === lastHeight && wasReady === motion.ready) return;
      lastP = p; lastZoom = motion.introZ; lastScene = front.dataset.scene as SceneName;
      lastWidth = vw; lastHeight = vh; wasReady = motion.ready;
      const A = easeOut(range(p, 0, 0.28));          // clock sinks behind the subject
      const C = easeInOut(range(p, 0.28, 0.66));     // scene settles into a TV
      const cw = Math.max(vw, (vh * 16) / 9), ch = (cw * 9) / 16;
      // each wallpaper is centred on its own focal point; the incoming one is offset inside the TV, so a wipe never moves the old one
      const lim = (cw - vw) / 2;
      const centre = (n: SceneName) => clamp((0.5 - (n === "temple" && vw / vh < 0.8 ? 0.57 : THEMES[n].focal)) * cw, -lim, lim);
      const offX0 = centre(front.dataset.scene as SceneName);
      const tw = vw < 760 ? vw * 0.92 : Math.min(vw * 0.7, (vh * 0.58 * 16) / 9);
      const sc = lerp(1, tw / cw, C), offX = lerp(offX0, 0, C), ty = lerp(0, vw < 760 ? 0 : -vh * 0.015, C);
      tvEl.style.width = cw + "px";
      tvEl.style.height = ch + "px";
      tvEl.style.transform = `translate3d(${(vw - cw) / 2 + offX}px, ${(vh - ch) / 2 + ty}px, 0) scale(${sc})`;
      tvEl.style.setProperty("--r", (C * 14) / sc + "px");
      fade(bezel, range(C, 0.25, 1));
      fade(stand, range(C, 0.5, 1));
      fade(glow, range(C, 0.3, 1) * 0.55);
      fade(shine, range(C, 0.4, 1) * 0.7);

      // the picture and its cut-out always move together, so the cut never shows
      const zoom = motion.introZ * (1 + 0.06 * A * (1 - C));
      const sink = A * (1 - C);
      [front, back].forEach(scene => {
        const [bg, clock, fg] = Array.from(scene.children) as HTMLElement[];
        const shift = scene === front ? 0 : (centre(scene.dataset.scene as SceneName) - offX0) * (1 - C);
        scene.style.transform = shift ? `translateX(${shift}px)` : "";
        const t = `scale(${zoom})`;
        bg.style.transform = t;
        fg.style.transform = t;
        clock.style.transform = `translate(-50%, -50%) translateY(${sink * ch * SINK[scene.dataset.scene as SceneName]}px) scale(${(motion.introZ * 0.5 + 0.5) * (1 - 0.06 * sink)})`;
      });

      // the interface assembles once the TV has formed
      const dock = range(p, 0.5, 0.63), top = range(p, 0.56, 0.68), lab = range(p, 0.6, 0.7);
      uiRefs.current.forEach((el, i) => {
        if (!el) return;
        const k = easeOut(i === 0 ? dock : top);
        fade(el, k);
        el.style.transform = i === 0 ? `translateY(${(1 - k) * 60}%)` : `translateY(${(1 - k) * (i === 1 ? -30 : -30)}%) scale(${0.9 + 0.1 * k})`;
      });
      const fl = focusLabel.current!;
      fade(fl, lab);
      fl.style.transform = `translateY(${(1 - easeOut(lab)) * 40}%)`;
      // focusing YouTube washes its red over the picture, as Zenith OS does
      fade(wash.current!, easeOut(range(p, 0.52, 0.68)));

      if (motion.ready) {
        const hf = 1 - range(p, 0, 0.08);
        const h = hero.current!, car = carousel.current!;
        h.style.opacity = String(hf);
        h.style.transform = `translateY(${(1 - hf) * -40}px)`;
        h.style.pointerEvents = hf < 0.2 ? "none" : "";
        // gone before the first caption arrives beside it; its slow entrance must not delay that
        const cf = 1 - range(p, 0, 0.045);
        if (cf < 1) car.style.transition = "none";
        fade(car, cf);
        car.style.pointerEvents = cf < 0.2 ? "none" : "";
      }
      const s1 = bell(range(p, 0.05, 0.3), 0.3, 0.7);
      say1.current!.style.opacity = String(s1);
      say1.current!.style.transform = `translate(-50%, 0) translateY(${(1 - range(p, 0.05, 0.13)) * 24}px)`;
      const s2 = range(p, 0.62, 0.72) * (1 - range(p, 0.97, 1));
      say2.current!.style.opacity = String(s2);
      say2.current!.style.transform = `translate(-50%, -50%) translateY(${(1 - s2) * 30}px)`;

      const d = range(p, 0.74, 0.88);
      const scx = vw / 2 + offX, scy = vh / 2 + ty, w = cw * sc, hh = ch * sc;
      const roomy = vw >= 1100;
      cos.forEach((el, i) => {
        const k = clamp(d * 1.6 - i * 0.15), co = CALLOUTS[i], q = parts[i], [pw, ph] = sizes[i];
        fade(el, k);
        if (!roomy || !k) return;
        const [cx, cy] = i === 0 ? CLOCK_AT[current.current] : [co.x, co.y];
        const x = scx - w / 2 + (cx / 100) * w, y = scy - hh / 2 + (cy / 100) * hh;
        q.dot.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${0.4 + 0.6 * k})`;
        const edge = co.side === "l" ? scx - w / 2 - 28 : scx + w / 2 + 28;
        const px = co.side === "l" ? edge - pw : edge;
        const from = Math.min(x, edge), len = Math.abs(edge - x);
        q.line.style.transform = `translate3d(${from}px, ${y}px, 0) scaleX(${k})`;
        q.line.style.width = len + "px";
        q.line.style.transformOrigin = co.side === "l" ? "100% 50%" : "0 50%";
        q.pill.style.transform = `translate3d(${px + (co.side === "l" ? -1 : 1) * (1 - k) * 20}px, ${y - ph / 2}px, 0)`;
      });
    });
    return () => { gone = true; off(); removeEventListener("resize", measure); };
  }, []);

  return (
    <section className="intro pin" id="intro" ref={sec} style={{ ["--len" as string]: "305vh" }}>
      <div className="pin__sticky">
        <div className="tv" ref={tv} data-scene="temple">
          <div className="tv__glow" aria-hidden="true" />
          <div className="tv__bezel" aria-hidden="true" />
          <div className="tv__stand" aria-hidden="true"><i /><b /></div>
          <div className="tv__screen" role="img" aria-label="Zenith OS Home on a TV: a wallpaper with the time behind its subject, and a glass dock of app logos">
            <Scene ref={sceneA} name="temple" />
            <Scene ref={sceneB} name="city" className="scene--next" />
            <div className="tv__wash" ref={wash} aria-hidden="true" />
            <div className="tv__ui" aria-hidden="true">
              {UI.map((u, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={u.key} ref={el => { uiRefs.current[i] = el; }} src={u.src} alt="" draggable={false}
                  className={`tv__piece tv__piece--${u.key}`}
                  style={{ left: pct(u.box[0], 1920), top: pct(u.box[1], 1080), width: pct(u.box[2], 1920), height: pct(u.box[3], 1080) }} />
              ))}
              <div className="tv__focus" ref={focusLabel}>YouTube</div>
            </div>
            <div className="tv__shine" aria-hidden="true" />
          </div>
        </div>

        <div className="hero" ref={hero}>
          <p className="kicker"><span className="pulse" /> Open source · Android TV launcher · MIT</p>
          <h1 className="hero__title">
            <span className="line"><span>Your TV,</span></span>
            <span className="line"><span><em>finally</em> calm.</span></span>
          </h1>
          <p className="hero__sub">A lock-screen style home screen for Android TV, on a debloated, faster TV. No root. Nothing uninstalled. Every step undoable.</p>
          <div className="hero__cta">
            <a className="btn btn--gold magnetic" href={REPO} target="_blank" rel="noopener">
              <span>Get Zenith OS</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </a>
            <a className="btn btn--ghost magnetic" href="#compare"><span>See the difference</span></a>
          </div>
        </div>

        <div className="carousel" ref={carousel} role="group" aria-label="Wallpapers, changing automatically">
          <span className="carousel__now" aria-live="polite">
            <span className="carousel__label">Wallpaper</span>
            <b key={shown}>{THEMES[shown].label}</b>
          </span>
          <div className="carousel__bars">
            {CYCLE.map((n, i) => (
              <button key={n} type="button" className="carousel__bar" aria-label={`Show the ${THEMES[n].label} wallpaper`}
                aria-current={shown === n} onClick={() => jump.current(n)}>
                <i ref={el => { bars.current[i] = el; }} />
              </button>
            ))}
          </div>
        </div>

        <div className="intro__say" ref={say1} aria-hidden="true"><span>The subject stands</span> <em>in front of the time.</em></div>
        <div className="intro__say intro__say--b" ref={say2} aria-hidden="true"><span>Then it&apos;s just</span> <em>your TV.</em></div>

        <div className="callouts" ref={callouts} aria-hidden="true">
          {CALLOUTS.map(c => (
            <div key={c.title} className="callout" data-side={c.side}>
              <i />
              <s />
              <span><b>{c.title}</b> {c.text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
