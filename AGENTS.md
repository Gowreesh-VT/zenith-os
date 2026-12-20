# AGENTS.md

Instructions for coding agents (Claude Code, Codex, Gemini CLI, Cursor…) working in this repository.
People should start with [README.md](README.md) and [docs/setup.md](docs/setup.md).

## Setting up someone's TV

Follow [docs/setup.md](docs/setup.md) step by step on the real TV. These safety rules are not negotiable:

- **Disable, never uninstall.** `pm disable-user --user 0`, one package per call, through `tools/disable.sh`,
  so `tools/restore.sh` can undo it. No root, nothing flashed.
- **Back up first** (package list, disabled list, `getprop`, settings) into `backup/`, before the first change.
- **Leave alone what the TV needs:** the TV/input services behind HDMI and the tuner, remote and Bluetooth
  pairing, the keyboard, Play Store and Play Services, and Android's core packages (`tools/disable.sh` refuses those).
- **Ask before anything the family uses:** streaming apps, the voice assistant, casting, the firmware updater.
- **Keep the Home guard:** the stock launcher is disabled only after this launcher is installed and confirmed as
  Home. `launcher/build-and-install.sh` enforces it.
- **Never start a factory or test package**, not even to look.
- **Show each adb command before running it**, and stop and say so when the TV refuses something.
- **Close ADB afterwards** and check with `tools/adb-closed.py <tv ip>`: only "closed" counts.

`backup/`, `shots/`, `work/`, `my-theme/` and `tools/adbkey/` are git-ignored and must never be committed.

## Changing this repo

| Path | What it is |
|---|---|
| `launcher/` | The launcher, package `com.zenithos.home`, plain Java, `minSdk` 26. Build: `cd launcher && ./gradlew --no-daemon testReleaseUnitTest lintRelease assembleRelease` with JDK 17 and SDK platform 34 |
| `themes/zenith/` | The theme. Every key is listed in [docs/setup.md](docs/setup.md#theme-keys) |
| `tools/` | The ADB client (`tv.py`) and scripts. Keep their safety checks as they are |
| `devices/` | Tested debloat lists: one folder per TV, a `debloat.txt` with a reason for every package |
| `docs/` | Set-up guide, results, screenshots |
| `landing/` | The landing page, Next.js static export. It has its own [AGENTS.md](landing/AGENTS.md). Check: `npm run lint && npm run build` |

Rules:

- **New behaviour is off by default** and switched on by a theme key, so a theme without the key looks as before.
- **The launcher has `INTERNET` for the weather only.** No analytics, no other network features, no background
  polling. It targets TVs with 1 GB of RAM: no blur, no video.
- **Test on a real TV:** D-pad from every edge, and a screenshot of every visual change.
- **No secrets or identifiers** in commits or screenshots: no IP addresses, Wi-Fi names, account names, serials or
  cities. Use `192.168.1.50` in docs.
- **No prebuilt APKs** in the repo: people build from source.
