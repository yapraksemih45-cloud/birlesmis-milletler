export type Outcome = "win" | "loss" | null;

export type Run = {
  id: string;
  championId: string;
  result: Outcome;
  at: number;
};

export type Snapshot = {
  v: 1;
  runs: Run[];
  discarded: Record<string, number>;
  resetAt: number;
};

export type PutResult =
  | { kind: "ok"; rev: number }
  | { kind: "conflict"; rev: number; state: Snapshot }
  | { kind: "missing" };

export type GetResult =
  | { kind: "ok"; rev: number; state: Snapshot }
  | { kind: "missing" };

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  if (res.status === 404) return { kind: "missing" } as T;
  if (!res.ok && res.status !== 409) {
    throw new Error(`api_${res.status}`);
  }
  return (await res.json()) as T;
}

export async function createRoom(
  state: Snapshot,
): Promise<{ code: string; rev: number }> {
  const data = await request<{ code: string; rev: number }>("/api/room", {
    method: "POST",
    body: JSON.stringify({ state }),
  });
  return data;
}

export async function getRoom(code: string): Promise<GetResult> {
  const data = await request<{
    kind?: string;
    rev?: number;
    state?: Snapshot;
  }>(`/api/room/${code}`, { method: "GET" });
  if (!data || (data as { kind?: string }).kind === "missing" || !data.state) {
    return { kind: "missing" };
  }
  return { kind: "ok", rev: data.rev ?? 0, state: data.state };
}

export async function putRoom(
  code: string,
  rev: number,
  state: Snapshot,
): Promise<PutResult> {
  const res = await fetch(`/api/room/${code}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ rev, state }),
  });
  if (res.status === 404) return { kind: "missing" };
  if (res.status === 409) {
    const data = (await res.json()) as { rev: number; state: Snapshot };
    return { kind: "conflict", rev: data.rev, state: data.state };
  }
  if (!res.ok) throw new Error(`api_${res.status}`);
  const data = (await res.json()) as { rev: number };
  return { kind: "ok", rev: data.rev };
}
