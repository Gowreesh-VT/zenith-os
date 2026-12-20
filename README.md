# Zenith OS

**A calm, lock-screen style home screen for Android TV, on a debloated, faster TV.**

A big centred clock with the picture's subject standing in front of it, one dock of app logos, the focused app's
colour washing over the background, live weather, and a matching lock screen as the TV's screensaver. No root,
nothing uninstalled, and every step can be undone.

<p align="center"><img src="docs/images/before-after.jpg" width="860" alt="Stock Android TV home with ads on the left, the same TV running Zenith OS on the right"></p>

<p align="center">
  <img src="docs/images/home.jpg" width="420" alt="Zenith Home: centred clock in front of a city skyline, app logos in a glass dock">
  <img src="docs/images/lock-screen.jpg" width="420" alt="Zenith lock screen: a large clock over a ringed planet">
</p>

## Results

Measured on a 2016 Sony BRAVIA running Android TV 8.0, stock vs Zenith, same test each time:

| | Stock | Zenith | |
|---|---|---|---|
| Idle CPU, whole TV | 19.1 % | **4.2 %** | −78 % |
| Settings cold start | 3.4 s | **1.3 s** | −62 % |
| Return to Home | 161 ms | **108 ms** | −33 % |
| Janky frames | 52 % | **32 %** | −20 pts |
| Home screen memory | 68 MB | **44 MB** | −35 % |

Moving between tiles takes a little longer to settle (the focus glides), and boot time did not improve. Full
numbers and method: [docs/results.md](docs/results.md).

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
| [`docs/`](docs) | Set-up guide, results, screenshots |

## Privacy

The launcher asks the internet for one thing only, the weather, and only when the theme's `weather_*` keys
are set: [details](docs/setup.md#privacy). No accounts, no analytics.

## Credits

Zenith OS is built on **[cleanyourtv](https://github.com/Gathin23/cleanyourtv)** by Gathin and its contributors
(MIT): the launcher, the ADB tools and their safety checks, and the Sony debloat list all come from it. Zenith
adds the centred depth clock, the lock screen, the logo dock, the weather and the theme. The look was inspired by
[Fuji Home](https://github.com/PRODHOSH/fuji-home). Weather by [Open-Meteo](https://open-meteo.com).

Released under the [MIT licence](LICENSE).
