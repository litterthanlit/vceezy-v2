import type { Metadata } from "next";
import { Geist, Geist_Mono, Press_Start_2P, VT323, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const pressStart = Press_Start_2P({ variable: "--font-press-start", subsets: ["latin"], weight: "400", display: "swap" });
const vt323 = VT323({ variable: "--font-vt323", subsets: ["latin"], weight: "400", display: "swap" });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["300","400","500","700"], display: "swap" });

const SITE_URL = "https://vceezy.com";
const SITE_TITLE = "VCEEZY — A Universe of Sound";
const SITE_DESCRIPTION =
  "VCEEZY is a new form of music. Alive, evolving and connected. Built for a future where fans don't just listen — they own a piece of the experience. Music NFTs on Hedera.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | VCEEZY",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "VCEEZY",
    "music NFT",
    "Hedera",
    "Web3 music",
    "NFT collection",
    "Lost Tapes",
    "Vcente",
  ],
  authors: [{ name: "Vcente!" }],
  creator: "VCEEZY",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "VCEEZY",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/og-image.jpg",
        width: 1280,
        height: 720,
        alt: "VCEEZY — A Universe of Sound",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    creator: "@VceezyNFT",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${pressStart.variable} ${vt323.variable} ${jetbrains.variable} antialiased`} style={{ colorScheme: "light" }}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
