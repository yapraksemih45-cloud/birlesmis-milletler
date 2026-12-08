import { useEffect, useState, type CSSProperties } from "react";
import {
  Home as HomeIcon,
  ListChecks,
  Moon,
  NotebookPen,
  Settings2,
  Sun,
  Timer,
  Wallet,
} from "lucide-react";
import { useApp } from "./store";
import { cx } from "./components/ui";
import SettingsSheet from "./components/SettingsSheet";
import HomeScreen from "./screens/Home";
import TasksScreen from "./screens/Tasks";
import FocusScreen from "./screens/Focus";
import NotesScreen from "./screens/Notes";
import FinanceScreen from "./screens/Finance";
import { dayKey, greeting, sum } from "./lib/utils";
import type { Tab } from "./types";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const TABS: { id: Tab; label: string; icon: typeof HomeIcon }[] = [
  { id: "home", label: "Ana", icon: HomeIcon },
  { id: "tasks", label: "Görev", icon: ListChecks },
  { id: "focus", label: "Odak", icon: Timer },
  { id: "notes", label: "Notlar", icon: NotebookPen },
  { id: "finance", label: "Finans", icon: Wallet },
];

function capitalize(value: string): string {
  return value.charAt(0).toLocaleUpperCase("tr") + value.slice(1);
}

export default function App() {
  const { state, updateSettings } = useApp();
  const [tab, setTab] = useState<Tab>("home");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(
    null,
  );

  const { settings } = state;

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    const installed = () => setInstallEvent(null);
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const apply = () => {
      const resolved =
        settings.theme === "auto"
          ? media.matches
            ? "light"
            : "dark"
          : settings.theme;
      document.documentElement.dataset.theme = resolved;
      document.documentElement.dataset.accent = settings.accent;
      document
        .querySelectorAll('meta[name="theme-color"]')
        .forEach((meta) =>
          meta.setAttribute("content", resolved === "light" ? "#eaeef7" : "#06070d"),
        );
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [settings.theme, settings.accent]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [tab]);

  const changeTab = (next: Tab) => setTab(next);

  const toggleTheme = () => {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const resolved =
      settings.theme === "auto"
        ? media.matches
          ? "light"
          : "dark"
        : settings.theme;
    updateSettings({ theme: resolved === "dark" ? "light" : "dark" });
  };

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") setInstallEvent(null);
  };

  const openTasks = state.tasks.filter((task) => !task.done).length;
  const todayMinutes = sum(
    state.sessions
      .filter((session) => dayKey(new Date(session.at)) === dayKey())
      .map((session) => session.minutes),
  );

  const dateLabel = capitalize(
    new Date().toLocaleDateString("tr-TR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
  );
  const monthLabel = capitalize(
    new Date().toLocaleDateString("tr-TR", { month: "long", year: "numeric" }),
  );

  const title =
    tab === "home"
      ? settings.name.trim()
        ? `${greeting()}, ${settings.name.trim()}`
        : greeting()
      : tab === "tasks"
        ? "Görevler"
        : tab === "focus"
          ? "Odak"
          : tab === "notes"
            ? "Notlar"
            : "Finans";

  const subtitle =
    tab === "home"
      ? dateLabel
      : tab === "tasks"
        ? openTasks === 0
          ? "Tüm görevler tamam"
          : `${openTasks} açık görev`
        : tab === "focus"
          ? `${todayMinutes} dk odak · bugün`
          : tab === "notes"
            ? `${state.notes.length} not`
            : `${monthLabel} · bütçe`;

  const resolvedTheme =
    document.documentElement.dataset.theme === "light" ? "light" : "dark";

  return (
    <div className="app">
      <div className="bg" aria-hidden="true">
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
        <span className="blob b4" />
        <span className="bg-sweep" />
        <span className="bg-vignette" />
      </div>
      <div className="grain" aria-hidden="true" />

      <div className="shell">
        <header className="topbar">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true" />
            <div className="topbar-text">
              <h1>{title}</h1>
              <p className="sub">{subtitle}</p>
            </div>
          </div>
          <div className="topbar-actions">
            <button
              className="icon-btn"
              onClick={toggleTheme}
              aria-label="Temayı değiştir"
            >
              {resolvedTheme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="icon-btn"
              onClick={() => setSettingsOpen(true)}
              aria-label="Ayarları aç"
            >
              <Settings2 size={18} />
            </button>
          </div>
        </header>

        <main className="content" key={tab}>
          {tab === "home" && <HomeScreen onNavigate={changeTab} />}
          {tab === "tasks" && <TasksScreen />}
          {tab === "focus" && <FocusScreen />}
          {tab === "notes" && <NotesScreen />}
          {tab === "finance" && <FinanceScreen />}
        </main>
      </div>

      <div className="tab-fade" aria-hidden="true" />

      <nav className="tabbar" aria-label="Ana gezinme">
        <span
          className="tab-indicator"
          aria-hidden="true"
          style={{ "--ti": Math.max(0, TABS.findIndex((x) => x.id === tab)) } as CSSProperties}
        />
        {TABS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={cx("tab", tab === item.id && "active")}
              onClick={() => changeTab(item.id)}
              aria-current={tab === item.id ? "page" : undefined}
            >
              <span className="tab-icon">
                <Icon size={21} strokeWidth={tab === item.id ? 2.1 : 1.8} />
              </span>
              {item.label}
            </button>
          );
        })}
      </nav>

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        canInstall={Boolean(installEvent)}
        onInstall={() => void install()}
      />
    </div>
  );
}
