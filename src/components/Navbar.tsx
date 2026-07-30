"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/leaderboard", label: "Leaderboard" },
];

export default function Navbar() {
  const path = usePathname();

  return (
    <nav
      className="sticky top-0 z-50 border-b"
      style={{ background: "#161b22", borderColor: "#30363d" }}
    >
      <div className="max-w-[1400px] mx-auto px-4 h-14 flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg" style={{ color: "#58a6ff" }}>
          <span className="text-2xl">🐋</span>
          <span>Whale Watch</span>
        </Link>
        <div className="flex gap-1 ml-4">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
              style={{
                background: path === l.href ? "#21262d" : "transparent",
                color: path === l.href ? "#e6edf3" : "#8b949e",
              }}
            >
              {l.label}
            </Link>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs" style={{ color: "#8b949e" }}>
          <span
            className="w-2 h-2 rounded-full inline-block"
            style={{ background: "#3fb950", animation: "pulse-dot 2s ease-in-out infinite" }}
          />
          Live — auto-refreshes every 60s
        </div>
      </div>
    </nav>
  );
}
