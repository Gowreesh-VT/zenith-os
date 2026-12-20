#!/usr/bin/env python3
"""Builds the README's pictures from the zenith theme and the screenshots in docs/images.

    python3 docs/animations/make.py            (needs Pillow; run from the repo root)

Writes into docs/animations/:
  hero.webp         the name standing behind the temple dome, turning into the clock and back
  compare.webp      the stock home screen wiped away by Zenith OS, and back
  depth-clock.webp  the clock slides up behind the temple: wallpaper, then clock, then the cut-out on top
  layer-*.webp      the three layers of that picture on their own
  stats.svg         the four headline numbers (stats-narrow.svg: the same, two by two, for phones)
  step-01..08.svg   the outlined step numbers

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


def hero():
    """One TV picture, cropped wide: the name sits where the clock goes, the dome in front of both."""
    w, h = 1280, 600
    full = (w, w * 1080 // 1920)
    wall = Image.open(THEME / "lock.jpg").convert("RGBA").resize(full, Image.LANCZOS).crop((0, 50, w, 50 + h))
    fg = Image.open(THEME / "lock_fg.png").convert("RGBA")
    frame = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0))
    frame.paste(fg, (0, 0))
    fg = frame.resize(full, Image.LANCZOS).crop((0, 50, w, 50 + h))
    cream = (255, 244, 224, 255)

    def layer(text, size, y):
        out, shade = (Image.new("RGBA", (w, h), (0, 0, 0, 0)) for _ in range(2))
        f = font(size, "Heavy")
        x = (w - ImageDraw.Draw(out).textlength(text, font=f)) / 2
        ImageDraw.Draw(out).text((x, y), text, font=f, fill=cream)
        ImageDraw.Draw(shade).text((x, y + 4), text, font=f, fill=(0, 0, 0, 80))
        return Image.alpha_composite(shade.filter(ImageFilter.GaussianBlur(10)), out)

    name, clock = layer("Zenith OS", 250, 72), layer("6:42", 320, 24)

    def shot(text, shown, drop):
        moved = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        moved.paste(text, (0, int(drop)))
        return Image.alpha_composite(Image.alpha_composite(wall, faded(moved, shown)), fg)

    frames, ms = [], []
    for first, second in ((name, clock), (clock, name)):
        frames.append(shot(first, 1, 0))
        ms.append(3200)
        for i in range(1, 11):                     # the old one sinks behind the dome...
            t = ease(i / 10)
            frames.append(shot(first, 1 - t, 130 * t))
            ms.append(45)
        for i in range(1, 15):                     # ...and the next one rises from there
            t = 1 - (1 - i / 14) ** 3
            frames.append(shot(second, min(1, t * 1.3), 130 * (1 - t)))
            ms.append(45)
    save_webp(frames, OUT / "hero.webp", ms)


def compare():
    """Stock and Zenith OS on the same TV, a gold line wiping one over the other."""
    w, h = 1200, 675
    stock, zen = (Image.open(ROOT / "docs" / "images" / n).convert("RGB").resize((w, h), Image.LANCZOS)
                  for n in ("before-stock-home.jpg", "home.jpg"))

    def label(im, text, right):
        im = im.convert("RGBA")
        over = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d, f = ImageDraw.Draw(over), font(24, "Bold")
        tw = d.textlength(text, font=f)
        x = w - tw - 60 if right else 24
        y = h - 66
        d.rounded_rectangle((x, y, x + tw + 36, y + 44), 22, fill=(255, 179, 92, 255) if right else (30, 26, 48, 235))
        d.text((x + 18, y + 7), text, font=f, fill=(18, 12, 36, 255) if right else (246, 239, 228, 255))
        return Image.alpha_composite(im, over).convert("RGB")

    stock, zen = label(stock, "Stock", False), label(zen, "Zenith OS", True)

    def at(x):
        im = stock.copy()
        if x < w:
            im.paste(zen.crop((x, 0, w, h)), (x, 0))
        if 0 < x < w:
            ImageDraw.Draw(im).rectangle((x - 2, 0, x + 1, h), fill=(255, 179, 92))
        return im

    frames, ms = [at(w // 2)], [1800]              # starts half and half, so a still copy makes sense too
    for a, b in ((w // 2, w), (w, 0), (0, w // 2)):
        n = 20 if abs(a - b) == w else 12
        for i in range(1, n + 1):
            frames.append(at(round(a + (b - a) * ease(i / n))))
            ms.append(40)
        ms[-1] = 1800
    ms[-1] = 40
    save_webp(frames, OUT / "compare.webp", ms)


def layers():
    """The wallpaper, the clock and the cut-out, each on its own."""
    night = Image.new("RGBA", (W, H), (18, 12, 36, 255))
    clock = text_layer([("Sunday, 20 December", font(int(46 * S), "Semibold"), W / 2 + 90 * S, 100 * S,
                         (255, 255, 255, 255)),
                        ("4:03", font(int(250 * S)), W / 2 + 90 * S, 190 * S, (255, 255, 255, 255))])
    for n, im in enumerate((load("wallpaper.jpg"), Image.alpha_composite(night, clock),
                            Image.alpha_composite(night, cutout("wallpaper_fg.png"))), 1):
        im.convert("RGB").resize((640, 360), Image.LANCZOS).save(OUT / f"layer-{n}.webp", quality=80, method=6)
    print("wrote docs/animations/layer-1..3.webp")


SANS = '-apple-system, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
NIGHT, GOLD, CREAM = "#170f2d", "#ffb35c", "#f6efe4"


def stats():
    """Four outlined numbers; under each, how much of the stock figure is left. Values: docs/results.md."""
    rows = [("78%", "less idle CPU", "19.1% to 4.2%", 4.2 / 19.1),
            ("62%", "less wait for Settings", "3.4 s to 1.3 s", 1303 / 3449),
            ("35%", "less launcher memory", "68 MB to 44 MB", 44 / 68),
            ("33%", "less wait for Home", "161 ms to 108 ms", 108 / 161)]
    for name, cols in (("stats.svg", 4), ("stats-narrow.svg", 2)):
        cw, ch = 300, 250
        w, h = cw * cols, ch * (4 // cols)
        cells = ""
        for i, (num, what, detail, left) in enumerate(rows):
            x, y = i % cols * cw + 32, i // cols * ch
            cells += f'''
  <text x="{x - 4}" y="{y + 122}" class="num">{num}</text>
  <text x="{x}" y="{y + 160}" class="what">{what}</text>
  <text x="{x}" y="{y + 187}" class="detail">{detail}</text>
  <rect x="{x}" y="{y + 207}" width="236" height="6" rx="3" fill="{CREAM}" opacity=".16"/>
  <rect x="{x}" y="{y + 207}" width="{236 * left:.0f}" height="6" rx="3" fill="{GOLD}">
    <animate attributeName="width" values="236;236;{236 * left:.0f}" keyTimes="0;.25;1" calcMode="spline"
      keySplines="0 0 1 1;.2 .8 .2 1" dur="2.2s"/>
  </rect>'''
        (OUT / name).write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img"
     aria-label="{"; ".join(f"{n} {t}, {d}" for n, t, d, _ in rows)}">
  <style>
    text {{ font-family: {SANS}; }}
    .num {{ font-size: 112px; font-weight: 800; letter-spacing: -6px; fill: {NIGHT}; stroke: {GOLD}; stroke-width: 5px;
           paint-order: stroke fill; stroke-linejoin: round; }}
    .what {{ font-size: 23px; font-weight: 700; fill: {CREAM}; }}
    .detail {{ font-size: 19px; fill: {CREAM}; opacity: .7; }}
  </style>
  <rect width="{w}" height="{h}" rx="24" fill="{NIGHT}"/>{cells}
</svg>
''')
    print("wrote docs/animations/stats.svg, stats-narrow.svg")


def steps():
    for n in range(1, 9):
        last = n == 8                              # "Undo everything" is the gold one, as on the website
        (OUT / f"step-{n:02d}.svg").write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 130" width="160" height="130" role="img" aria-label="Step {n}">
  <rect width="160" height="130" rx="22" fill="{GOLD if last else NIGHT}"/>
  <text x="77" y="103" text-anchor="middle" style="font: 800 108px {SANS.replace(chr(34), "&apos;")}; letter-spacing: -6px; fill: {GOLD if last else NIGHT}; stroke: {NIGHT if last else GOLD}; stroke-width: 5px; paint-order: stroke fill; stroke-linejoin: round">{n:02d}</text>
</svg>
''')
    print("wrote docs/animations/step-01..08.svg")


if __name__ == "__main__":
    hero()
    compare()
    depth_clock()
    layers()
    stats()
    steps()
