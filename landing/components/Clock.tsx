"use client";

import { forwardRef } from "react";
import { useNow } from "@/lib/clock";
import { THEMES, type SceneName } from "@/lib/site";

export function Time({ className }: { className?: string }) {
  const { time } = useNow();
  return <div className={className}>{time}</div>;
}

export function DateLine({ className = "scene__date" }: { className?: string }) {
  const { date } = useNow();
  return <div className={className}>{date}</div>;
}

type SceneProps = { name: SceneName; className?: string; id?: string; lazy?: boolean };

/** Wallpaper, live clock, and the subject cut out in front: the depth clock. */
export const Scene = forwardRef<HTMLDivElement, SceneProps>(function Scene({ name, className, id, lazy }, ref) {
  const t = THEMES[name];
  return (
    <div ref={ref} id={id} className={`scene${className ? " " + className : ""}`} data-scene={name}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="scene__bg" src={t.bg} alt="" draggable={false} loading={lazy ? "lazy" : undefined} />
      <div className="scene__clock">
        <DateLine />
        <Time className="scene__time" />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="scene__fg" src={t.fg} alt="" draggable={false} loading={lazy ? "lazy" : undefined} />
    </div>
  );
});
