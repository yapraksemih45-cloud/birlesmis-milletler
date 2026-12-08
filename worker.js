// ONCE — ortak veri API'si (D1) + statik varlıklar
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_RE = /^[A-Z2-9]{6}$/;
const MAX_STATE = 700_000;

let schemaReady = false;

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extra,
    },
  });

async function ensureSchema(env) {
  if (schemaReady) return;
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS rooms (
       code TEXT PRIMARY KEY,
       rev INTEGER NOT NULL,
       state TEXT NOT NULL,
       updated_at INTEGER NOT NULL
     )`,
  ).run();
  schemaReady = true;
}

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

function sanitizeState(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const runs = Array.isArray(raw.runs) ? raw.runs : [];
  const cleanRuns = runs
    .filter(
      (r) =>
        r &&
        typeof r === "object" &&
        typeof r.championId === "string" &&
        r.championId.length < 40 &&
        (r.result === "win" || r.result === "loss" || r.result === null) &&
        typeof r.at === "number",
    )
    .slice(0, 400)
    .map((r) => ({
      id: String(r.id ?? r.championId).slice(0, 60),
      championId: r.championId,
      result: r.result,
      at: r.at,
    }));
  const discarded = {};
  if (raw.discarded && typeof raw.discarded === "object") {
    for (const [k, v] of Object.entries(raw.discarded)) {
      if (typeof v === "number" && k.length < 40) discarded[k] = v;
    }
  }
  return {
    v: 1,
    runs: cleanRuns,
    discarded,
    resetAt: typeof raw.resetAt === "number" ? raw.resetAt : 0,
  };
}

async function handleApi(request, env) {
  if (!env.DB) return json({ error: "storage_unavailable" }, 503);

  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean); // api, room, code

  try {
    await ensureSchema(env);

    if (parts[1] === "health") return json({ ok: true });

    if (parts[1] !== "room") return json({ error: "not_found" }, 404);

    // POST /api/room  → yeni ortak kod
    if (parts.length === 2 && request.method === "POST") {
      const raw = await request.text();
      let body = {};
      try {
        body = raw ? JSON.parse(raw) : {};
      } catch {
        return json({ error: "bad_json" }, 400);
      }
      const state = sanitizeState(body.state) ?? {
        v: 1,
        runs: [],
        discarded: {},
        resetAt: 0,
      };
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = randomCode();
        try {
          await env.DB.prepare(
            "INSERT INTO rooms (code, rev, state, updated_at) VALUES (?, 0, ?, ?)",
          )
            .bind(code, JSON.stringify(state), Date.now())
            .run();
          return json({ code, rev: 0, state });
        } catch {
          // kod çakıştı, yeniden dene
        }
      }
      return json({ error: "code_exhausted" }, 500);
    }

    const code = (parts[2] || "").toUpperCase();
    if (!CODE_RE.test(code)) return json({ error: "bad_code" }, 400);

    // GET /api/room/:code
    if (request.method === "GET") {
      const row = await env.DB.prepare(
        "SELECT rev, state FROM rooms WHERE code = ?",
      )
        .bind(code)
        .first();
      if (!row) return json({ error: "not_found" }, 404);
      return json({ code, rev: row.rev, state: JSON.parse(row.state) });
    }

    // PUT /api/room/:code
    if (request.method === "PUT") {
      const raw = await request.text();
      if (raw.length > MAX_STATE) return json({ error: "too_large" }, 413);
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return json({ error: "bad_json" }, 400);
      }
      const state = sanitizeState(body.state);
      if (!state) return json({ error: "bad_state" }, 400);
      if (typeof body.rev !== "number") return json({ error: "bad_rev" }, 400);

      const row = await env.DB.prepare(
        "SELECT rev, state FROM rooms WHERE code = ?",
      )
        .bind(code)
        .first();
      if (!row) return json({ error: "not_found" }, 404);

      if (row.rev !== body.rev) {
        return json({ code, rev: row.rev, state: JSON.parse(row.state) }, 409);
      }

      const nextRev = row.rev + 1;
      const result = await env.DB.prepare(
        "UPDATE rooms SET state = ?, rev = ?, updated_at = ? WHERE code = ? AND rev = ?",
      )
        .bind(JSON.stringify(state), nextRev, Date.now(), code, row.rev)
        .run();
      if (!result.meta || result.meta.changes === 0) {
        const fresh = await env.DB.prepare(
          "SELECT rev, state FROM rooms WHERE code = ?",
        )
          .bind(code)
          .first();
        if (!fresh) return json({ error: "not_found" }, 404);
        return json(
          { code, rev: fresh.rev, state: JSON.parse(fresh.state) },
          409,
        );
      }
      return json({ code, rev: nextRev });
    }

    return json({ error: "method_not_allowed" }, 405);
  } catch (err) {
    return json({ error: "server_error" }, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      return handleApi(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
