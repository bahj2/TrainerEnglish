import { useState } from "react";
import { Settings2, LogOut } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getVoiceMode, setVoiceMode } from "@/lib/audio";
import { useAuth } from "@/lib/auth";
import { useNavigate } from "react-router-dom";

const MODES = [
  { value: "ai", title: "Realistic AI voices", desc: "Natural, studio-quality speech. Falls back to your device voice if unavailable." },
  { value: "device", title: "Device voices", desc: "Your browser's built-in voices. Free and instant; quality depends on your device." },
];

export const VoiceSettings = () => {
  const [mode, setMode] = useState(getVoiceMode());
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const choose = (m) => {
    setVoiceMode(m);
    setMode(m);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button data-testid="open-settings-btn" aria-label="Settings" className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          <Settings2 size={20} />
        </button>
      </DialogTrigger>
      <DialogContent data-testid="settings-dialog" className="bg-background sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-medium">Settings</DialogTitle>
        </DialogHeader>
        <p className="eyebrow">Voice</p>
        <div className="space-y-2">
          {MODES.map((m) => (
            <button
              key={m.value}
              data-testid={`voice-mode-${m.value}`}
              onClick={() => choose(m.value)}
              className={`w-full rounded-xl border p-4 text-left transition-colors ${mode === m.value ? "border-primary bg-accent" : "border-border bg-white hover:bg-muted"}`}
            >
              <p className="font-semibold">{m.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{m.desc}</p>
            </button>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-border pt-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
          <button
            data-testid="logout-btn"
            onClick={async () => { await logout(); nav("/"); }}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
          >
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
