export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function dayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export interface DayInfo {
  key: string;
  date: Date;
  label: string;
  isToday: boolean;
}

export function lastDays(count: number): DayInfo[] {
  const today = dayKey();
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(new Date(), i - (count - 1));
    const key = dayKey(date);
    return {
      key,
      date,
      label: date.toLocaleDateString("tr-TR", { weekday: "short" }).slice(0, 3),
      isToday: key === today,
    };
  });
}

export function monthKey(date: Date = new Date()): string {
  return dayKey(date).slice(0, 7);
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

export function formatDateLabel(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const today = dayKey();
  if (key === today) return "Bugün";
  if (key === dayKey(addDays(new Date(), -1))) return "Dün";
  return date.toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
}

export function greeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 6) return "İyi geceler";
  if (h < 12) return "Günaydın";
  if (h < 18) return "İyi günler";
  return "İyi akşamlar";
}

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

export function streak(history: string[]): number {
  if (history.length === 0) return 0;
  const set = new Set(history);
  let count = 0;
  const start = set.has(dayKey()) ? new Date() : addDays(new Date(), -1);
  for (let i = 0; i < 400; i++) {
    const key = dayKey(addDays(start, -i));
    if (!set.has(key)) break;
    count++;
  }
  return count;
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
