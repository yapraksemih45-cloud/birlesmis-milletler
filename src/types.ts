export type Priority = "low" | "normal" | "high";
export type Tab = "home" | "tasks" | "focus" | "notes" | "finance";
export type ThemeMode = "auto" | "light" | "dark";
export type Accent = "aurora" | "sunset" | "mint" | "rose";

export interface Task {
  id: string;
  title: string;
  done: boolean;
  priority: Priority;
  createdAt: number;
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  history: string[];
}

export interface Note {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  updatedAt: number;
}

export interface Transaction {
  id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  note: string;
  date: string;
  createdAt: number;
}

export interface FocusSession {
  id: string;
  minutes: number;
  at: number;
}

export interface Settings {
  name: string;
  theme: ThemeMode;
  accent: Accent;
  focusGoal: number;
  budget: number;
}

export interface AppState {
  version: 1;
  settings: Settings;
  tasks: Task[];
  habits: Habit[];
  notes: Note[];
  transactions: Transaction[];
  sessions: FocusSession[];
  water: Record<string, number>;
}
