import { NavLink, Outlet, Link } from "react-router-dom";
import { Home, BookOpen, Headphones, AudioLines, Layers, Gauge, Clapperboard } from "lucide-react";
import { VoiceSettings } from "./VoiceSettings";

const NAV = [
  { to: "/dashboard", label: "Home", icon: Home, id: "dashboard" },
  { to: "/library", label: "Library", icon: BookOpen, id: "library" },
  { to: "/listening", label: "Listening", icon: Headphones, id: "listening" },
  { to: "/connected", label: "Fast Speech", icon: Gauge, id: "connected", desktopOnly: true },
  { to: "/scenes", label: "Scenes", icon: Clapperboard, id: "scenes", desktopOnly: true },
  { to: "/accent", label: "Accent Lab", icon: AudioLines, id: "accent" },
  { to: "/review", label: "Review", icon: Layers, id: "review" },
];

export const Logo = () => (
  <Link to="/dashboard" data-testid="logo-link" className="flex items-baseline gap-1.5">
    <span className="font-serif text-2xl font-medium tracking-tight">Lexicon</span>
    <span className="font-serif text-2xl italic text-primary">Ear</span>
  </Link>
);

export default function Layout() {
  return (
    <div className="paper-grain min-h-screen pb-24 md:pb-0">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                data-testid={`nav-${n.id}-link`}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm font-medium transition-colors ${isActive ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <VoiceSettings />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
        <Outlet />
      </main>
      <nav className="fixed inset-x-3 bottom-3 z-30 flex justify-between rounded-2xl border border-border bg-white/90 px-2 py-1.5 shadow-lg backdrop-blur-xl md:hidden">
        {NAV.filter((n) => !n.desktopOnly).map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            data-testid={`tab-${n.id}-link`}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition-colors ${isActive ? "text-primary" : "text-muted-foreground"}`
            }
          >
            <n.icon size={20} />
            {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
