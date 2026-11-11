import { Navigate } from "react-router-dom";
import { Headphones, Mic, Layers } from "lucide-react";
import { useAuth, startLogin } from "@/lib/auth";
import { PlayButton } from "@/components/PlayButton";

const FEATURES = [
  { icon: Headphones, title: "Train your ear", text: "Hear every word in natural American and British speech, slow to fast." },
  { icon: Mic, title: "Say it out loud", text: "Record yourself and get an instant pronunciation score, word by word." },
  { icon: Layers, title: "Make it stick", text: "Spaced review brings saved words back just before you forget them." },
];

export default function Landing() {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="paper-grain min-h-screen">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-8">
        <div className="flex items-baseline gap-1.5">
          <span className="font-serif text-2xl font-medium">Lexicon</span>
          <span className="font-serif text-2xl italic text-primary">Ear</span>
        </div>
        <button data-testid="header-signin-btn" onClick={startLogin} className="rounded-full border border-border bg-white px-5 py-2 text-sm font-semibold hover:bg-muted">
          Sign in
        </button>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:pt-20">
        <div>
          <p className="eyebrow rise">Advanced vocabulary · C1–C2</p>
          <h1 className="rise rise-1 mt-5 font-serif text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            Learn the words.<br />
            <span className="italic text-primary">Hear</span> how they're really said.
          </h1>
          <p className="rise rise-2 mt-6 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
            144 carefully chosen words for IELTS, university and work — each one spoken in natural
            American and British accents, with drills that train your ear and your voice.
          </p>
          <div className="rise rise-3 mt-9 flex flex-wrap items-center gap-4">
            <button
              data-testid="google-signin-btn"
              onClick={startLogin}
              className="inline-flex items-center gap-3 rounded-full bg-primary px-7 py-3.5 text-base font-semibold text-primary-foreground shadow-[0_10px_30px_-10px_rgba(194,94,56,0.7)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-[#A84C2A]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white font-bold text-[#C25E38]">G</span>
              Continue with Google
            </button>
            <span className="text-sm text-muted-foreground">Ready when you are.</span>
          </div>
        </div>

        <div className="rise rise-4 relative">
          <div className="absolute -inset-4 -rotate-2 rounded-[2rem] bg-secondary/60" aria-hidden />
          <div className="relative rounded-[1.75rem] border border-border bg-white p-8 shadow-[0_30px_60px_-30px_rgba(28,25,23,0.35)]">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-accent px-2 py-0.5 font-mono text-[11px] text-accent-foreground">C2</span>
              <span className="text-xs italic text-muted-foreground">adjective</span>
            </div>
            <h2 className="mt-4 font-serif text-5xl font-medium tracking-tight">ephemeral</h2>
            <p className="mt-2 font-mono text-sm text-muted-foreground">US /ɪˈfemərəl/ · UK /ɪˈfemərəl/</p>
            <p className="mt-2 font-mono text-sm">e·<span className="font-semibold text-primary">PHEM</span>·er·al</p>
            <p className="mt-5 leading-relaxed text-stone-700">Lasting for a very short time.</p>
            <p className="mt-4 border-l-2 border-primary/40 pl-4 font-serif text-lg italic text-stone-600">
              “The ephemeral beauty of cherry blossoms attracts many visitors.”
            </p>
            <div className="mt-6 flex items-center gap-3 text-sm text-muted-foreground">
              <PlayButton text="ephemeral" accent="us" size="md" testId="landing-play-btn" variant="outline" />
              Sign in to hear it in two accents
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-[#F7F4EE]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-8 md:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title}>
              <f.icon className="text-primary" size={26} />
              <h3 className="mt-4 font-serif text-2xl font-medium">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
