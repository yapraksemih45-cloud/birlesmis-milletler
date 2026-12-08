import { useState } from "react";
import {
  ChevronRight,
  Droplet,
  Flame,
  NotebookPen,
  Plus,
  Timer,
  Trash2,
} from "lucide-react";
import { useApp } from "../store";
import {
  CardHead,
  CountUp,
  EmptyState,
  GlassCard,
  Ring,
  Sheet,
  cx,
} from "../components/ui";
import {
  dayKey,
  formatMoney,
  lastDays,
  monthKey,
  streak,
  sum,
} from "../lib/utils";
import type { Habit, Tab } from "../types";

const HABIT_EMOJIS = [
  "✨", "💧", "📖", "🏃", "🧘", "🥗", "🛏️", "🎯",
  "💊", "🎸", "🧠", "☀️", "🚶", "🪥", "📝", "🚭",
];

export default function Home({ onNavigate }: { onNavigate: (tab: Tab) => void }) {
  const {
    state,
    today,
    setWater,
    toggleTask,
    toggleHabit,
    addHabit,
    updateHabit,
    deleteHabit,
  } = useApp();

  const [habitOpen, setHabitOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [habitName, setHabitName] = useState("");
  const [habitEmoji, setHabitEmoji] = useState("✨");

  const openTasks = state.tasks.filter((task) => !task.done);
  const doneTasks = state.tasks.length - openTasks.length;
  const todayMinutes = sum(
    state.sessions
      .filter((session) => dayKey(new Date(session.at)) === today)
      .map((session) => session.minutes),
  );
  const habitsDone = state.habits.filter((habit) =>
    habit.history.includes(today),
  ).length;
  const water = state.water[today] ?? 0;
  const days = lastDays(7);

  const monthTxs = state.transactions.filter((tx) =>
    tx.date.startsWith(monthKey()),
  );
  const income = sum(
    monthTxs.filter((tx) => tx.type === "income").map((tx) => tx.amount),
  );
  const expense = sum(
    monthTxs.filter((tx) => tx.type === "expense").map((tx) => tx.amount),
  );
  const net = income - expense;
  const latestNote = [...state.notes].sort((a, b) => b.updatedAt - a.updatedAt)[0];

  const focusGoal = state.settings.focusGoal || 120;
  const rhythm = days.map((day) => {
    const habitHits = state.habits.filter((habit) =>
      habit.history.includes(day.key),
    ).length;
    const habitRatio =
      state.habits.length > 0 ? habitHits / state.habits.length : 0;
    const minutes = sum(
      state.sessions
        .filter((session) => dayKey(new Date(session.at)) === day.key)
        .map((session) => session.minutes),
    );
    const focusRatio = Math.min(1, minutes / focusGoal);
    const waterRatio = Math.min(1, (state.water[day.key] ?? 0) / 8);
    return {
      ...day,
      minutes,
      score: habitRatio * 0.5 + focusRatio * 0.3 + waterRatio * 0.2,
    };
  });
  const rhythmAvg = Math.round((sum(rhythm.map((day) => day.score)) / 7) * 100);
  const bestDay = rhythm.reduce(
    (best, day) => (day.score > best.score ? day : best),
    rhythm[0],
  );

  const taskProgress =
    state.tasks.length > 0 ? doneTasks / state.tasks.length : 0;
  const habitProgress =
    state.habits.length > 0 ? habitsDone / state.habits.length : 0;
  const dayScore = (taskProgress + habitProgress) / 2;

  const openHabitEditor = (habit?: Habit) => {
    setEditing(habit ?? null);
    setHabitName(habit?.name ?? "");
    setHabitEmoji(habit?.emoji ?? "✨");
    setHabitOpen(true);
  };

  const saveHabit = () => {
    if (!habitName.trim()) return;
    if (editing) {
      updateHabit(editing.id, { name: habitName.trim(), emoji: habitEmoji });
    } else {
      addHabit(habitName, habitEmoji);
    }
    setHabitOpen(false);
  };

  const removeHabit = () => {
    if (!editing) return;
    deleteHabit(editing.id);
    setHabitOpen(false);
  };

  const liveHistory = editing
    ? (state.habits.find((habit) => habit.id === editing.id)?.history ?? [])
    : [];
  const heatDays = lastDays(30);
  const markCount = liveHistory.length;

  return (
    <>
      <GlassCard className="hero">
        <span className="hero-aura" aria-hidden="true" />
        <div className="hero-top">
          <div style={{ minWidth: 0 }}>
            <p className="eyebrow">Bugünün özeti</p>
            <h2>
              {dayScore >= 0.999
                ? "Bugün tamam! ✨"
                : dayScore > 0.5
                  ? "İyi gidiyorsun"
                  : "Bugünü yakala"}
            </h2>
            <p className="hero-note">
              {openTasks.length > 0
                ? `Sırada: ${openTasks[0].title}`
                : "Açık görev yok, harika."}
            </p>
          </div>
          <Ring value={dayScore} size={86} stroke={8}>
            <b>{Math.round(dayScore * 100)}%</b>
            <small>gün</small>
          </Ring>
        </div>
        <div className="hero-stats">
          <div className="stat">
            <b>
              <CountUp value={doneTasks} />/{state.tasks.length}
            </b>
            <span>Görev</span>
          </div>
          <div className="stat">
            <b>
              <CountUp value={todayMinutes} /> dk
            </b>
            <span>Odak</span>
          </div>
          <div className="stat">
            <b>
              <CountUp value={habitsDone} />/{state.habits.length}
            </b>
            <span>Alışkanlık</span>
          </div>
        </div>
      </GlassCard>

      <div className="quick-row">
        <button className="quick" onClick={() => onNavigate("tasks")}>
          <span className="quick-icon">
            <Plus size={17} />
          </span>
          Görev
        </button>
        <button className="quick" onClick={() => onNavigate("focus")}>
          <span className="quick-icon">
            <Timer size={17} />
          </span>
          Odak
        </button>
        <button className="quick" onClick={() => onNavigate("notes")}>
          <span className="quick-icon">
            <NotebookPen size={17} />
          </span>
          Not
        </button>
        <button
          className="quick"
          onClick={() => setWater(today, Math.min(16, water + 1))}
        >
          <span className="quick-icon">
            <Droplet size={17} />
          </span>
          Su +1
        </button>
      </div>

      <GlassCard>
        <CardHead
          label="Haftalık ritim"
          action={
            <span className="card-action" style={{ color: "var(--text-3)" }}>
              ort. {rhythmAvg}%
            </span>
          }
        />
        <div className="rhythm">
          {rhythm.map((day) => (
            <div
              className={cx("rhythm-day", day.isToday && "today")}
              key={day.key}
            >
              <div className="rhythm-track">
                <span
                  className="rhythm-fill"
                  style={{ height: `${Math.max(6, Math.round(day.score * 100))}%` }}
                />
              </div>
              <b className="rhythm-val">{Math.round(day.score * 100)}%</b>
              <span className="rhythm-label">{day.label}</span>
            </div>
          ))}
        </div>
        <p className="muted" style={{ margin: "10px 0 0" }}>
          Alışkanlık, odak ve su bir arada.{" "}
          {bestDay.score > 0
            ? `En güçlü gün: ${bestDay.label}.`
            : "İlk işaretlemeyle grafik canlanır."}
        </p>
      </GlassCard>

      <GlassCard>
        <CardHead
          label="Alışkanlıklar"
          action={
            <button className="card-action" onClick={() => openHabitEditor()}>
              <Plus size={13} /> Ekle
            </button>
          }
        />
        {state.habits.length === 0 ? (
          <EmptyState
            icon={<Flame size={20} />}
            title="Henüz alışkanlık yok"
            text="Küçük bir günlük rutin ekle ve seriyi başlat."
          />
        ) : (
          <div>
            {state.habits.map((habit) => {
              const habitStreak = streak(habit.history);
              const weekDone = days.filter((day) =>
                habit.history.includes(day.key),
              ).length;
              return (
                <div className="habit-item" key={habit.id}>
                  <div className="habit-row">
                    <button
                      className="habit-emoji"
                      onClick={() => openHabitEditor(habit)}
                      aria-label={`${habit.name} alışkanlığını düzenle`}
                    >
                      {habit.emoji}
                    </button>
                    <button
                      className="habit-info"
                      onClick={() => openHabitEditor(habit)}
                    >
                      <span className="habit-name">{habit.name}</span>
                      <span className="habit-meta">
                        <Flame size={10} />
                        {habitStreak > 0
                          ? `${habitStreak} günlük seri`
                          : "Bugün başla"}
                      </span>
                    </button>
                    <span className="habit-count">{weekDone}/7</span>
                  </div>
                  <div className="habit-week">
                    {days.map((day) => {
                      const done = habit.history.includes(day.key);
                      return (
                        <button
                          key={day.key}
                          className={cx(
                            "day-pill",
                            done && "done",
                            day.isToday && "today",
                          )}
                          onClick={() => toggleHabit(habit.id, day.key)}
                          aria-label={`${habit.name} · ${day.label}${done ? " tamam" : ""}`}
                          aria-pressed={done}
                        >
                          {day.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>

      <GlassCard>
        <CardHead
          label="Görevler"
          action={
            <button className="card-action" onClick={() => onNavigate("tasks")}>
              Tümü <ChevronRight size={13} />
            </button>
          }
        />
        {state.tasks.length === 0 ? (
          <EmptyState
            icon={<Plus size={20} />}
            title="Liste boş"
            text="Yapılacakları ekleyerek güne başla."
          />
        ) : (
          <div>
            {openTasks.slice(0, 4).map((task) => (
              <div className="row" key={task.id}>
                <button
                  className="check"
                  onClick={() => toggleTask(task.id)}
                  aria-label={`${task.title} tamamlandı olarak işaretle`}
                >
                  ✓
                </button>
                <div className="row-main">
                  <span className="row-title">{task.title}</span>
                </div>
                <span className={`prio ${task.priority}`} aria-hidden="true" />
              </div>
            ))}
            {openTasks.length === 0 && (
              <p className="muted" style={{ margin: "4px 0 0" }}>
                Açık görev yok. Bugünün listesi temiz.
              </p>
            )}
          </div>
        )}
      </GlassCard>

      <GlassCard>
        <CardHead
          label="Su takibi"
          action={
            <span className="card-action" style={{ color: "var(--text-3)" }}>
              {water}/8 bardak
            </span>
          }
        />
        <div className="water-row">
          {Array.from({ length: 8 }, (_, index) => (
            <button
              key={index}
              className={cx("water-drop", index < water && "full")}
              onClick={() => setWater(today, index + 1 === water ? index : index + 1)}
              aria-label={`${index + 1} bardak su`}
              aria-pressed={index < water}
            >
              <Droplet size={14} />
            </button>
          ))}
        </div>
        <p className="muted" style={{ margin: "10px 0 0" }}>
          Hedef 8 bardak · {Math.round((Math.min(water, 8) / 8) * 100)}% tamamlandı
        </p>
      </GlassCard>

      <div className="grid-2">
        <GlassCard className="mini-card">
          <CardHead label="Bu ay" />
          <p className={`money-amount ${net < 0 ? "negative" : ""}`} style={{ fontSize: 23 }}>
            {formatMoney(net)}
          </p>
          <p className="muted" style={{ margin: "5px 0 0" }}>
            {formatMoney(income)} gelir · {formatMoney(expense)} gider
          </p>
          <button
            className="card-action"
            style={{ marginTop: 10 }}
            onClick={() => onNavigate("finance")}
          >
            Finans <ChevronRight size={13} />
          </button>
        </GlassCard>

        <GlassCard className="mini-card">
          <CardHead label="Son not" />
          {latestNote ? (
            <button
              style={{ textAlign: "left", display: "block", width: "100%" }}
              onClick={() => onNavigate("notes")}
            >
              <strong className="mini-note-title">{latestNote.title}</strong>
              <p className="muted mini-note-body">{latestNote.body}</p>
            </button>
          ) : (
            <p className="muted">Henüz not yok.</p>
          )}
          <button
            className="card-action"
            style={{ marginTop: 10 }}
            onClick={() => onNavigate("notes")}
          >
            Notlar <ChevronRight size={13} />
          </button>
        </GlassCard>
      </div>

      <Sheet
        open={habitOpen}
        onClose={() => setHabitOpen(false)}
        title={editing ? "Alışkanlığı düzenle" : "Yeni alışkanlık"}
        subtitle="Serini küçük ama düzenli adımlarla büyüt."
        footer={
          <>
            {editing && (
              <button className="btn danger" onClick={removeHabit}>
                <Trash2 size={15} /> Sil
              </button>
            )}
            <button className="btn primary" onClick={saveHabit} disabled={!habitName.trim()}>
              {editing ? "Kaydet" : "Ekle"}
            </button>
          </>
        }
      >
        <div className="form-stack">
          <div>
            <label className="label" htmlFor="habit-name">
              Alışkanlık adı
            </label>
            <input
              id="habit-name"
              className="field"
              value={habitName}
              onChange={(event) => setHabitName(event.target.value)}
              placeholder="Örn. 20 sayfa kitap oku"
              maxLength={48}
            />
          </div>
          <div>
            <span className="label">Simge</span>
            <div className="emoji-grid">
              {HABIT_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  className={cx("emoji-option", habitEmoji === emoji && "active")}
                  onClick={() => setHabitEmoji(emoji)}
                  aria-label={`Simge ${emoji}`}
                  aria-pressed={habitEmoji === emoji}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
          {editing && (
            <div>
              <div className="heat-head">
                <span className="label">Son 30 gün</span>
                <span className="muted">{markCount} işaret</span>
              </div>
              <div className="heat">
                {heatDays.map((day) => {
                  const done = liveHistory.includes(day.key);
                  return (
                    <button
                      key={day.key}
                      className={cx(
                        "heat-cell",
                        done && "on",
                        day.isToday && "today",
                      )}
                      onClick={() => toggleHabit(editing.id, day.key)}
                      aria-label={`${day.date.toLocaleDateString("tr-TR", {
                        day: "numeric",
                        month: "long",
                      })}${done ? " tamam" : ""}`}
                      aria-pressed={done}
                    />
                  );
                })}
              </div>
              <p className="muted" style={{ margin: "8px 0 0" }}>
                Kareye dokunarak geçmişi işaretleyebilirsin.
              </p>
            </div>
          )}
        </div>
      </Sheet>
    </>
  );
}
