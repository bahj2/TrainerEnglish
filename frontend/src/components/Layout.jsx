import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { Home, BookOpen, Headphones, AudioLines, Layers, Gauge, Clapperboard, NotebookPen, MoreHorizontal, GraduationCap, ClipboardCheck, Footprints, LineChart, Compass } from "lucide-react";
import { VoiceSettings } from "./VoiceSettings";

const NAV = [
  { to: "/dashboard", label: "Home", icon: Home, id: "dashboard" },
  { to: "/library", label: "Library", icon: BookOpen, id: "library" },
  { to: "/listening", label: "Listening", icon: Headphones, id: "listening" },
  { to: "/connected", label: "Fast Speech", icon: Gauge, id: "connected", more: true },
  { to: "/scenes", label: "Scenes", icon: Clapperboard, id: "scenes", more: true },
  { to: "/notebook", label: "Notebook", icon: NotebookPen, id: "notebook", more: true },
  { to: "/exam", label: "Exam Prep", icon: GraduationCap, id: "exam", more: true },
  { to: "/practice", label: "Mock Tests", icon: ClipboardCheck, id: "practice", more: true },
  { to: "/technique", label: "Technique", icon: Footprints, id: "technique", more: true },
  { to: "/history", label: "Score History", icon: LineChart, id: "history", more: true },
  { to: "/guide", label: "Study Guide", icon: Compass, id: "guide", more: true },
  { to: "/accent", label: "Accent Lab", icon: AudioLines, id: "accent" },
  { to: "/review", label: "Review", icon: Layers, id: "review" },
];

const MoreTab = ({ desktop = false }) => {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const items = NAV.filter((n) => n.more);
  const active = items.some((n) => pathname.startsWith(n.to));
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  return (
    <div ref={ref} className={desktop ? "relative" : "relative flex flex-1"}>
      {desktop ? (
        <button data-testid="nav-more-btn" onClick={() => setOpen(!open)} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-colors ${active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>
          <MoreHorizontal size={16} /> Exam & more
        </button>
      ) : (
        <button data-testid="tab-more-btn" onClick={() => setOpen(!open)} className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold ${active ? "text-primary" : "text-muted-foreground"}`}>
          <MoreHorizontal size={20} /> More
        </button>
      )}
      {open && (
        <div data-testid={desktop ? "nav-more-menu" : "tab-more-menu"} className={`rise absolute right-0 z-40 w-52 rounded-2xl border border-border bg-white p-2 shadow-xl ${desktop ? "top-12" : "bottom-14"}`}>
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} onClick={() => setOpen(false)} data-testid={`${desktop ? "nav" : "tab"}-${n.id}-link`} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? "bg-accent text-primary" : "hover:bg-muted"}`}>
              <n.icon size={17} /> {n.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
};

export const Logo = () => (
  <Link to="/dashboard" data-testid="logo-link" className="flex items-baseline gap-1.5">
    <span className="font-serif text-2xl font-medium tracking-tight">Lexicon</span>
    <span className="font-serif text-2xl italic text-primary">Ear</span>
  </Link>
);

export default function Layout() {
  return (
    <div className="paper-grain min-h-screen pb-24 lg:pb-0">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
          <Logo />
          <nav className="hidden items-center gap-0.5 lg:flex">
            {NAV.filter((n) => !n.more).map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                data-testid={`nav-${n.id}-link`}
                className={({ isActive }) =>
                  `rounded-full px-3 py-2 text-sm font-medium transition-colors ${isActive ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`
                }
              >
                {n.label}
              </NavLink>
            ))}
            <MoreTab desktop />
          </nav>
          <VoiceSettings />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
        <Outlet />
      </main>
      <nav className="fixed inset-x-3 bottom-3 z-30 flex justify-between rounded-2xl border border-border bg-white/90 px-2 py-1.5 shadow-lg backdrop-blur-xl lg:hidden">
        {NAV.filter((n) => !n.more).map((n) => (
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
        <MoreTab />
      </nav>
    </div>
  );
}
