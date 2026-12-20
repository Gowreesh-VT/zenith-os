"use client";

import { useEffect, useRef } from "react";
import { SplitText } from "./SplitText";
import { clamp, easeOut, lerp, motion, onFrame } from "@/lib/motion";
import { LICENSE, REPO, RESULTS, SETUP_GUIDE, THEMES } from "@/lib/site";

/** The last screen and the footer in one: the call to action, then the temple rising behind the name in giant letters. */
export default function Ending() {
  const stage = useRef<HTMLDivElement>(null);
  const temple = useRef<HTMLImageElement>(null);
  const word = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const s = stage.current!, t = temple.current!, w = word.current!;
    let r: DOMRect;
    return onFrame(({ vh }) => {
      if (r.top > vh || r.bottom < 0) return;
      const q = motion.reduced ? 1 : easeOut(clamp((vh - r.top) / r.height));
      t.style.transform = `translate3d(0, ${lerp(30, 0, q)}%, 0)`;
      w.style.transform = `translate3d(0, ${lerp(70, 0, q)}%, 0)`;
    }, () => { r = s.getBoundingClientRect(); });
  }, []);
  return (
    <section className="cta" id="get">
      <div className="cta__sky" aria-hidden="true" />
      <div className="cta__stars" aria-hidden="true" />
      <div className="cta__inner">
        <p className="kicker">Free · MIT licence</p>
        <SplitText text="Make an old TV *feel new.*" className="cta__title" />
        <div className="hero__cta hero__cta--center">
          <a className="btn btn--gold btn--lg magnetic" href={REPO} target="_blank" rel="noopener">
            <span>View on GitHub</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </a>
          <a className="btn btn--ghost btn--lg magnetic" href={SETUP_GUIDE} target="_blank" rel="noopener"><span>Read the set-up guide</span></a>
        </div>
      </div>
      <div className="cta__stage" ref={stage} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="cta__temple"><img ref={temple} src={THEMES.temple.fg} alt="" loading="lazy" /></div>
        <div className="cta__word" ref={word}><span>Zenith OS</span></div>
      </div>
      <footer className="cta__foot">
        <p>
          Built on <a href="https://github.com/Gathin23/cleanyourtv" target="_blank" rel="noopener">cleanyourtv</a> by Gathin and contributors (MIT).
        </p>
        <nav aria-label="Project">
          <a href={RESULTS} target="_blank" rel="noopener">Full results</a>
          <a href={LICENSE} target="_blank" rel="noopener">MIT licence</a>
          <a href="#top">Back to top</a>
        </nav>
      </footer>
    </section>
  );
}
