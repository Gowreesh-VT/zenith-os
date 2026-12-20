<p align="center"><img src="docs/animations/hero.webp" width="100%" alt="The words Zenith OS standing behind a temple dome at sunset, sinking out of sight as a large clock rises in their place"></p>

<h3 align="center">Your old Android TV, without the ads and the lag.</h3>

<p align="center">
  A big clock, your own picture, one row of apps.<br>
  No root, nothing uninstalled, and every step can be undone.
</p>

<p align="center">
  <a href="#set-up">Set up</a> &nbsp;·&nbsp;
  <a href="#the-clock-trick">The clock trick</a> &nbsp;·&nbsp;
  <a href="#on-the-tv">On the TV</a> &nbsp;·&nbsp;
  <a href="docs/results.md">All the numbers</a>
</p>

<br>

## Same TV, before and after

<p align="center"><img src="docs/animations/compare.webp" width="100%" alt="A gold line wipes between the stock Android TV home, full of sponsored rows, and Zenith OS on the same TV"></p>

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/animations/stats-narrow.svg">
    <img src="docs/animations/stats.svg" width="100%" alt="78% less idle CPU (19.1% to 4.2%), 62% less wait for Settings (3.4 s to 1.3 s), 35% less launcher memory (68 MB to 44 MB), 33% less wait for Home (161 ms to 108 ms)">
  </picture>
</p>

Measured on a 2016 Sony BRAVIA with Android TV 8.0, one run before and one after. Two things did not get better:
moving between tiles takes a little longer to settle, because the focus glides, and the TV boots no faster.
[See every number and how it was measured](docs/results.md).

<br>

## The clock trick

The tower stands in front of the time. There are three layers, and the clock goes in the middle.

<table>
  <tr>
    <td width="33%"><img src="docs/animations/layer-1.webp" alt="A temple at dusk"></td>
    <td width="33%"><img src="docs/animations/layer-2.webp" alt="The clock and date alone on a dark background"></td>
    <td width="33%"><img src="docs/animations/layer-3.webp" alt="The temple cut out on a dark background"></td>
  </tr>
  <tr>
    <td align="center"><b>1.</b> Your picture</td>
    <td align="center"><b>2.</b> The clock</td>
    <td align="center"><b>3.</b> The subject, cut out</td>
  </tr>
</table>

<p align="center"><img src="docs/animations/depth-clock.webp" width="100%" alt="The clock rises into place behind the temple tower, then the date appears above it"></p>

Any background remover can make the cut-out. [How to use your own picture](docs/setup.md#5-make-the-theme-yours).

<br>

## On the TV

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/home.jpg" alt="Home: the temple at dusk, the clock behind its tower and a row of app logos">
      <br><b>Home</b><br>
      One dock of app logos on dark glass. The app you are on shows its name and tints the whole picture.
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/lock-screen.jpg" alt="Lock screen: a large clock with the temple dome in front of it">
      <br><b>Lock screen</b><br>
      Takes over as the screensaver after five idle minutes, with its own picture and cut-out.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/picker.jpg" alt="The wallpaper picker with two pictures, Theme default and City tower">
      <br><b>Wallpaper picker</b><br>
      Press ••• at the end of the dock and choose with the remote. The lock screen changes to match.
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/city.jpg" alt="Home with the City tower picture: a lit tower at night in front of the clock">
      <br><b>City tower</b><br>
      The second picture that comes with it. Add your own and they show up in the picker too.
    </td>
  </tr>
</table>

Weather is optional. It is the only thing the launcher uses the internet for, and only once you set a location.
There are no accounts and no analytics. [More on privacy](docs/setup.md#privacy).

<br>

## Set up

You need an Android TV or Google TV on **Android 8.0 or newer** with Network debugging on, and a laptop with
Python 3, adb, JDK 17 and the Android SDK (platform 34).

This is the short version. Follow **[the full guide](docs/setup.md)** when you do it.

### <img src="docs/animations/step-01.svg" width="72" align="center" alt="1."> &nbsp;Get the tools ready

```bash
git clone https://github.com/Gowreesh-VT/zenith-os
```

### <img src="docs/animations/step-02.svg" width="72" align="center" alt="2."> &nbsp;Connect and back up

Read-only. Save the TV's app list and settings before you change anything.

### <img src="docs/animations/step-03.svg" width="72" align="center" alt="3."> &nbsp;Debloat

```bash
TV_HOST=192.168.1.50 tools/disable.sh devices/sony-bravia-2016/debloat.txt
```

Unwanted apps are switched off, never uninstalled. That list is for the 2016 Sony BRAVIA, so make your own for
another TV.

### <img src="docs/animations/step-04.svg" width="72" align="center" alt="4."> &nbsp;Build and install

```bash
TV_HOST=192.168.1.50 launcher/build-and-install.sh
```

The stock launcher is switched off only after Zenith OS is confirmed as Home.

### <img src="docs/animations/step-05.svg" width="72" align="center" alt="5."> &nbsp;Make it yours

Your picture, clock size and apps, all set in [the theme](docs/setup.md#5-make-the-theme-yours).

### <img src="docs/animations/step-06.svg" width="72" align="center" alt="6."> &nbsp;Turn on the lock screen

Set it as the TV's screensaver.

### <img src="docs/animations/step-07.svg" width="72" align="center" alt="7."> &nbsp;Close ADB

Switch Network debugging off, then check that it really is closed.

### <img src="docs/animations/step-08.svg" width="72" align="center" alt="8."> &nbsp;Changed your mind? Undo it

```bash
TV_HOST=192.168.1.50 tools/restore.sh devices/sony-bravia-2016/debloat.txt
```

This brings the apps back. The guide covers [the launcher and screensaver](docs/setup.md#undo-everything) too.

<br>

Using a coding agent? Point it at the guide and [AGENTS.md](AGENTS.md), which holds the safety rules it must follow.

<br>

<details>
<summary><b>What's in this repo</b></summary>
<br>

| Path | What it is |
|---|---|
| [`launcher/`](launcher) | The launcher (package `com.zenithos.home`), plain Java, `minSdk` 26 |
| [`themes/zenith/`](themes/zenith) | The theme: `config.json`, the pictures and their cut-outs |
| [`devices/`](devices) | Debloat lists tested with Zenith OS |
| [`tools/`](tools) | ADB client and scripts: `disable.sh`, `restore.sh`, `theme.sh`, `adb-closed.py` |
| [`landing/`](landing) | The landing page (Next.js, static export) |
| [`docs/`](docs) | Set-up guide, results and screenshots. `docs/animations/make.py` rebuilds the pictures on this page |

</details>

## Credits

Zenith OS is built on **[cleanyourtv](https://github.com/Gathin23/cleanyourtv)** by Gathin and its contributors (MIT).
The launcher, the ADB tools and their safety checks, and the Sony debloat list all come from it. Zenith OS adds the
centred depth clock, the lock screen, the logo dock, the weather and the theme.

Released under the [MIT licence](LICENSE).
