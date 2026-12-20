"use client";

import Image from "next/image";
import mark from "@/app/icon.svg";
import { useEffect, useRef } from "react";
import { clamp, initMotion, motion, onFrame } from "@/lib/motion";
import { REPO } from "@/lib/site";

const LINKS: [string, string][] = [
  ["#compare", "Before / After"],
  ["#depth", "Depth clock"],
  ["#features", "Features"],
  ["#results", "Results"],
  ["#setup", "Set up"],
];

export function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

export function BrandMark() {
  return <Image className="brand__mark" src={mark} width={30} height={30} alt="" unoptimized />;
}

/** Page furniture: nav, progress thread, grain, and page-wide behaviours
    (reveal on view, magnetic buttons, card tilt, smooth anchor scrolling). */
export default function Chrome() {
  const navRef = useRef<HTMLElement>(null);
  const threadRef = useRef<HTMLElement>(null);

  useEffect(() => {
    initMotion();
    const nav = navRef.current!, thread = threadRef.current!;
    const cleanups: (() => void)[] = [];
    const on = <K extends keyof DocumentEventMap>(t: Document | HTMLElement, ev: K, fn: (e: DocumentEventMap[K]) => void) => {
      t.addEventListener(ev, fn as EventListener);
      cleanups.push(() => t.removeEventListener(ev, fn as EventListener));
    };

    /* reveal on view */
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      e.target.dispatchEvent(new CustomEvent("inview"));
      io.unobserve(e.target);
    }), { threshold: 0.2, rootMargin: "0px 0px -5% 0px" });
    document.querySelectorAll(".split, [data-reveal], .diff").forEach(el => io.observe(el));
    cleanups.push(() => io.disconnect());

    /* active nav link */
    const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>(".nav__links a"));
    const secIO = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) links.forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-45% 0px -50% 0px" });
    LINKS.forEach(([h]) => { const el = document.querySelector(h); if (el) secIO.observe(el); });
    cleanups.push(() => secIO.disconnect());

    /* anchor links glide; pinned sections land at a useful point */
    on(document, "click", e => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href")!.slice(1);
      const el = id === "top" ? document.body : document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      let top = id === "top" ? 0 : el.getBoundingClientRect().top + scrollY;
      if (id === "depth") top += (el.offsetHeight - innerHeight) * 0.1;
      scrollTo({ top, behavior: motion.reduced ? "auto" : "smooth" });
    });

    /* magnetic + tilt (fine pointers only) */
    if (motion.fine && !motion.reduced) {
      document.querySelectorAll<HTMLElement>(".magnetic").forEach(b => {
        on(b, "pointermove", e => {
          const r = b.getBoundingClientRect();
          b.style.transition = "transform .15s";
          b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.28}px, ${(e.clientY - r.top - r.height / 2) * 0.38}px)`;
        });
        on(b, "pointerleave", () => { b.style.transition = "transform .6s cubic-bezier(.2,.8,.2,1)"; b.style.transform = ""; });
      });
      document.querySelectorAll<HTMLElement>(".tilt").forEach(c => {
        on(c, "pointermove", e => {
          const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          c.style.setProperty("--mx", x * 100 + "%"); c.style.setProperty("--my", y * 100 + "%");
          c.style.transition = "transform .12s, border-color .4s";
          c.style.transform = `perspective(900px) rotateY(${(x - 0.5) * 10}deg) rotateX(${(0.5 - y) * 8}deg) translateZ(0)`;
        });
        on(c, "pointerleave", () => { c.style.transition = "transform .7s cubic-bezier(.2,.8,.2,1), border-color .4s"; c.style.transform = ""; });
      });
    }

    /* per frame: thread, nav state */
    let navY = 0, max = 1;
    cleanups.push(onFrame(f => {
      thread.style.transform = `scaleX(${clamp(f.y / max)})`;
      nav.classList.toggle("is-solid", f.y > 40);
      if (Math.abs(f.y - navY) > 8) { nav.classList.toggle("is-hidden", f.y > navY && f.y > f.vh * 1.2); navY = f.y; }
    }, f => { max = Math.max(1, document.documentElement.scrollHeight - f.vh); }));

    return () => cleanups.forEach(c => c());
  }, []);

  return (
    <>
      <div className="grain" aria-hidden="true" />
      <div className="thread" aria-hidden="true"><i ref={threadRef} /></div>
      <header className="nav" ref={navRef}>
        <a className="brand" href="#top" aria-label="Zenith OS, back to top">
          <BrandMark />
          <span>Zenith <b>OS</b></span>
        </a>
        <nav className="nav__links" aria-label="Sections">
          {LINKS.map(([h, t]) => <a key={h} href={h}>{t}</a>)}
        </nav>
        <a className="btn btn--ghost btn--sm magnetic" href={REPO} target="_blank" rel="noopener">
          <GitHubIcon />
          <span>GitHub</span>
        </a>
      </header>
    </>
  );
}
