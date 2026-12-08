import { useState, type FormEvent } from "react";
import { ListChecks, Plus, Trash2 } from "lucide-react";
import { useApp } from "../store";
import {
  CardHead,
  EmptyState,
  GlassCard,
  Segmented,
  cx,
} from "../components/ui";
import type { Priority } from "../types";

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "low", label: "Düşük" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "Yüksek" },
];

type Filter = "open" | "all" | "done";

export default function Tasks() {
  const {
    state,
    addTask,
    toggleTask,
    deleteTask,
    cyclePriority,
    clearCompleted,
  } = useApp();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("normal");
  const [filter, setFilter] = useState<Filter>("open");

  const done = state.tasks.filter((task) => task.done).length;
  const total = state.tasks.length;
  const visible = state.tasks.filter((task) =>
    filter === "open" ? !task.done : filter === "done" ? task.done : true,
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    addTask(title, priority);
    setTitle("");
  };

  return (
    <>
      <GlassCard>
        <CardHead label={`${done}/${total} tamamlandı`} />
        <form onSubmit={submit} className="form-stack">
          <div className="composer">
            <input
              className="field"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ne yapılacak?"
              aria-label="Yeni görev"
              maxLength={120}
            />
            <button
              className="icon-btn"
              type="submit"
              aria-label="Görevi ekle"
              disabled={!title.trim()}
              style={{ opacity: title.trim() ? 1 : 0.4 }}
            >
              <Plus size={20} />
            </button>
          </div>
          <div className="chips">
            {PRIORITIES.map((option) => (
              <button
                key={option.value}
                type="button"
                className={cx("chip", priority === option.value && "active")}
                onClick={() => setPriority(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </form>
        <div className="progress" style={{ marginTop: 16 }}>
          <span style={{ width: `${total > 0 ? (done / total) * 100 : 0}%` }} />
        </div>
      </GlassCard>

      <Segmented
        value={filter}
        onChange={setFilter}
        label="Görev filtresi"
        options={[
          { value: "open", label: "Açık" },
          { value: "all", label: "Tümü" },
          { value: "done", label: "Bitti" },
        ]}
      />

      <GlassCard>
        <CardHead
          label={
            filter === "open" ? "Açık görevler" : filter === "done" ? "Tamamlananlar" : "Tüm görevler"
          }
          action={
            done > 0 && filter !== "done" ? (
              <button className="card-action" onClick={clearCompleted}>
                Temizle
              </button>
            ) : undefined
          }
        />
        {visible.length === 0 ? (
          <EmptyState
            icon={<ListChecks size={20} />}
            title={filter === "done" ? "Henüz tamamlanan yok" : "Görev yok"}
            text={
              filter === "done"
                ? "İlk görevini tamamladığında burada görünecek."
                : "Yukarıdaki alandan yeni bir görev ekle."
            }
          />
        ) : (
          <div>
            {visible.map((task) => (
              <div className={cx("row", task.done && "done")} key={task.id}>
                <button
                  className={cx("check", task.done && "done")}
                  onClick={() => toggleTask(task.id)}
                  aria-label={task.done ? "Geri al" : "Tamamlandı işaretle"}
                  aria-pressed={task.done}
                >
                  ✓
                </button>
                <div className="row-main">
                  <span className="row-title">{task.title}</span>
                  <span className="row-sub">
                    {PRIORITIES.find((item) => item.value === task.priority)?.label}{" "}
                    öncelik
                  </span>
                </div>
                <button
                  className={`prio ${task.priority}`}
                  onClick={() => cyclePriority(task.id)}
                  aria-label="Önceliği değiştir"
                  title="Önceliği değiştir"
                />
                <button
                  className="trash"
                  onClick={() => deleteTask(task.id)}
                  aria-label={`${task.title} görevini sil`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </>
  );
}
