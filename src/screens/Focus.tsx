import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import { useApp } from "../store";
import { CardHead, GlassCard, Ring } from "../components/ui";
import { dayKey, formatDateLabel, lastDays, sum } from "../lib/utils";

const PRESETS = [25, 45, 60];

function mmss(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function Focus() {
  const { state, logSession } = useApp();
  const [preset, setPreset] = useState(25);
  const [phase, setPhase] = useState<"idle" | "running" | "paused" | "done">("idle");
  const [remaining, setRemaining] = useState(25 * 60);
  const endsAtRef = useRef<number | null>(null);

  const totalSeconds = preset * 60;

  useEffect(() => {
    if (phase !== "running") return;
    const tick = () => {
      const left = Math.max(
        0,
        Math.ceil(((endsAtRef.current ?? Date.now()) - Date.now()) / 1000),
      );
      setRemaining(left);
      if (left <= 0) {
        setPhase("done");
        endsAtRef.current = null;
        logSession(preset);
        navigator.vibrate?.([200, 90, 200]);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [phase, preset, logSession]);

  const start = () => {
    const seconds = phase === "paused" ? remaining : totalSeconds;
    endsAtRef.current = Date.now() + seconds * 1000;
    setRemaining(seconds);
    setPhase("running");
  };

  const pause = () => {
    const left = endsAtRef.current
      ? Math.max(0, Math.ceil((endsAtRef.current - Date.now()) / 1000))
      : remaining;
    setRemaining(left);
    endsAtRef.current = null;
    setPhase("paused");
  };

  const reset = () => {
    endsAtRef.current = null;
    setRemaining(totalSeconds);
    setPhase("idle");
  };

  const choosePreset = (minutes: number) => {
    setPreset(minutes);
    endsAtRef.current = null;
    setRemaining(minutes * 60);
    setPhase("idle");
  };

  const progress =
    phase === "done"
      ? 1
      : phase === "idle"
        ? 0
        : 1 - remaining / totalSeconds;

  const todayMinutes = sum(
    state.sessions
      .filter((session) => dayKey(new Date(session.at)) === dayKey())
      .map((session) => session.minutes),
  );
  const goal = state.settings.focusGoal || 120;
  const week = useMemo(() => lastDays(7), []);
  const weekData = week.map((day) => ({
    ...day,
    minutes: sum(
      state.sessions
        .filter((session) => dayKey(new Date(session.at)) === day.key)
        .map((session) => session.minutes),
    ),
  }));
  const weekMax = Math.max(60, ...weekData.map((day) => day.minutes));
  const weekTotal = sum(weekData.map((day) => day.minutes));

  return (
    <>
      <GlassCard className="focus-wrap">
        <Ring value={progress} size={224} stroke={10}>
          <span className="focus-time">{mmss(phase === "done" ? totalSeconds : remaining)}</span>
          <span className="focus-label">
            {phase === "running"
              ? "odaklan"
              : phase === "paused"
                ? "duraklatıldı"
                : phase === "done"
                  ? "tamamlandı"
                  : "hazır"}
          </span>
        </Ring>

        <div className="preset-row" role="group" aria-label="Süre seç">
          {PRESETS.map((minutes) => (
            <button
              key={minutes}
              className={`preset ${preset === minutes ? "active" : ""}`}
              onClick={() => choosePreset(minutes)}
            >
              {minutes} dk
            </button>
          ))}
        </div>

        <div className="focus-controls">
          {phase === "running" ? (
            <button className="btn primary" onClick={pause}>
              <Pause size={17} /> Duraklat
            </button>
          ) : (
            <button className="btn primary" onClick={start}>
              <Play size={17} />
              {phase === "paused" ? "Devam et" : "Başlat"}
            </button>
          )}
          <button className="btn" onClick={reset} aria-label="Sıfırla">
            <RotateCcw size={16} /> Sıfırla
          </button>
        </div>

        {phase === "done" && (
          <p className="focus-done">
            <Sparkles size={14} /> {preset} dakikalık oturum kaydedildi. Harika iş!
          </p>
        )}
      </GlassCard>

      <div className="grid-2">
        <GlassCard className="mini-card">
          <p className="eyebrow" style={{ marginBottom: 6 }}>Bugün</p>
          <p className="metric">
            {todayMinutes} <small>/ {goal} dk</small>
          </p>
          <div className="progress" style={{ margin: "9px 0 7px" }}>
            <span
              style={{ width: `${Math.min(100, (todayMinutes / goal) * 100)}%` }}
            />
          </div>
          <p className="muted">
            {todayMinutes >= goal
              ? "Günlük hedef tamam 🎉"
              : `${goal - todayMinutes} dk kaldı`}
          </p>
        </GlassCard>
        <GlassCard className="mini-card">
          <p className="eyebrow" style={{ marginBottom: 6 }}>Bu hafta</p>
          <p className="metric">{weekTotal} <small>dk</small></p>
          <p className="muted">{state.sessions.length} oturum</p>
        </GlassCard>
      </div>

      <GlassCard>
        <CardHead
          label="Son 7 gün"
          action={<span className="card-action">{weekTotal} dk</span>}
        />
        {weekTotal === 0 ? (
          <p className="muted week-empty">
            Bu hafta henüz oturum yok. İlk odak seansını başlat.
          </p>
        ) : (
          <div className="week-bars">
            {weekData.map((day) => (
              <div
                className={`week-bar ${day.isToday ? "today" : ""}`}
                key={day.key}
              >
                <em>{day.minutes > 0 ? day.minutes : ""}</em>
                <i
                  style={{ height: `${Math.max(4, (day.minutes / weekMax) * 100)}%` }}
                  title={`${day.minutes} dakika`}
                />
                <span>{day.label}</span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <GlassCard>
        <CardHead label="Oturum geçmişi" />
        {state.sessions.length === 0 ? (
          <p className="muted" style={{ margin: "4px 0" }}>
            Henüz oturum yok. İlk odak seansını başlat.
          </p>
        ) : (
          state.sessions.slice(0, 6).map((session) => (
            <div className="session-row" key={session.id}>
              <strong>{session.minutes} dk odak</strong>
              <span>
                {formatDateLabel(dayKey(new Date(session.at)))} ·{" "}
                {new Date(session.at).toLocaleTimeString("tr-TR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          ))
        )}
      </GlassCard>
    </>
  );
}
