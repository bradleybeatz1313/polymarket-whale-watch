import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Whale Watch — Polymarket Whale Trade Tracker",
  description: "Track large trades on Polymarket in real time. Whale feed, leaderboards, herd signals.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className={`${inter.className} min-h-full flex flex-col`} style={{ background: "#0d1117", color: "#e6edf3" }}>
        <Navbar />
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 py-6">
          {children}
        </main>
      </body>
    </html>
  );
}
