# Sony BRAVIA (2016, Android TV 8.0, firmware 6.827): before / after

Measured 2026-12-20, one run per state, same procedure each time: reboot, 90 s settle,
`tools/bench.py` (108 D-pad keys, 5 Settings cold starts, 10 returns to Home, 60 s idle),
then `dumpsys meminfo` and the screenshot set. The raw logs stayed on the measuring laptop (they hold network details).

| Metric | 1 Stock | 2 Debloated (17 pkgs off) | 3 + animations 0.5x | Stock → final | 5 Final (new launcher, 20 off, precompiled) |
|---|---|---|---|---|---|
| Idle CPU, whole TV | 19.1 % | 13.7 % | 12.9 % | **−6.2 pts (−32 %)** | 4.2 % |
| Focus movement per key (p50) | 325 ms | 322 ms | 183 ms | **−44 %** (animation scale) | 415 ms |
| Key response, first frame (p50) | 29.4 ms | 26.8 ms | 26.3 ms | −3 ms | 28.0 ms |
| Janky frames | 52.2 % | 49.0 % | 48.5 % | −3.7 pts | 31.8 % |
| Settings cold start (p50) | 3449 ms | 3262 ms | 3236 ms | −6 % (p95 got worse: one slow start) | 1303 ms |
| Return to Home (p50) | 161 ms | 214 ms | 214 ms | +53 ms (worse, within noise of 10 samples) | 108 ms |
| Used RAM after benchmark | 1,120 MB | 1,104 MB | 1,071 MB | −49 MB (±~30 MB run-to-run) | 1,035 MB * |
| Running processes after benchmark | 311 | 306 | 307 | −4 | 306 |
| Boot to Home | 53.3 s | 52.3 s | 53.1 s | no change | 61.3 s |
| Launcher memory (PSS) | 68 MB | 70 MB | 69 MB | no change | 44 MB |

Visible changes: Sony Select tile gone from Favourite apps and Apps; Help gone from Apps.
Still there at stage 3: the "Sponsored by …" row, which belongs to Google's stock launcher (the launcher in stage 5 replaces it).

Caveats: single run per state, so small differences (under ~5 %, return to Home, RAM) are noise.
The animation scale shortens how long transitions play; it does not make the hardware faster.

## Stage 5: final (measured 14:04, same procedure)

What changed since stage 3: the Zenith OS launcher (`com.zenithos.home`, zenith theme: centred clock, depth wallpaper,
icon dock, weather), the stock Google launcher disabled, 3 more packages off (tvrecommendations, backdrop,
tvlaunchercustomizer; 20 user-disabled + 3 factory-disabled = 24 counted by the script), the launcher's clock as
the system screensaver, YouTube / JioHotstar / Netflix compiled with `-m speed`.

| Metric | Stock | Final | Change |
|---|---|---|---|
| Idle CPU, whole TV | 19.1 % | 4.2 % | **−78 %** |
| Launcher memory (PSS) | 68 MB | 44 MB | **−35 %** |
| Settings cold start (p50) | 3449 ms | 1303 ms | **−62 %** |
| Return to Home (p50) | 161 ms | 108 ms | **−33 %** |
| Janky frames | 52.2 % | 31.8 % | **−20 pts** |
| Used RAM | 1,120 MB | 1,035 MB * | −85 MB |
| Key response, first frame (p50) | 29.4 ms | 28.0 ms | same |
| Focus movement per key (p50) | 325 ms | 415 ms | **+28 % (slower)**: the new launcher's focus glide and row scroll take longer to settle than the stock launcher's at 0.5x |
| Boot to Home | 53.3 s | 61.3 s | +8 s; `boot_completed` itself was 60.9 s, i.e. before any launcher draws, so the launcher is not the cause; single run |

\* Stage 5's after-bench meminfo line did not record; this value was read about 10 minutes later with the TV idle on Home, so it is not strictly comparable.

Caveats as above: one run per state. The cold-start figure is Settings, not the precompiled apps (bench.py starts Settings).
