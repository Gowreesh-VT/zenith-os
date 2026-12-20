# Zenith OS landing page

The landing page for [Zenith OS](https://github.com/Gowreesh-VT/zenith-os), built with Next.js (App Router) as a
**static export**: `npm run build` writes a plain HTML/CSS/JS site to `out/` that any static host can serve on your
own domain. No server, no database, no analytics.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

## Build for your domain

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.example npm run build
```

Upload the contents of `out/` to your host (Nginx/Apache, Cloudflare Pages, Netlify, GitHub Pages, S3…).
`NEXT_PUBLIC_SITE_URL` makes link previews (LinkedIn, X, WhatsApp) use an absolute image URL; without it they show no image.

## Where things live

| Path | What it is |
|---|---|
| `app/layout.tsx` | Fonts (Inter Tight, Instrument Serif, Bebas Neue via `next/font`), metadata, Open Graph |
| `app/page.tsx` | The page: the sections in order |
| `app/globals.css` | All styles |
| `lib/motion.ts` | The one shared animation loop: scroll progress of pinned sections, smoothed pointer, scroll velocity |
| `lib/clock.ts` | Live time shared by every clock on the page |
| `lib/site.ts` | Repo links and the wallpaper/cut-out pairs |
| `components/Intro.tsx` | Hero depth clock → push-in → real TV screenshot → shrinks into a TV with callouts; wallpaper switcher |
| `components/Compare.tsx` | Before/after drag slider |
| `components/Depth.tsx` | Exploded 3D view of the three layers |
| `components/Features.tsx` | Horizontal scrolling feature cards with live demos |
| `components/Weather.tsx` | The Weather card: live conditions from Open-Meteo, fetched by the visitor's browser |
| `components/LockZoom.tsx` | "ZENITH" text window that zooms into the lock screen |
| `components/Results.tsx` | Counters, bars and the idle-CPU chart |
| `components/Setup.tsx` | Stacking set-up cards |
| `components/CopyCommand.tsx` | A command with a copy button |
| `components/Ending.tsx` | Sunset call to action and footer |
| `public/assets/` | Wallpapers, cut-outs and TV captures (AVIF), and `share.jpg` for link previews |

People who turn on "reduce motion" skip the loader, pointer parallax and auto-playing demos.
