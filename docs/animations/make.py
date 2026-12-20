#!/usr/bin/env python3
"""Builds the README's animations from the zenith theme's own pictures.

    python3 docs/animations/make.py            (needs Pillow; run from the repo root)

Writes into docs/animations/:
  depth-clock.webp  the clock slides up behind the temple: wallpaper, then clock, then the cut-out on top
  day-to-night.webp Home at dusk fading into the lock screen, the way the screensaver takes over
  banner.svg        title banner: dusk turning to night over a temple outline, stars, the clock ticking
  results.svg       stock vs Zenith OS bars growing into place

Run it again after changing the theme's pictures. The clock font is the Mac's system font (SF), so the frames are
made on a Mac; any bold sans-serif works if you change FONT.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
THEME = ROOT / "themes" / "zenith"
OUT = Path(__file__).resolve().parent
FONT = "/System/Library/Fonts/SFNS.ttf"
W, H = 960, 540                      # half of the TV's 1920x1080: sharp enough, small enough for a README
S = W / 1920


def font(size, weight="Bold"):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_name(weight)
    return f


def ease(t):
    """Smooth start and stop (0..1 -> 0..1)."""
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def load(name, size=None):
    im = Image.open(THEME / name).convert("RGBA")
    return im.resize(size or (W, H), Image.LANCZOS)


def cutout(name, full_height=1080):
    """The theme's _fg.png keeps only the top rows; place it on a full transparent frame."""
    fg = Image.open(THEME / name).convert("RGBA")
    frame = Image.new("RGBA", (fg.width, full_height), (0, 0, 0, 0))
    frame.paste(fg, (0, 0))
    return frame.resize((W, H), Image.LANCZOS)


def text_layer(lines, shadow=True):
    """lines: (text, font, centre_x, top_y, rgba). Returns a transparent layer with soft shadows."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    shade = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d, ds = ImageDraw.Draw(layer), ImageDraw.Draw(shade)
    for text, f, cx, y, rgba in lines:
        w = d.textlength(text, font=f)
        d.text((cx - w / 2, y), text, font=f, fill=rgba)
        if shadow:
            ds.text((cx - w / 2, y + 3), text, font=f, fill=(0, 0, 0, int(rgba[3] * 0.35)))
    if shadow:
        shade = shade.filter(ImageFilter.GaussianBlur(6))
        return Image.alpha_composite(shade, layer)
    return layer


def faded(layer, alpha):
    if alpha >= 1:
        return layer
    a = layer.getchannel("A").point(lambda v: int(v * alpha))
    out = layer.copy()
    out.putalpha(a)
    return out


def save_webp(frames, path, ms):
    frames = [f.convert("RGB") for f in frames]
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=ms, loop=0, quality=72, method=6)
    print(f"wrote {path.relative_to(ROOT)}  {len(frames)} frames, {path.stat().st_size // 1024} KB")


def depth_clock():
    """Wallpaper; the clock rises from below into place behind the vimana; the date follows; hold; fade out."""
    wall, fg = load("wallpaper.jpg"), cutout("wallpaper_fg.png")
    clock_x = W / 2 + 90 * S                       # the theme's clock_offset (45 dp = 90 px on the TV)
    digits, date = font(int(250 * S)), font(int(46 * S), "Semibold")
    frames, n = [], 56
    for i in range(n):
        t = i / (n - 1)
        rise = ease((t - 0.10) / 0.35)            # 10% .. 45%: the clock rises
        date_in = ease((t - 0.42) / 0.18)         # then the date
        out = ease((t - 0.90) / 0.10)             # last 10%: everything fades back to the picture
        y = (190 + (1 - rise) * 120) * S
        clock = text_layer([("4:03", digits, clock_x, y, (255, 255, 255, 255))])
        top = text_layer([("Sunday, 20 December", date, clock_x, 100 * S, (255, 255, 255, 255))])
        frame = wall.copy()
        frame = Image.alpha_composite(frame, faded(clock, rise * (1 - out)))
        frame = Image.alpha_composite(frame, fg)   # the temple passes in front of the clock
        frame = Image.alpha_composite(frame, faded(top, date_in * (1 - out)))
        frames.append(frame)
    save_webp(frames, OUT / "depth-clock.webp", 70)


def day_to_night():
    """Home (dusk, clock top) holds, fades through dark into the lock screen (sunset dome, big clock), and back."""
    def home():
        im = load("wallpaper.jpg")
        clock = text_layer([("Sunday, 20 December", font(int(46 * S), "Semibold"), W / 2 + 90 * S, 100 * S,
                             (255, 255, 255, 255)),
                            ("4:03", font(int(250 * S)), W / 2 + 90 * S, 190 * S, (255, 255, 255, 255))])
        return Image.alpha_composite(Image.alpha_composite(im, clock), cutout("wallpaper_fg.png"))

    def lock():
        im = load("lock.jpg")
        cream = (255, 244, 224, 255)
        clock = text_layer([("Sunday, 20 December", font(int(46 * S), "Semibold"), W / 2, 150 * S, cream),
                            ("4:03", font(int(440 * S)), W / 2, 230 * S, cream)])
        return Image.alpha_composite(Image.alpha_composite(im, clock), cutout("lock_fg.png"))

    a, b = home(), lock()
    night = Image.new("RGBA", (W, H), (8, 7, 22, 255))
    frames = []
    # Through dark rather than a straight cross-fade, so the two clocks never show at once.
    for first, second in ((a, b), (b, a)):
        frames += [first] * 16
        frames += [Image.blend(first, night, ease(i / 9)) for i in range(10)]
        frames += [Image.blend(night, second, ease(i / 9)) for i in range(10)]
    save_webp(frames, OUT / "day-to-night.webp", 80)


def temple_outline(cx, base_y, base_w, height, tiers=11):
    """A stepped vimana outline (tiers narrowing upward, a dome, a finial) as an SVG path."""
    pts_left = []
    tier_h = height * 0.78 / tiers
    for k in range(tiers):
        w = base_w * (1 - 0.72 * k / tiers)
        y0 = base_y - k * tier_h
        y1 = y0 - tier_h
        pts_left += [(cx - w / 2, y0), (cx - w / 2, y1 + tier_h * 0.25), (cx - w / 2 + tier_h * 0.35, y1)]
    top = base_y - tiers * tier_h
    dome_w = base_w * 0.30
    d = f"M{cx - base_w / 2 - 40:.1f},{base_y:.1f} L{cx - base_w / 2:.1f},{base_y:.1f} "
    d += " ".join(f"L{x:.1f},{y:.1f}" for x, y in pts_left)
    d += f" L{cx - dome_w / 2:.1f},{top:.1f}"
    d += f" Q{cx - dome_w / 2:.1f},{top - height * 0.16:.1f} {cx:.1f},{top - height * 0.17:.1f}"
    d += f" L{cx - 3:.1f},{top - height * 0.17:.1f} L{cx - 3:.1f},{top - height * 0.22:.1f}"
    d += f" L{cx:.1f},{top - height * 0.25:.1f} L{cx + 3:.1f},{top - height * 0.22:.1f}"
    d += f" L{cx + 3:.1f},{top - height * 0.17:.1f}"
    d += f" Q{cx + dome_w / 2:.1f},{top - height * 0.16:.1f} {cx + dome_w / 2:.1f},{top:.1f}"
    d += " " + " ".join(f"L{2 * cx - x:.1f},{y:.1f}" for x, y in reversed(pts_left))
    d += f" L{cx + base_w / 2:.1f},{base_y:.1f} L{cx + base_w / 2 + 40:.1f},{base_y:.1f} Z"
    return d


def banner():
    w, h = 1200, 400
    import random
    random.seed(7)
    stars = "".join(
        f'<circle cx="{random.uniform(20, w - 20):.0f}" cy="{random.uniform(15, 220):.0f}" '
        f'r="{random.choice([1, 1, 1.4, 1.8])}" class="s s{k % 4}"/>' for k in range(60))
    temple = temple_outline(790, 372, 280, 250)
    # Ground, the temple's raised base, and a low side shrine with a flat roof (as at Thanjavur).
    grounds = ('<rect x="0" y="372" width="1200" height="28" fill="#0B0A16"/>'
               '<rect x="600" y="352" width="380" height="22" fill="#0B0A16"/>'
               '<path d="M930,372 L930,318 L1010,318 L1010,300 L1070,300 L1070,318 L1160,318 L1160,372 Z" fill="#0B0A16"/>'
               '<path d="M930,322 L1160,322" stroke="#FFB15A" stroke-opacity=".25" stroke-width="2"/>')
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img"
     aria-label="Zenith OS: a temple outline against a sky turning from dusk to night, with a clock behind it">
  <style>
    .sky1 {{ animation: sky1 16s ease-in-out infinite alternate; }}
    .sky2 {{ animation: sky2 16s ease-in-out infinite alternate; }}
    .sky3 {{ animation: sky3 16s ease-in-out infinite alternate; }}
    @keyframes sky1 {{ from {{ stop-color: #2B1D6B; }} to {{ stop-color: #070A1E; }} }}
    @keyframes sky2 {{ from {{ stop-color: #8E3B7A; }} to {{ stop-color: #1A1748; }} }}
    @keyframes sky3 {{ from {{ stop-color: #FF8A2A; }} to {{ stop-color: #4A2A5E; }} }}
    .s {{ fill: #fff; opacity: 0; animation: tw 16s ease-in-out infinite alternate; }}
    .s1 {{ animation-delay: -2s; }} .s2 {{ animation-delay: -5s; }} .s3 {{ animation-delay: -8s; }}
    @keyframes tw {{ 0%, 35% {{ opacity: 0; }} 70% {{ opacity: .55; }} 85% {{ opacity: .9; }} 100% {{ opacity: .7; }} }}
    .clock {{ font: 700 150px -apple-system, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              fill: #fff; letter-spacing: -2px; }}
    .m1 {{ animation: m1 8s steps(1) infinite; }} .m2 {{ animation: m2 8s steps(1) infinite; }}
    @keyframes m1 {{ 0%, 49.9% {{ opacity: 1; }} 50%, 100% {{ opacity: 0; }} }}
    @keyframes m2 {{ 0%, 49.9% {{ opacity: 0; }} 50%, 100% {{ opacity: 1; }} }}
    .rise {{ animation: rise 1.6s cubic-bezier(.2,.8,.2,1) both; }}
    @keyframes rise {{ from {{ transform: translateY(60px); opacity: 0; }} to {{ transform: none; opacity: 1; }} }}
    .title {{ font: 800 64px -apple-system, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              fill: #fff; letter-spacing: -1px; }}
    .tag {{ font: 500 22px -apple-system, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            fill: #fff; opacity: .8; }}
    .glow {{ animation: glow 16s ease-in-out infinite alternate; }}
    @keyframes glow {{ from {{ opacity: .9; }} to {{ opacity: .25; }} }}
  </style>
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" class="sky1" stop-color="#2B1D6B"/>
      <stop offset=".55" class="sky2" stop-color="#8E3B7A"/>
      <stop offset="1" class="sky3" stop-color="#FF8A2A"/>
    </linearGradient>
    <radialGradient id="sun" cx=".72" cy="1" r=".55">
      <stop offset="0" stop-color="#FFB15A" stop-opacity=".85"/>
      <stop offset="1" stop-color="#FFB15A" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="card"><rect width="{w}" height="{h}" rx="28"/></clipPath>
  </defs>
  <g clip-path="url(#card)">
    <rect width="{w}" height="{h}" fill="url(#sky)"/>
    <rect width="{w}" height="{h}" fill="url(#sun)" class="glow"/>
    {stars}
    <g class="rise">
      <text x="968" y="228" text-anchor="middle" class="clock m1">4:03</text>
      <text x="968" y="228" text-anchor="middle" class="clock m2">4:04</text>
    </g>
    <path d="{temple}" fill="#0B0A16"/>
    {grounds}
    <text x="64" y="178" class="title">Zenith OS</text>
    <text x="66" y="222" class="tag">A calm home screen for Android TV.</text>
    <text x="66" y="254" class="tag">Faster, ad-free, and all yours.</text>
  </g>
</svg>
'''
    (OUT / "banner.svg").write_text(svg)
    print("wrote docs/animations/banner.svg")


def results():
    rows = [("Idle CPU", "19.1 %", "4.2 %", 19.1, 4.2),
            ("Settings cold start", "3.4 s", "1.3 s", 3.45, 1.30),
            ("Home screen memory", "68 MB", "44 MB", 68, 44),
            ("Janky frames", "52 %", "32 %", 52.2, 31.8),
            ("Return to Home", "161 ms", "108 ms", 161, 108)]
    w, row_h, top, bar_x, bar_w = 900, 74, 96, 300, 470
    h = top + row_h * len(rows) + 40
    parts = []
    for i, (name, a_txt, b_txt, a, b) in enumerate(rows):
        y = top + i * row_h
        ra, rb = 1.0, b / a
        d1, d2 = 0.2 + i * 0.25, 0.45 + i * 0.25
        parts.append(f'''
    <text x="40" y="{y + 30}" class="name">{name}</text>
    <rect x="{bar_x}" y="{y + 8}" width="{bar_w * ra:.0f}" height="18" rx="9" class="bar stock" style="animation-delay:{d1:.2f}s"/>
    <text x="{bar_x + bar_w * ra + 12:.0f}" y="{y + 23}" class="val vs" style="animation-delay:{d1 + .6:.2f}s">{a_txt}</text>
    <rect x="{bar_x}" y="{y + 32}" width="{bar_w * rb:.0f}" height="18" rx="9" class="bar zen" style="animation-delay:{d2:.2f}s"/>
    <text x="{bar_x + bar_w * rb + 12:.0f}" y="{y + 47}" class="val vz" style="animation-delay:{d2 + .6:.2f}s">{b_txt}</text>''')
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img"
     aria-label="Stock Android TV against Zenith OS on a 2016 Sony BRAVIA: idle CPU 19.1% to 4.2%, Settings cold start 3.4 s to 1.3 s, Home screen memory 68 MB to 44 MB, janky frames 52% to 32%, return to Home 161 ms to 108 ms">
  <style>
    text {{ font-family: -apple-system, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }}
    .head {{ font-size: 24px; font-weight: 700; fill: #fff; }}
    .key {{ font-size: 15px; fill: #fff; opacity: .75; }}
    .name {{ font-size: 18px; fill: #fff; opacity: .9; }}
    .val {{ font-size: 15px; font-weight: 600; opacity: 0; animation: show .5s ease-out forwards; }}
    .vs {{ fill: #A9B1C4; }} .vz {{ fill: #FFB15A; }}
    .bar {{ transform-box: fill-box; transform-origin: left; transform: scaleX(0);
            animation: grow 1.1s cubic-bezier(.2,.8,.2,1) forwards; }}
    .stock {{ fill: #4A5266; }} .zen {{ fill: url(#warm); }}
    @keyframes grow {{ to {{ transform: scaleX(1); }} }}
    @keyframes show {{ to {{ opacity: 1; }} }}
  </style>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1B1640"/><stop offset="1" stop-color="#2A1530"/>
    </linearGradient>
    <linearGradient id="warm" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#FF7A3D"/><stop offset="1" stop-color="#FFC266"/>
    </linearGradient>
  </defs>
  <rect width="{w}" height="{h}" rx="24" fill="url(#bg)"/>
  <text x="40" y="52" class="head">Stock vs Zenith OS</text>
  <rect x="{w - 330}" y="36" width="14" height="14" rx="7" class="stock"/>
  <text x="{w - 308}" y="48" class="key">Stock</text>
  <rect x="{w - 230}" y="36" width="14" height="14" rx="7" fill="url(#warm)"/>
  <text x="{w - 208}" y="48" class="key">Zenith OS (shorter is better)</text>{"".join(parts)}
</svg>
'''
    (OUT / "results.svg").write_text(svg)
    print("wrote docs/animations/results.svg")


if __name__ == "__main__":
    banner()
    results()
    depth_clock()
    day_to_night()
