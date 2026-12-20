export const REPO = "https://github.com/Gowreesh-VT/zenith-os";
export const SETUP_GUIDE = `${REPO}/blob/main/docs/setup.md`;
export const RESULTS = `${REPO}/blob/main/docs/results.md`;
export const LICENSE = `${REPO}/blob/main/LICENSE`;

export type SceneName = "temple" | "dome" | "city" | "planet";

/** Wallpaper + cut-out pairs from the Zenith theme. `focal` is the x (0..1) to keep centred on narrow screens. */
export const THEMES: Record<SceneName, { bg: string; fg: string; focal: number; label: string }> = {
  temple: { bg: "/assets/temple-bg.avif", fg: "/assets/temple-fg.avif", focal: 0.53, label: "Temple" },
  dome: { bg: "/assets/dome-bg.avif", fg: "/assets/dome-fg.avif", focal: 0.5, label: "Dome" },
  city: { bg: "/assets/city-bg.avif", fg: "/assets/city-fg.avif", focal: 0.5, label: "City" },
  planet: { bg: "/assets/city-lock-bg.avif", fg: "/assets/city-lock-fg.avif", focal: 0.5, label: "Planet" },
};
