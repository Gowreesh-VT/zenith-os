"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Time } from "./Clock";
import { Weather } from "./Weather";
import { clamp, motion, onPinnedFrame, range } from "@/lib/motion";

/* ---------- small live demos inside the cards ---------- */

const APPS: [string, string][] = [["YouTube", "#ff2b2b"], ["JioHotstar", "#3a5bff"], ["Netflix", "#e50914"], ["Prime Video", "#00a8e1"], ["Play Store", "#1fb35b"]];

function FocusDemo() {
  const [i, setI] = useState(0);
  const [out, setOut] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let swap: ReturnType<typeof setTimeout>;
    const t = setInterval(() => {
      setOut(true);
      swap = setTimeout(() => { setI(v => (v + 1) % APPS.length); setOut(false); }, 300);
    }, 1900);
    return () => { clearInterval(t); clearTimeout(swap); };
  }, []);
  return (
    <div className="card__vis vis-focus" style={{ ["--c" as string]: APPS[i][1] }}>
      <div className="vis-focus__wash" />
      <div className={`vis-focus__name${out ? " is-out" : ""}`}>{APPS[i][0]}</div>
      <div className="vis-focus__dock">{APPS.map((a, k) => <i key={a[0]} className={k === i ? "is-on" : ""} />)}</div>
    </div>
  );
}

const TERM: [string, boolean][] = [
  ['<span class="g">$</span> TV_HOST=192.168.1.50 tools/disable.sh debloat.txt', false],
  ['<span class="dim">backup found · disable only, never uninstall</span>', true],
  ['com.sony.dtv.sonyselect      <span class="ok">disabled ✓</span>', true],
  ['com.sony.dtv.discovery       <span class="ok">disabled ✓</span>', true],
  ['com.google.android.feedback  <span class="ok">disabled ✓</span>', true],
  ['com.sony.dtv.smarthelp       <span class="ok">disabled ✓</span>', true],
  ['com.android.vending          <span class="g">refused: Play Store stays</span>', true],
  ['<span class="dim"># undo any time:</span> tools/restore.sh', true],
];

function Terminal() {
  const pre = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const el = pre.current!;
    let generation = 0;
    const reduced = motion.reduced || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
    const strip = (h: string) => h.replace(/<[^>]+>/g, "");
    const play = async (id: number) => {
      while (id === generation) {
        el.innerHTML = "";
        for (const [html, instant] of TERM) {
          if (id !== generation) return;
          if (instant || reduced) { el.insertAdjacentHTML("beforeend", html + "\n"); await wait(reduced ? 0 : 320); continue; }
          const txt = strip(html);
          for (let k = 1; k <= txt.length && id === generation; k++) {
            el.innerHTML = txt.slice(0, k).replace("$", '<span class="g">$</span>') + '<span class="caret"></span>';
            await wait(22);
          }
          if (id !== generation) return;
          el.innerHTML = html + "\n";
          await wait(300);
        }
        if (id !== generation) return;
        el.insertAdjacentHTML("beforeend", '<span class="caret"></span>');
        if (reduced) return;
        await wait(4200);
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      generation++;
      if (entry.isIntersecting) play(generation);
    }, { rootMargin: "120px" });
    io.observe(el);
    return () => { generation++; io.disconnect(); };
  }, []);
  return (
    <div className="card__vis vis-term">
      <div className="vis-term__bar"><i /><i /><i /><span>tools/disable.sh</span></div>
      <pre ref={pre} aria-label="Terminal: disabling packages one at a time" />
    </div>
  );
}

/* ---------- cards ---------- */

type CardDef = { n: string; title: string; text: string; vis: ReactNode };

const Img = ({ src, alt }: { src: string; alt: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} alt={alt} loading="lazy" />
);

const CARDS: CardDef[] = [
  {
    n: "01", title: "Depth clock", text: "The wallpaper's subject is drawn in front of the time, like a phone lock screen.",
    vis: (
      <div className="card__vis vis-depth">
        <Img src="/assets/temple-bg.avif" alt="" />
        <Time className="vis-depth__time" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="vis-depth__fg" src="/assets/temple-fg.avif" alt="" loading="lazy" />
      </div>
    ),
  },
  {
    n: "02", title: "Logo dock", text: "Each app's own icon, background removed, on dark glass. Works for apps you install later.",
    vis: <div className="card__vis vis-dock" />,
  },
  { n: "03", title: "Focus colour", text: "The focused app's name shows above the dock, and its colour washes over the background.", vis: <FocusDemo /> },
  {
    n: "04", title: "Lock screen", text: "Its own picture and depth layer, used as Android's screensaver after five idle minutes.",
    vis: <div className="card__vis"><Img src="/assets/tv-lock.avif" alt="The Zenith OS lock screen: a big clock with the temple dome rising in front" /></div>,
  },
  {
    n: "05", title: "Wallpaper picker", text: "A ••• tile at the end of the dock. Each wallpaper can bring its own cut-out and lock screen.",
    vis: <div className="card__vis"><Img src="/assets/tv-picker.avif" alt="The wallpaper picker on the TV: Theme default and City tower" /></div>,
  },
  {
    n: "06", title: "Weather", text: "Current conditions, and only if you set a location. It's the one thing the launcher asks the internet for.",
    vis: <Weather />,
  },
  { n: "07", title: "Debloat, safely", text: "Disable-only lists, one package per call. It refuses what the TV needs. One line restores everything.", vis: <Terminal /> },
  {
    n: "08", title: "Private by design", text: "No accounts, no analytics. INTERNET permission exists for the weather only.",
    vis: (
      <div className="card__vis vis-priv">
        <div className="vis-priv__shield">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <path d="M32 6l20 8v14c0 14-9 24-20 30C21 52 12 42 12 28V14z" fill="none" stroke="currentColor" strokeWidth="2.5" />
            <path d="M23 32l6 6 12-13" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <ul><li><s>Accounts</s></li><li><s>Analytics</s></li><li><s>Background polling</s></li><li><b>Weather, if you ask</b></li></ul>
      </div>
    ),
  },
];

/** Pinned section whose card track scrolls sideways as you scroll down. */
export default function Features() {
  const sec = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const meter = useRef<HTMLElement>(null);

  useEffect(() => {
    const s = sec.current!, tr = trackRef.current!, m = meter.current!;
    let shift = 0;
    const measure = () => {
      shift = Math.max(0, tr.scrollWidth - innerWidth);
      // Shorten the vertical gesture while keeping the full horizontal travel.
      s.style.height = shift * 0.74 + innerHeight * 1.15 + "px";
    };
    measure();
    addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    const off = onPinnedFrame(s, (f, p, near) => {
      if (!near) return;
      const q = range(p, 0.08, 0.95);
      tr.style.transform = `translate3d(${-q * shift}px, 0, 0) skewX(${motion.reduced ? 0 : clamp(f.vel * -0.04, -6, 6)}deg)`;
      m.style.transform = `scaleX(${q})`;
    });
    return () => { off(); removeEventListener("resize", measure); };
  }, []);

  return (
    <section className="hscroll pin" id="features" ref={sec}>
      <div className="pin__sticky">
        <div className="hscroll__head">
          <p className="kicker">03 · What you get</p>
          <h2>Everything it does, <em>side by side.</em></h2>
          <div className="hscroll__meter"><i ref={meter} /></div>
        </div>
        <div className="hscroll__track" ref={trackRef}>
          {CARDS.map(c => (
            <article key={c.n} className="card tilt">
              {c.vis}
              <div className="card__body"><span className="card__n">{c.n}</span><h3>{c.title}</h3><p>{c.text}</p></div>
            </article>
          ))}
          <div className="card card--end"><p>Plain Java.<br /><em>minSdk 26.</em><br />Built from source.</p></div>
        </div>
      </div>
    </section>
  );
}
