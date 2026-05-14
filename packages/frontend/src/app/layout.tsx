import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SoroVault — Decentralized Asset Vault Protocol",
  description:
    "Lock Stellar assets under programmable conditions: time locks, vesting schedules, milestone gates, and multi-party approvals. Built on Stellar/Soroban.",
  keywords: ["Stellar", "Soroban", "DeFi", "Vault", "TimeLock", "Vesting", "Web3"],
  authors: [{ name: "AlAfiz", url: "https://github.com/AlAfiz" }],
  openGraph: {
    title: "SoroVault",
    description: "Programmable Asset Vault Protocol on Stellar/Soroban",
    url: "https://github.com/zakayola/sorovault",
    siteName: "SoroVault",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SoroVault",
    description: "Programmable Asset Vault Protocol on Stellar/Soroban",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-surface text-white antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
