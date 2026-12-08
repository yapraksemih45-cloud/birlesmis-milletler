import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  Accent,
  AppState,
  FocusSession,
  Habit,
  Note,
  Priority,
  Settings,
  Task,
  Transaction,
} from "./types";
import { addDays, dayKey, uid } from "./lib/utils";

const STORAGE_KEY = "prism.state.v1";

const defaultSettings: Settings = {
  name: "",
  theme: "auto",
  accent: "aurora",
  focusGoal: 120,
  budget: 0,
};

export const ACCENTS: { id: Accent; label: string }[] = [
  { id: "aurora", label: "Aurora" },
  { id: "sunset", label: "Gün batımı" },
  { id: "mint", label: "Nane" },
  { id: "rose", label: "Gül" },
];

function createInitialState(): AppState {
  const ago = (days: number) => dayKey(addDays(new Date(), -days));
  return {
    version: 1,
    settings: { ...defaultSettings },
    tasks: [
      {
        id: uid(),
        title: "Sabah rutinini tamamla",
        done: false,
        priority: "high",
        createdAt: Date.now(),
      },
      {
        id: uid(),
        title: "Prism'i iPhone ana ekranına ekle",
        done: false,
        priority: "normal",
        createdAt: Date.now(),
      },
      {
        id: uid(),
        title: "10 dakika yürüyüş",
        done: true,
        priority: "low",
        createdAt: Date.now(),
      },
    ],
    habits: [
      { id: uid(), name: "Su iç", emoji: "💧", history: [ago(3), ago(2), ago(1)] },
      { id: uid(), name: "Kitap oku", emoji: "📖", history: [ago(1)] },
      { id: uid(), name: "Egzersiz", emoji: "🏃", history: [ago(4), ago(2)] },
    ],
    notes: [
      {
        id: uid(),
        title: "Prism'e hoş geldin",
        body:
          "Burası senin kişisel panelin. Görevlerini ekle, alışkanlıklarını işaretle, odaklan ve notlarını tut. Her şey yalnızca bu cihazda saklanır; internete gitmez.",
        pinned: true,
        updatedAt: Date.now(),
      },
    ],
    transactions: [],
    sessions: [],
    water: {},
  };
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || parsed.version !== 1) return createInitialState();
    return {
      ...createInitialState(),
      ...parsed,
      settings: { ...defaultSettings, ...(parsed.settings ?? {}) },
      tasks: parsed.tasks ?? [],
      habits: parsed.habits ?? [],
      notes: parsed.notes ?? [],
      transactions: parsed.transactions ?? [],
      sessions: parsed.sessions ?? [],
      water: parsed.water ?? {},
    };
  } catch {
    return createInitialState();
  }
}

interface AppContextValue {
  state: AppState;
  today: string;
  addTask: (title: string, priority?: Priority) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  cyclePriority: (id: string) => void;
  clearCompleted: () => void;
  toggleHabit: (id: string, key: string) => void;
  addHabit: (name: string, emoji: string) => void;
  updateHabit: (id: string, patch: Partial<Pick<Habit, "name" | "emoji">>) => void;
  deleteHabit: (id: string) => void;
  addNote: (title: string, body: string) => void;
  updateNote: (id: string, patch: Partial<Pick<Note, "title" | "body">>) => void;
  deleteNote: (id: string) => void;
  togglePin: (id: string) => void;
  logSession: (minutes: number) => void;
  addTransaction: (tx: Omit<Transaction, "id" | "createdAt">) => void;
  deleteTransaction: (id: string) => void;
  setWater: (key: string, value: number) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  replaceState: (next: AppState) => void;
  resetAll: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const priorityOrder: Priority[] = ["low", "normal", "high"];

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage may be unavailable or full */
    }
  }, [state]);

  const patch = useCallback((updater: (prev: AppState) => AppState) => {
    setState(updater);
  }, []);

  const addTask = useCallback(
    (title: string, priority: Priority = "normal") => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const task: Task = {
        id: uid(),
        title: trimmed,
        done: false,
        priority,
        createdAt: Date.now(),
      };
      patch((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
    },
    [patch],
  );

  const toggleTask = useCallback(
    (id: string) => {
      patch((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === id ? { ...task, done: !task.done } : task,
        ),
      }));
    },
    [patch],
  );

  const deleteTask = useCallback(
    (id: string) => {
      patch((prev) => ({ ...prev, tasks: prev.tasks.filter((task) => task.id !== id) }));
    },
    [patch],
  );

  const cyclePriority = useCallback(
    (id: string) => {
      patch((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === id
            ? {
                ...task,
                priority:
                  priorityOrder[
                    (priorityOrder.indexOf(task.priority) + 1) % priorityOrder.length
                  ],
              }
            : task,
        ),
      }));
    },
    [patch],
  );

  const clearCompleted = useCallback(() => {
    patch((prev) => ({ ...prev, tasks: prev.tasks.filter((task) => !task.done) }));
  }, [patch]);

  const toggleHabit = useCallback(
    (id: string, key: string) => {
      patch((prev) => ({
        ...prev,
        habits: prev.habits.map((habit) => {
          if (habit.id !== id) return habit;
          const has = habit.history.includes(key);
          return {
            ...habit,
            history: has
              ? habit.history.filter((day) => day !== key)
              : [...habit.history, key],
          };
        }),
      }));
    },
    [patch],
  );

  const addHabit = useCallback(
    (name: string, emoji: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const habit: Habit = { id: uid(), name: trimmed, emoji, history: [] };
      patch((prev) => ({ ...prev, habits: [...prev.habits, habit] }));
    },
    [patch],
  );

  const updateHabit = useCallback(
    (id: string, updates: Partial<Pick<Habit, "name" | "emoji">>) => {
      patch((prev) => ({
        ...prev,
        habits: prev.habits.map((habit) =>
          habit.id === id ? { ...habit, ...updates } : habit,
        ),
      }));
    },
    [patch],
  );

  const deleteHabit = useCallback(
    (id: string) => {
      patch((prev) => ({
        ...prev,
        habits: prev.habits.filter((habit) => habit.id !== id),
      }));
    },
    [patch],
  );

  const addNote = useCallback(
    (title: string, body: string) => {
      const note: Note = {
        id: uid(),
        title: title.trim() || "Başlıksız",
        body,
        pinned: false,
        updatedAt: Date.now(),
      };
      patch((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
    },
    [patch],
  );

  const updateNote = useCallback(
    (id: string, updates: Partial<Pick<Note, "title" | "body">>) => {
      patch((prev) => ({
        ...prev,
        notes: prev.notes.map((note) =>
          note.id === id
            ? { ...note, ...updates, updatedAt: Date.now() }
            : note,
        ),
      }));
    },
    [patch],
  );

  const deleteNote = useCallback(
    (id: string) => {
      patch((prev) => ({ ...prev, notes: prev.notes.filter((note) => note.id !== id) }));
    },
    [patch],
  );

  const togglePin = useCallback(
    (id: string) => {
      patch((prev) => ({
        ...prev,
        notes: prev.notes.map((note) =>
          note.id === id ? { ...note, pinned: !note.pinned } : note,
        ),
      }));
    },
    [patch],
  );

  const logSession = useCallback(
    (minutes: number) => {
      const session: FocusSession = { id: uid(), minutes, at: Date.now() };
      patch((prev) => ({ ...prev, sessions: [session, ...prev.sessions] }));
    },
    [patch],
  );

  const addTransaction = useCallback(
    (tx: Omit<Transaction, "id" | "createdAt">) => {
      if (!Number.isFinite(tx.amount) || tx.amount <= 0) return;
      const transaction: Transaction = {
        ...tx,
        id: uid(),
        createdAt: Date.now(),
      };
      patch((prev) => ({
        ...prev,
        transactions: [transaction, ...prev.transactions],
      }));
    },
    [patch],
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      patch((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((tx) => tx.id !== id),
      }));
    },
    [patch],
  );

  const setWater = useCallback(
    (key: string, value: number) => {
      patch((prev) => ({
        ...prev,
        water: { ...prev.water, [key]: Math.max(0, Math.min(16, value)) },
      }));
    },
    [patch],
  );

  const updateSettings = useCallback(
    (updates: Partial<Settings>) => {
      patch((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...updates },
      }));
    },
    [patch],
  );

  const replaceState = useCallback((next: AppState) => {
    setState(next);
  }, []);

  const resetAll = useCallback(() => {
    const fresh = createInitialState();
    setState(fresh);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      today: dayKey(),
      addTask,
      toggleTask,
      deleteTask,
      cyclePriority,
      clearCompleted,
      toggleHabit,
      addHabit,
      updateHabit,
      deleteHabit,
      addNote,
      updateNote,
      deleteNote,
      togglePin,
      logSession,
      addTransaction,
      deleteTransaction,
      setWater,
      updateSettings,
      replaceState,
      resetAll,
    }),
    [
      state,
      addTask,
      toggleTask,
      deleteTask,
      cyclePriority,
      clearCompleted,
      toggleHabit,
      addHabit,
      updateHabit,
      deleteHabit,
      addNote,
      updateNote,
      deleteNote,
      togglePin,
      logSession,
      addTransaction,
      deleteTransaction,
      setWater,
      updateSettings,
      replaceState,
      resetAll,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppProvider");
  return context;
}
