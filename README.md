<p align="center"><img src="docs/animations/banner.svg" width="900" alt="Zenith OS: a temple outline against a sky turning from dusk to night, with a clock behind it"></p>

<p align="center"><b>A calm, lock-screen style home screen for Android TV, on a debloated, faster TV.</b></p>

A big centred clock with the picture's subject standing in front of it, one dock of app logos, the focused app's
colour washing over the background, live weather, and a matching lock screen as the TV's screensaver. No root,
nothing uninstalled, and every step can be undone.

<p align="center">
  <img src="docs/images/home.jpg" width="430" alt="Zenith OS Home: the Thanjavur temple at dusk with the clock behind its tower, app logos in a glass dock">
  <img src="docs/images/lock-screen.jpg" width="430" alt="Zenith OS lock screen: a large clock with the temple's dome rising in front of it">
</p>

## How the depth clock works

Each wallpaper comes in two layers: the picture, and its subject cut out on its own. Zenith OS draws the clock
between them, so the tower stands in front of the time.

<p align="center"><img src="docs/animations/depth-clock.webp" width="760" alt="The clock rises into place behind the temple tower, then the date appears above it"></p>

After a few idle minutes the lock screen takes over, with its own picture and its own cut-out:

<p align="center"><img src="docs/animations/day-to-night.webp" width="760" alt="Home at dusk fades through dark into the lock screen, where the temple dome rises in front of a large clock, and back"></p>

## Results

<p align="center"><img src="docs/animations/results.svg" width="760" alt="Stock against Zenith OS: idle CPU 19.1% to 4.2%, Settings cold start 3.4 s to 1.3 s, Home screen memory 68 MB to 44 MB, janky frames 52% to 32%, return to Home 161 ms to 108 ms"></p>

Measured on a 2016 Sony BRAVIA running Android TV 8.0, the same test each time. Moving between tiles takes a little
longer to settle (the focus glides), and boot time did not improve. Full numbers and method:
[docs/results.md](docs/results.md).

<p align="center"><img src="docs/images/before-after.jpg" width="760" alt="Stock Android TV home with ads on the left, the same TV running Zenith OS on the right"></p>

## Features

- **Depth clock:** the wallpaper's subject (`wallpaper_fg.png`) is drawn in front of the time, like a phone lock screen.
- **Logo dock:** each app's own icon with its background removed, on dark glass. Works for any app you install later.
- **Focus colour:** the app's name shows above the dock and its colour tints the background.
- **Lock screen:** its own picture and depth layer, used as Android's screensaver after five idle minutes.
- **Wallpaper picker:** a ••• tile at the end of the dock opens every wallpaper as a picture to pick on the TV; each one can bring its own cut-out and lock screen.
- **Weather:** current conditions from Open-Meteo, only if you set a location.
- **Debloat:** disable-only lists with a one-line restore.

## Get started

**[docs/setup.md](docs/setup.md)** takes you through it: connect, back up, debloat, build and install,
make the theme yours, set the screensaver, close ADB, and undo.

You need an Android TV or Google TV on Android 8.0 or newer with Network debugging on, and a laptop with
Python 3, adb, JDK 17 and the Android SDK (platform 34).

## What's in here

| Path | What it is |
|---|---|
| [`launcher/`](launcher) | The launcher (package `com.zenithos.home`), plain Java, `minSdk` 26 |
| [`themes/zenith/`](themes/zenith) | The theme: `config.json`, Home and lock pictures and their depth cut-outs |
| [`devices/`](devices) | Debloat lists tested with Zenith |
| [`tools/`](tools) | ADB client and scripts: `disable.sh`, `restore.sh`, `theme.sh`, `adb-closed.py` |
| [`docs/`](docs) | Set-up guide, results, screenshots, and the README's animations (`docs/animations/make.py` rebuilds them from the theme) |

## Privacy

The launcher asks the internet for one thing only, the weather, and only when the theme's `weather_*` keys
are set: [details](docs/setup.md#privacy). No accounts, no analytics.

## Credits

Zenith OS is built on **[cleanyourtv](https://github.com/Gathin23/cleanyourtv)** by Gathin and its contributors
(MIT): the launcher, the ADB tools and their safety checks, and the Sony debloat list all come from it. Zenith
adds the centred depth clock, the lock screen, the logo dock, the weather and the theme. The look was inspired by
[Fuji Home](https://github.com/PRODHOSH/fuji-home). Weather by [Open-Meteo](https://open-meteo.com).

Released under the [MIT licence](LICENSE).
