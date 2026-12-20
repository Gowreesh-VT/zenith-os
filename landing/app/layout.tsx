import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Inter_Tight, Instrument_Serif } from "next/font/google";
import "./globals.css";

const sans = Inter_Tight({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-serif", display: "swap" });
const tall = Bebas_Neue({ subsets: ["latin"], weight: "400", variable: "--font-tall", display: "swap" });

// Set NEXT_PUBLIC_SITE_URL (e.g. https://zenith.example.com) at build time so link previews get absolute image URLs.
const site = process.env.NEXT_PUBLIC_SITE_URL;

const title = "Zenith OS: a calm home screen for Android TV";
const description =
  "Zenith OS is a lock-screen style home screen for Android TV, on a debloated, faster TV. A depth clock, one dock of app logos, a matching lock screen. No root, nothing uninstalled, every step undoable.";

// What people see when the link is shared in a chat or a post.
const shareTitle = "Zenith OS: your TV, finally calm";
const shareText = "A free, open-source home screen for Android TV. One big clock, your apps in a single row, and a faster TV. No root, and you can undo every step.";

export const metadata: Metadata = {
  ...(site ? { metadataBase: new URL(site) } : {}),
  title,
  description,
  openGraph: {
    title: shareTitle,
    description: shareText,
    type: "website",
    images: [{ url: "/assets/share.jpg", width: 1200, height: 630, alt: "Zenith OS Home on a TV" }],
  },
  twitter: { card: "summary_large_image", title: shareTitle, description: shareText, images: ["/assets/share.jpg"] },
};

export const viewport: Viewport = {
  themeColor: "#120c24",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${tall.variable}`}>
      <head>
        <link rel="preload" as="image" href="/assets/temple-bg.avif" />
        <link rel="preload" as="image" href="/assets/temple-fg.avif" />
      </head>
      <body className="is-loading">{children}</body>
    </html>
  );
}
