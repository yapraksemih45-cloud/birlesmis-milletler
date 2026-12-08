import { useState } from "react";
import { BarChart3, Dices, LayoutGrid, Plus } from "lucide-react";
import type { Champion } from "./data/champions";
import { StoreProvider, useStore } from "./lib/store";
import { RosterScreen, StatsScreen, WheelScreen } from "./components/screens";
import {
  ChampionSheet,
  RevealSheet,
  SyncChipStatus,
  SyncSheet,
} from "./components/sheets";
import { Toast } from "./components/ui";

type Tab = "wheel" | "roster" | "stats";

const TABS: { key: Tab; label: string; icon: typeof Dices }[] = [
  { key: "wheel", label: "Çark", icon: Dices },
  { key: "roster", label: "Kadro", icon: LayoutGrid },
  { key: "stats", label: "İstatistik", icon: BarChart3 },
];

function Shell() {
  const { status, toast, room, setResult, discard, notify } = useStore();
  const [tab, setTab] = useState<Tab>("wheel");
  const [syncOpen, setSyncOpen] = useState(false);
  const [selected, setSelected] = useState<Champion | null>(null);
  const [reveal, setReveal] = useState<Champion | null>(null);

  const pickReveal = (result: "win" | "loss") => {
    if (!reveal) return;
    setResult(reveal.id, result);
    notify(
      `${reveal.name} · ${result === "win" ? "galibiyet" : "mağlubiyet"} kaydedildi.`,
    );
    setReveal(null);
  };

  const dropReveal = () => {
    if (!reveal) return;
    discard(reveal.id);
    notify(`${reveal.name} havuza geri döndü.`);
    setReveal(null);
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            <svg viewBox="0 0 48 48" width="34" height="34">
              <defs>
                <linearGradient id="bm" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#f7e4ae" />
                  <stop offset="0.5" stopColor="#d8b25b" />
                  <stop offset="1" stopColor="#8a6a24" />
                </linearGradient>
              </defs>
              <path
                d="M24 3.5 42 14v20L24 44.5 6 34V14Z"
                fill="none"
                stroke="url(#bm)"
                strokeWidth="2.2"
              />
              <path d="M24 16 32 24l-8 8-8-8Z" fill="url(#bm)" />
            </svg>
          </span>
          <div className="brand-copy">
            <h1>ONCE</h1>
            <p>her şampiyon bir kez</p>
          </div>
        </div>

        <button
          type="button"
          className={`sync-btn${room ? " is-linked" : ""}`}
          onClick={() => setSyncOpen(true)}
        >
          {room && <SyncChipStatus status={status} />}
          <span className="sync-btn-cta">
            {room ? room : "Ortak veri"}
            <Plus size={12} className="sync-plus" />
          </span>
        </button>
      </header>

      <main className="shell">
        {tab === "wheel" && <WheelScreen onReveal={setReveal} />}
        {tab === "roster" && <RosterScreen onSelect={setSelected} />}
        {tab === "stats" && <StatsScreen onSelect={setSelected} />}
      </main>

      <nav className="dock" aria-label="Ana gezinme">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            className={`dock-item${tab === key ? " is-on" : ""}`}
            onClick={() => setTab(key)}
            aria-current={tab === key ? "page" : undefined}
          >
            <Icon size={19} strokeWidth={2} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <RevealSheet
        champion={reveal}
        open={!!reveal}
        onClose={() => setReveal(null)}
        onPick={pickReveal}
        onDiscard={dropReveal}
      />
      <ChampionSheet
        champion={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
      />
      <SyncSheet open={syncOpen} onClose={() => setSyncOpen(false)} />
      <Toast message={toast} />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
