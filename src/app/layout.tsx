import type { Metadata } from "next";
import { Geist, Geist_Mono, Press_Start_2P, VT323, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const pressStart = Press_Start_2P({ variable: "--font-press-start", subsets: ["latin"], weight: "400", display: "swap" });
const vt323 = VT323({ variable: "--font-vt323", subsets: ["latin"], weight: "400", display: "swap" });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["300","400","500","700"], display: "swap" });

export const metadata: Metadata = {
  title: "VCEEZY — Where Music Lives",
  description: "A Universe of Sound. VCEEZY is a new form of music. Alive, evolving and connected. Own music NFTs on the Hedera network.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${pressStart.variable} ${vt323.variable} ${jetbrains.variable} antialiased`} style={{ colorScheme: "light" }}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
