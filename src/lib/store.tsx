import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CHAMPIONS, type Champion } from "../data/champions";
import * as api from "./sync";
import type { Outcome, Run, Snapshot } from "./sync";

export type SyncStatus = "off" | "connecting" | "saving" | "synced" | "offline";

const STATE_KEY = "once.snapshot.v1";
const ROOM_KEY = "once.room.v1";

const blank = (): Snapshot => ({ v: 1, runs: [], discarded: {}, resetAt: 0 });

function normalize(raw: unknown): Snapshot {
  if (!raw || typeof raw !== "object") return blank();
  const obj = raw as Partial<Snapshot>;
  const runs: Run[] = Array.isArray(obj.runs)
    ? obj.runs
        .filter(
          (r): r is Run =>
            !!r &&
            typeof r.championId === "string" &&
            typeof r.at === "number" &&
            (r.result === "win" || r.result === "loss" || r.result === null),
        )
        .map((r) => ({
          id: r.id ?? r.championId,
          championId: r.championId,
          result: r.result ?? null,
          at: r.at,
        }))
    : [];
  const discarded: Record<string, number> = {};
  if (obj.discarded && typeof obj.discarded === "object") {
    for (const [key, value] of Object.entries(obj.discarded)) {
      if (typeof value === "number") discarded[key] = value;
    }
  }
  return {
    v: 1,
    runs,
    discarded,
    resetAt: typeof obj.resetAt === "number" ? obj.resetAt : 0,
  };
}

function readSnapshot(): Snapshot {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return blank();
    return normalize(JSON.parse(raw));
  } catch {
    return blank();
  }
}

function readRoom(): string | null {
  try {
    const code = localStorage.getItem(ROOM_KEY);
    return code && /^[A-Z0-9]{6}$/.test(code) ? code : null;
  } catch {
    return null;
  }
}

/** İki cihazın verisini kayıpsız birleştirir. */
export function mergeSnapshots(a: Snapshot, b: Snapshot): Snapshot {
  const resetAt = Math.max(a.resetAt, b.resetAt);
  const discarded: Record<string, number> = { ...a.discarded };
  for (const [key, value] of Object.entries(b.discarded)) {
    discarded[key] = Math.max(value, discarded[key] ?? 0);
  }
  const map = new Map<string, Run>();
  for (const run of [...a.runs, ...b.runs]) {
    if (run.at <= resetAt) continue;
    if (run.at <= (discarded[run.championId] ?? 0)) continue;
    const current = map.get(run.championId);
    if (!current) {
      map.set(run.championId, run);
      continue;
    }
    const score = (r: Run) => (r.result ? 1e15 : 0) + r.at;
    if (score(run) > score(current)) map.set(run.championId, run);
  }
  return {
    v: 1,
    runs: [...map.values()].sort((x, y) => x.at - y.at),
    discarded,
    resetAt,
  };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export type Stats = {
  total: number;
  played: number;
  remaining: number;
  pending: number;
  wins: number;
  losses: number;
  decided: number;
  rate: number;
  streak: { type: "win" | "loss"; count: number } | null;
  lastDecided: Run[];
};

type StoreValue = {
  snapshot: Snapshot;
  championById: Map<string, Champion>;
  playedIds: Set<string>;
  remaining: Champion[];
  pendingRuns: Run[];
  stats: Stats;
  draw: () => Champion | null;
  setResult: (championId: string, result: Outcome) => void;
  discard: (championId: string) => void;
  resetAll: () => void;
  room: string | null;
  status: SyncStatus;
  createRoom: () => Promise<boolean>;
  joinRoom: (code: string) => Promise<boolean>;
  leaveRoom: () => void;
  syncNow: () => void;
  toast: string | null;
  notify: (message: string) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot>(readSnapshot);
  const [room, setRoom] = useState<string | null>(readRoom);
  const [status, setStatus] = useState<SyncStatus>(() =>
    readRoom() ? "connecting" : "off",
  );
  const [toast, setToast] = useState<string | null>(null);

  const snapshotRef = useRef(snapshot);
  const roomRef = useRef(room);
  const revRef = useRef(0);
  const toastTimer = useRef<number>();

  snapshotRef.current = snapshot;
  roomRef.current = room;

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const championById = useMemo(
    () => new Map(CHAMPIONS.map((champion) => [champion.id, champion])),
    [],
  );

  const playedIds = useMemo(
    () => new Set(snapshot.runs.map((run) => run.championId)),
    [snapshot.runs],
  );

  const remaining = useMemo(
    () => CHAMPIONS.filter((champion) => !playedIds.has(champion.id)),
    [playedIds],
  );

  const pendingRuns = useMemo(
    () =>
      snapshot.runs
        .filter((run) => !run.result)
        .sort((a, b) => b.at - a.at),
    [snapshot.runs],
  );

  const stats = useMemo<Stats>(() => {
    const decided = snapshot.runs.filter((run) => run.result);
    const wins = decided.filter((run) => run.result === "win").length;
    const losses = decided.length - wins;
    const sorted = [...decided].sort((a, b) => b.at - a.at);
    let streak: Stats["streak"] = null;
    if (sorted.length) {
      const type = sorted[0].result as "win" | "loss";
      let count = 0;
      for (const run of sorted) {
        if (run.result !== type) break;
        count += 1;
      }
      streak = { type, count };
    }
    return {
      total: CHAMPIONS.length,
      played: snapshot.runs.length,
      remaining: CHAMPIONS.length - snapshot.runs.length,
      pending: pendingRuns.length,
      wins,
      losses,
      decided: decided.length,
      rate: decided.length ? Math.round((wins / decided.length) * 100) : 0,
      streak,
      lastDecided: sorted.slice(0, 12),
    };
  }, [snapshot.runs, pendingRuns.length]);

  const update = useCallback((next: Snapshot) => {
    snapshotRef.current = next;
    setSnapshot(next);
  }, []);

  const push = useCallback(
    async (code: string) => {
      setStatus("saving");
      try {
        let rev = revRef.current;
        for (let attempt = 0; attempt < 4; attempt++) {
          const result = await api.putRoom(code, rev, snapshotRef.current);
          if (result.kind === "ok") {
            revRef.current = result.rev;
            setStatus("synced");
            return;
          }
          if (result.kind === "missing") {
            setStatus("offline");
            return;
          }
          revRef.current = result.rev;
          const merged = mergeSnapshots(snapshotRef.current, result.state);
          update(merged);
          rev = result.rev;
        }
        setStatus("synced");
      } catch {
        setStatus("offline");
      }
    },
    [update],
  );

  const pull = useCallback(
    async (code: string) => {
      try {
        const result = await api.getRoom(code);
        if (result.kind === "missing" || roomRef.current !== code) {
          setStatus("offline");
          return;
        }
        revRef.current = result.rev;
        const merged = mergeSnapshots(snapshotRef.current, result.state);
        if (!same(merged, snapshotRef.current)) update(merged);
        setStatus(same(merged, result.state) ? "synced" : "saving");
        if (!same(merged, result.state)) void push(code);
        else setStatus("synced");
      } catch {
        if (roomRef.current === code) setStatus("offline");
      }
    },
    [push, update],
  );

  // yerel kayıt + değişiklikleri gönder
  useEffect(() => {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(snapshot));
    } catch {
      /* kota dolmuş olabilir */
    }
    if (!room) return;
    const timer = window.setTimeout(() => void push(room), 700);
    return () => window.clearTimeout(timer);
  }, [snapshot, room, push]);

  // oda değişince bağlan
  useEffect(() => {
    if (room) {
      try {
        localStorage.setItem(ROOM_KEY, room);
      } catch {
        /* yoksay */
      }
      setStatus("connecting");
      void pull(room);
    } else {
      try {
        localStorage.removeItem(ROOM_KEY);
      } catch {
        /* yoksay */
      }
      setStatus("off");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room]);

  // diğer cihazdaki değişiklikleri yakala
  useEffect(() => {
    if (!room) return;
    const tick = () => {
      if (document.visibilityState === "visible") void pull(room);
    };
    const interval = window.setInterval(tick, 15000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, [room, pull]);

  const draw = useCallback((): Champion | null => {
    const pool = CHAMPIONS.filter(
      (champion) => !snapshotRef.current.runs.some((run) => run.championId === champion.id),
    );
    if (!pool.length) return null;
    const champion = pool[Math.floor(Math.random() * pool.length)];
    const run: Run = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${champion.id}-${Date.now()}`,
      championId: champion.id,
      result: null,
      at: Date.now(),
    };
    update({ ...snapshotRef.current, runs: [...snapshotRef.current.runs, run] });
    return champion;
  }, [update]);

  const setResult = useCallback(
    (championId: string, result: Outcome) => {
      update({
        ...snapshotRef.current,
        runs: snapshotRef.current.runs.map((run) =>
          run.championId === championId ? { ...run, result } : run,
        ),
      });
    },
    [update],
  );

  const discard = useCallback(
    (championId: string) => {
      const current = snapshotRef.current;
      update({
        ...current,
        runs: current.runs.filter((run) => run.championId !== championId),
        discarded: { ...current.discarded, [championId]: Date.now() },
      });
    },
    [update],
  );

  const resetAll = useCallback(() => {
    update({ v: 1, runs: [], discarded: {}, resetAt: Date.now() });
    notify("Kadro sıfırlandı — 173 şampiyon yeniden havuzda.");
  }, [notify, update]);

  const createRoom = useCallback(async () => {
    setStatus("connecting");
    try {
      const result = await api.createRoom(snapshotRef.current);
      revRef.current = result.rev;
      setRoom(result.code);
      setStatus("synced");
      return true;
    } catch {
      setStatus("offline");
      return false;
    }
  }, []);

  const joinRoom = useCallback(
    async (input: string) => {
      const code = input.trim().toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(code)) return false;
      setStatus("connecting");
      try {
        const result = await api.getRoom(code);
        if (result.kind === "missing") {
          setStatus("offline");
          return false;
        }
        revRef.current = result.rev;
        const merged = mergeSnapshots(snapshotRef.current, result.state);
        update(merged);
        setRoom(code);
        setStatus("synced");
        if (!same(merged, result.state)) {
          window.setTimeout(() => void push(code), 400);
        }
        return true;
      } catch {
        setStatus("offline");
        return false;
      }
    },
    [push, update],
  );

  const leaveRoom = useCallback(() => {
    setRoom(null);
    revRef.current = 0;
    notify("Ortak veri bağlantısı kesildi. Kayıtlar bu cihazda duruyor.");
  }, [notify]);

  const value = useMemo<StoreValue>(
    () => ({
      snapshot,
      championById,
      playedIds,
      remaining,
      pendingRuns,
      stats,
      draw,
      setResult,
      discard,
      resetAll,
      room,
      status,
      createRoom,
      joinRoom,
      leaveRoom,
      syncNow: () => {
        if (room) void pull(room);
      },
      toast,
      notify,
    }),
    [
      snapshot,
      championById,
      playedIds,
      remaining,
      pendingRuns,
      stats,
      draw,
      setResult,
      discard,
      resetAll,
      room,
      status,
      createRoom,
      joinRoom,
      leaveRoom,
      toast,
      notify,
      pull,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("StoreProvider bulunamadı");
  return value;
}
