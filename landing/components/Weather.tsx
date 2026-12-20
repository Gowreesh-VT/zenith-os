"use client";

import { useEffect, useState } from "react";

// Same source and the same reading of the weather codes as the launcher (MainActivity.weatherSymbol).
const URL = "https://api.open-meteo.com/v1/forecast?latitude=13.0827&longitude=80.2707&current=temperature_2m,weather_code,is_day";

type Sky = "clear" | "part" | "cloud" | "fog" | "rain" | "storm";
type Now = { temp: number; sky: Sky; day: boolean };

const LABEL: Record<Sky, string> = { clear: "Clear", part: "Partly cloudy", cloud: "Cloudy", fog: "Misty", rain: "Rain", storm: "Thunderstorm" };

const skyOf = (code: number): Sky =>
  code <= 1 ? "clear" : code === 2 ? "part" : code === 3 ? "cloud" : code < 50 ? "fog" : code < 95 ? "rain" : "storm";

const CLOUD = "M31 78a23 23 0 0 1-3.5-45.7a33 33 0 0 1 62.5-8.3a27.2 27.2 0 0 1 7 54z";

/** The Weather card's picture: Chennai's weather right now; a sample reading until (or unless) it arrives. */
export function Weather() {
  const [now, setNow] = useState<Now | null>(null);

  useEffect(() => {
    const gone = new AbortController();
    const load = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(URL, { signal: gone.signal });
        if (!res.ok) return;
        const { current: c } = await res.json();
        if (typeof c?.temperature_2m !== "number") return;
        setNow({ temp: Math.round(c.temperature_2m), sky: skyOf(c.weather_code), day: c.is_day === 1 });
      } catch { /* offline or blocked: keep what is showing */ }
    };
    load();
    const t = setInterval(load, 15 * 60_000);
    return () => { gone.abort(); clearInterval(t); };
  }, []);

  const { temp, sky, day } = now ?? { temp: 28, sky: "part" as Sky, day: true };
  const wet = sky === "rain" || sky === "storm";

  return (
    <div className={`card__vis vis-weather${day ? "" : " is-night"}`}>
      <svg className="wx" viewBox="24 10 152 160" aria-hidden="true">
        <defs>
          <radialGradient id="wx-sun" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff0b8" /><stop offset=".55" stopColor="#ffc15e" /><stop offset="1" stopColor="#ff8a2a" /></radialGradient>
          <radialGradient id="wx-glow"><stop offset="0" stopColor="#ffd98a" stopOpacity=".6" /><stop offset="1" stopColor="#ffb35c" stopOpacity="0" /></radialGradient>
          <linearGradient id="wx-moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fffaf0" /><stop offset="1" stopColor="#cfc3f2" /></linearGradient>
          <linearGradient id="wx-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor={wet ? "#b3a6d6" : "#dccff0"} /></linearGradient>
          <linearGradient id="wx-back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9b8ea" /><stop offset="1" stopColor="#9079c4" /></linearGradient>
        </defs>

        {day ? (
          <g transform={sky === "clear" ? "translate(100 85) scale(1.2)" : "translate(78 62)"}>
            <circle r="62" fill="url(#wx-glow)" />
            <g className="wx__rays" stroke="#ffc97a" strokeWidth="5" strokeLinecap="round">
              {Array.from({ length: 12 }, (_, i) => <path key={i} d={i % 2 ? "M0-44v-5" : "M0-44v-11"} transform={`rotate(${i * 30})`} />)}
            </g>
            <circle r="34" fill="url(#wx-sun)" />
          </g>
        ) : (
          <g transform={sky === "clear" ? "translate(100 85) scale(1.2)" : "translate(78 60)"}>
            <path d="M12-36A37 37 0 1 0 36 14A30 30 0 0 1 12-36z" fill="url(#wx-moon)" />
            <g className="wx__stars" fill="#fff"><circle cx="30" cy="-20" r="2.6" /><circle cx="50" cy="-38" r="1.8" /><circle cx="-46" cy="-34" r="2" /></g>
          </g>
        )}

        {sky !== "clear" && (
          <>
            {sky !== "part" && <g className="wx__back"><path d={CLOUD} transform="translate(88 28) scale(.82)" fill="url(#wx-back)" /></g>}
            <g className="wx__front"><path d={CLOUD} transform="translate(44 50) scale(1.08)" fill="url(#wx-front)" /></g>
          </>
        )}
        {wet && (
          <g className="wx__rain" stroke="#8fc3ff" strokeWidth="5" strokeLinecap="round">
            {[72, 96, 120, 144].filter(x => sky === "rain" || (x !== 96 && x !== 120)).map(x => <path key={x} d={`M${x} 143l-5 13`} />)}
          </g>
        )}
        {sky === "storm" && <path className="wx__bolt" d="M112 124l-18 24h13l-6 20 22-27h-14l8-17z" fill="#ffc15e" />}
        {sky === "fog" && <g className="wx__front" stroke="#e9e0f7" strokeWidth="5" strokeLinecap="round" opacity=".8"><path d="M62 146h88M78 159h56" /></g>}
      </svg>
      <div className="wx__read">
        <b>{temp}°</b>
        <span>{now ? "Chennai now" : "On your TV"}</span>
        <i>{LABEL[sky]}</i>
      </div>
    </div>
  );
}
