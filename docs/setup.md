# Set-up guide

Zenith OS turns an Android TV into a calm, lock-screen style TV: a big centred clock with the picture's subject
standing in front of it, one dock of app logos, the focused app's colour washing over the background, and a
matching lock screen. It also strips the bloatware and replaces the ad-filled home screen, and every step can be
undone.

<p align="center"><img src="images/before-after.jpg" width="820" alt="Stock Android TV home with ads on the left, Zenith OS on the right"></p>

On the 2016 Sony BRAVIA it was built on, idle CPU went from 19% to 4% and Settings opened in 1.3 s instead of
3.4 s. The full before/after, including what got slower, is in [results.md](results.md).

---

## What you need

- An **Android TV or Google TV on Android 8.0 or newer** (the launcher's minimum is API 26). Samsung (Tizen),
  LG (webOS), Roku, VIDAA and Fire TV sets have no ADB to connect to, so Zenith OS cannot run on them.
- **Network debugging** switched on in the TV's Developer options, and the TV and laptop on the same Wi-Fi.
- A laptop with **Python 3**, **adb**, and to build the launcher **JDK 17** and the **Android SDK (platform 34,
  build-tools 34.0.0)**.

You can also hand the whole job to a coding agent (Claude Code, Codex, Gemini CLI…): point it at this guide and
[`AGENTS.md`](../AGENTS.md), which holds the safety rules it must follow.

## 1. Get the tools ready

```bash
git clone https://github.com/Gowreesh-VT/zenith-os
cd zenith-os
python3 -m venv tools/venv
tools/venv/bin/pip install -r tools/requirements.txt
```

## 2. Connect and back up (read-only)

Find the TV's IP in Settings → Network, then connect and accept the prompt on the TV:

```bash
adb connect 192.168.1.50:5555
```

Save the TV's original state before changing anything. `backup/` is git-ignored, so it never gets published:

```bash
mkdir -p backup
adb shell pm list packages -f > backup/packages.txt
adb shell pm list packages -d > backup/disabled-before.txt
adb shell getprop > backup/getprop.txt
for ns in global secure system; do adb shell settings list $ns > backup/settings-$ns.txt; done
```

## 3. Debloat (optional, but this is where the speed comes from)

If yours is the 2016 Sony BRAVIA on firmware 6.827, use
[`devices/sony-bravia-2016/debloat.txt`](../devices/sony-bravia-2016/debloat.txt). For another TV, make a list in
the same format (one package per line, `#` comments for the reason), and keep only packages you have checked with
`adb shell dumpsys package <name>`. Read the list first, and keep anything your family uses.

```bash
TV_HOST=192.168.1.50 tools/disable.sh devices/sony-bravia-2016/debloat.txt   # disable, never uninstall
TV_HOST=192.168.1.50 tools/restore.sh devices/sony-bravia-2016/debloat.txt   # undo
```

`tools/disable.sh` refuses lists that touch Android's core packages, and keeps a record in `~/.zenithos/` so the
restore works even if the list changes later.

Batch 4 in the Sony list (recommendations, Google's Backdrop screensaver, Sony's launcher customiser) belongs
after step 6. Leave it for later. Disabling the recommendations service also leaves the Play Store's front page
saying "Something went wrong". Search, app pages and updates still work.

## 4. Build and install the launcher

```bash
cd launcher && ./gradlew assembleRelease && cd ..
TV_HOST=192.168.1.50 launcher/build-and-install.sh
```

The install script makes Zenith OS the Home app, and only disables the stock launcher once Zenith OS is confirmed
as Home. If anything goes wrong it stops and leaves the stock launcher alone.

## 5. Make the theme yours

Copy the theme out of the repo and put your own pictures in it:

```bash
cp -r themes/zenith ~/my-zenith
```

| File | What it is |
|---|---|
| `wallpaper.jpg` | Home picture, 1920×1080 JPEG. One tall subject in the centre whose top reaches about y 250–300 |
| `wallpaper_fg.png` | Optional. Just that subject on a transparent background, same size and framing: it is drawn in front of the clock |
| `lock.jpg` | Lock-screen picture, 1920×1080 |
| `lock_fg.png` | Optional. The part of the lock picture that should pass in front of the lock clock (its digits sit at about y 300–620) |

Any background-removal tool can make the `_fg.png` files. Export at the full 1920×1080 so the cut-out lines up.
Without them you get the same layout with the clock on top.

For the weather, fill in the three `weather_*` keys in `config.json` ([theme keys](#theme-keys)), then push:

```bash
TV_HOST=192.168.1.50 tools/theme.sh ~/my-zenith
TV_HOST=192.168.1.50 tools/theme.sh --reset        # back to the plain launcher
```

## 6. Use the Zenith OS lock screen as the TV's screensaver

Android's own screensaver (Google's Backdrop on most TVs) starts after a few idle minutes and would cover
the lock screen:

```bash
adb shell settings get secure screensaver_components          # note this down: it is your undo
adb shell settings put secure screensaver_components com.zenithos.home/com.zenithos.home.ClockDream
```

Now batch 4 of the Sony list (or the same packages on your TV) is safe to disable.

## 7. Optional: start your main apps faster

```bash
adb shell cmd package compile -m speed -f com.google.android.youtube.tv   # undo: cmd package compile --reset <app>
```

## 8. Close ADB when you are done

On the TV: Developer options → switch off **Network debugging** and **USB debugging**, then **Revoke USB debugging
authorisations**. Restart, then check that only "closed" comes back:

```bash
tools/venv/bin/python -I tools/adb-closed.py 192.168.1.50
```

---

## Theme keys

Every key in `config.json` is optional; a missing key keeps the launcher's default.

**Zenith OS keys** (off unless a theme sets them):

| Key | Values | What it does |
|---|---|---|
| `clock_center` | `true` / `false` | Big bold clock centred at the top, the date above it, instead of the header clock |
| `clock_size` | sp, e.g. `130` | Size of the Home clock |
| `home_grid_height` | dp, e.g. `120` | Room kept at the bottom for the dock; the picture fills the rest. Down scrolls to the other apps |
| `square_tiles` | `true` / `false` | Square tiles showing each app's logo with its background removed, on dark glass |
| `dock_menu` | `true` / `false` | The dock's last slot becomes a ••• tile (the app that was there moves to the row below). It opens a panel with every wallpaper to pick from, the lock screen and launcher settings |
| `weather_city` | text | Name shown next to the temperature |
| `weather_latitude`, `weather_longitude` | e.g. `"51.51"`, `"-0.13"` (London) | Where to get the weather for. Leave empty for no weather |
| `lock_clock_size` | sp, e.g. `220` | Size of the lock-screen clock |
| `clock_offset` | dp, e.g. `45` | Shifts the clock right: the centred clock and its date with `clock_center`, else the header clock. Use it when the picture's subject stands left of centre, so it overlaps the first digit without hiding it |

**Layout and look** (used by the `zenith` theme):

| Key | What it does |
|---|---|
| `dock_apps`, `fill_dock` | Package names for the dock, in order; `fill_dock` tops it up with other apps |
| `columns`, `rows_below_dock` | Tiles per row, and how many rows show under the dock before you press Down |
| `dock_title` | Shows the focused app's name above the dock |
| `dock_glass`, `dock_opacity`, `dock_even_padding` | The dock's glass band, its opacity (0–100) and spacing |
| `uniform_tiles` | Same size for every tile |
| `ambient_glow`, `app_glow` | Tint the background with the focused app's colour |
| `background_color`, `header_white` | Background behind the wallpaper; the date in full white instead of dimmed |
| `wallpaper`, `wallpaper_rotation_minutes`, `wallpaper_true_color`, `wallpaper_dim` | Use `wallpaper.jpg`, rotation (0: off), 32-bit colour (uses more memory), darkening (0–100) |
| `show_greeting`, `icon_only_buttons`, `icon_only_inputs`, `wifi_label_width` | Header: the greeting, round icon buttons for Wi-Fi/Settings and Inputs, how much of the Wi-Fi name shows (0: icon only) |
| `advanced_effects`, `focus_overshoot` | Extra animations; keep off on slow TVs |
| `home_idle_clock_minutes`, `back_opens_clock` | Open the lock screen after this many idle minutes, or with Back on Home |
| `clock_wallpaper`, `clock_wallpaper_dim` | Picture behind the lock-screen clock and how much it is darkened |

Files: `wallpaper_fg.png` (depth layer for Home), `lock.jpg` and `lock_fg.png` (lock screen). With a `lock.jpg`,
the clock screensaver turns into the lock screen: a fixed, centred clock instead of one that drifts.

### More wallpapers to pick from on the TV

Put extra pictures in the theme's `wallpapers/` folder. Each one can bring its own depth layer and lock screen, named
after it:

| File | What it is |
|---|---|
| `wallpapers/periya-kovil.jpg` | The Home picture. Its name shows in the picker as "Periya kovil" |
| `wallpapers/periya-kovil_fg.png` | Optional: its subject cut out, drawn in front of the clock |
| `wallpapers/periya-kovil_lock.jpg` | Optional: the lock screen that goes with it |
| `wallpapers/periya-kovil_lock_fg.png` | Optional: the lock picture's cut-out |

With `dock_menu` on, press ••• at the end of the dock and pick a picture. Home switches at once, with that picture's
cut-out and lock screen; the theme's own `wallpaper.jpg` stays in the list as "Theme default". Pushing the theme
again resets the choice to the default. Keep `wallpaper_rotation_minutes` at `0`, or Home rotates through the
collection instead.

## Troubleshooting

- **`device offline` or `connection refused`:** the TV is asleep or Network debugging is off. Wake the TV, check
  Developer options, run `adb disconnect` then `adb connect <tv ip>:5555` again and accept the prompt on the TV.
- **Home is black or the stock launcher comes back:** re-enable the stock launcher (see [Undo](#undo-everything))
  and run `launcher/build-and-install.sh` again. Do not reboot while Home is on a setup or recovery screen: re-enable
  the stock launcher first.
- **`pm disable-user` is refused for every package:** the firmware blocks it. Stop there; nothing was changed.
- **Screenshots come out black:** Live TV, HDMI inputs and some streaming apps block screenshots. That is the TV,
  not damage.
- **The lock screen never appears:** another screensaver is set. Repeat step 6.

## Privacy

The launcher has the `INTERNET` permission for one thing only: the weather. When the `weather_*` keys are set, it
asks [Open-Meteo](https://open-meteo.com) (no account, no key) for the current weather at those coordinates, at
most every 30 minutes and only while Home is on screen. Nothing else is sent. Leave the keys empty and it never
connects.

## Undo everything

| What | How |
|---|---|
| Disabled apps | `TV_HOST=<tv ip> tools/restore.sh <the list you used>` |
| Theme | `TV_HOST=<tv ip> tools/theme.sh --reset` |
| Stock home screen | `adb shell pm enable --user 0 com.google.android.tvlauncher`, then `adb shell cmd package set-home-activity --user 0 com.google.android.tvlauncher/.MainActivity` |
| Screensaver | `adb shell settings put secure screensaver_components <the value you noted in step 6>` |
| Animations | `adb shell settings put global window_animation_scale 1`, and the same for `transition_animation_scale` and `animator_duration_scale` |
| Precompiled apps | `adb shell cmd package compile --reset <app>` |
