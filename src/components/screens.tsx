import { useMemo, useState } from "react";
import {
  Check,
  Dices,
  RotateCcw,
  Search,
  Swords,
  Trophy,
  X,
} from "lucide-react";
import { CHAMPIONS, type Champion } from "../data/champions";
import { useStore } from "../lib/store";
import type { Run } from "../lib/sync";
import { Portrait, Ring, TAG_LABEL } from "./ui";
import { Wheel } from "./Wheel";

const dateLabel = (at: number) =>
  new Date(at).toLocaleDateString("tr-TR", { day: "2-digit", month: "short" });

function ResultBadge({ result }: { result: Run["result"] }) {
  if (result === "win")
    return (
      <span className="badge badge-win">
        <Check size={11} strokeWidth={3} /> Galibiyet
      </span>
    );
  if (result === "loss")
    return (
      <span className="badge badge-loss">
        <X size={11} strokeWidth={3} /> Mağlubiyet
      </span>
    );
  return <span className="badge badge-pending">Bekliyor</span>;
}

export function WheelScreen({
  onReveal,
}: {
  onReveal: (champion: Champion) => void;
}) {
  const {
    remaining,
    draw,
    stats,
    snapshot,
    setResult,
    discard,
    championById,
  } = useStore();
  const [target, setTarget] = useState<{ index: number; nonce: number } | null>(
    null,
  );
  const [frozen, setFrozen] = useState<Champion[] | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [picked, setPicked] = useState<Champion | null>(null);

  const pool = frozen ?? remaining;
  const progress = Math.round((stats.played / stats.total) * 1000) / 10;

  const spin = () => {
    if (spinning || !remaining.length) return;
    const currentPool = remaining;
    const champion = draw();
    if (!champion) return;
    const index = currentPool.findIndex((item) => item.id === champion.id);
    if (index < 0) return;
    setFrozen(currentPool);
    setPicked(champion);
    setSpinning(true);
    setTarget({ index, nonce: Date.now() });
  };

  const handleDone = () => {
    setSpinning(false);
    setFrozen(null);
    setTarget(null);
    if (picked) onReveal(picked);
    setPicked(null);
  };

  const pending = [...snapshot.runs].filter((run) => !run.result).reverse();

  return (
    <div className="view">
      <div className="section-head">
        <div>
          <span className="eyebrow">ÇARK</span>
          <h2>Sıradaki şampiyonun</h2>
        </div>
        <span className="section-note">her çeviriş bir şampiyonu kilitler</span>
      </div>

      <div className="wheel-layout">
        <section className="panel wheel-panel">
          <div className="wheel-panel-top">
            <div className="pool-count">
              <b>{remaining.length}</b>
              <span>havuzda</span>
            </div>
            <div className="pool-count pool-count-right">
              <b>{stats.played}</b>
              <span>oynandı</span>
            </div>
          </div>

          <Wheel
            pool={pool}
            target={target}
            spinning={spinning}
            onSpin={spin}
            onDone={handleDone}
          />

          <div className="wheel-panel-foot">
            <span className={`status-dot${remaining.length ? "" : " is-empty"}`} />
            {remaining.length ? (
              <p>
                {remaining.length} şampiyon kaldı. Çark seçer, sen sadece
                kazanıp kaybettiğini yazarsın.
              </p>
            ) : (
              <p>Kadro tamamlandı. Tüm şampiyonlarla bir kez oynadın.</p>
            )}
          </div>
        </section>

        <div className="wheel-side">
          <section className="panel progress-panel">
            <div className="progress-head">
              <span className="eyebrow">KADRO İLERLEMESİ</span>
              <span className="mono">{progress}%</span>
            </div>
            <div className="progress-value">
              <b>{stats.played}</b>
              <span>/ {stats.total}</span>
            </div>
            <div className="bar">
              <span
                style={{
                  width: stats.played
                    ? `${Math.max(1.6, Math.min(100, progress))}%`
                    : 0,
                }}
              />
            </div>
            <div className="progress-meta">
              <span>
                <i className="dot dot-win" /> {stats.wins} galibiyet
              </span>
              <span>
                <i className="dot dot-loss" /> {stats.losses} mağlubiyet
              </span>
            </div>
          </section>

          <section className="panel mini-stats">
            <div className="mini">
              <span className="eyebrow">GALİBİYET</span>
              <b>{stats.decided ? `${stats.rate}%` : "—"}</b>
              <small>{stats.decided} maç sonuçlandı</small>
            </div>
            <div className="mini">
              <span className="eyebrow">SERİ</span>
              <b>
                {stats.streak
                  ? `${stats.streak.count}${stats.streak.type === "win" ? "G" : "M"}`
                  : "—"}
              </b>
              <small>{stats.streak ? "son maçlar" : "henüz maç yok"}</small>
            </div>
          </section>

          <section className="panel pending-panel">
            <div className="panel-head">
              <span className="eyebrow">SONUÇ BEKLEYEN</span>
              <span className="count-pill">{pending.length}</span>
            </div>
            {pending.length === 0 ? (
              <p className="empty-line">
                Bekleyen maç yok. Çarkı çevir, sonucu sonra yazabilirsin.
              </p>
            ) : (
              <ul className="pending-list">
                {pending.slice(0, 4).map((run) => {
                  const champion = championById.get(run.championId);
                  if (!champion) return null;
                  return (
                    <li key={run.championId} className="pending-item">
                      <Portrait id={champion.id} name={champion.name} size={44} />
                      <div className="pending-info">
                        <strong>{champion.name}</strong>
                        <small>{dateLabel(run.at)} · sonuç yok</small>
                      </div>
                      <div className="pending-actions">
                        <button
                          className="icon-btn win"
                          onClick={() => setResult(champion.id, "win")}
                          aria-label={`${champion.name} galibiyet`}
                        >
                          <Check size={15} strokeWidth={3} />
                        </button>
                        <button
                          className="icon-btn loss"
                          onClick={() => setResult(champion.id, "loss")}
                          aria-label={`${champion.name} mağlubiyet`}
                        >
                          <X size={15} strokeWidth={3} />
                        </button>
                        <button
                          className="icon-btn ghost"
                          onClick={() => discard(champion.id)}
                          aria-label={`${champion.name} kaydını sil`}
                        >
                          <RotateCcw size={14} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="panel steps-panel">
            <div className="panel-head">
              <span className="eyebrow">KURAL</span>
              <span className="mono dim">tek sefer</span>
            </div>
            <ol className="steps">
              <li>
                <i>01</i>
                <div>
                  <strong>Çarkı çevir</strong>
                  <span>Çark, henüz oynamadığın şampiyonlardan birini seçer.</span>
                </div>
              </li>
              <li>
                <i>02</i>
                <div>
                  <strong>Maçı oyna, sonucu yaz</strong>
                  <span>Kazandım ya da kaybettim; oran buradan hesaplanır.</span>
                </div>
              </li>
              <li>
                <i>03</i>
                <div>
                  <strong>Bir daha aynı çar yok</strong>
                  <span>Oynanan şampiyon havuzdan çıkar, kadro tamamlanana kadar sürer.</span>
                </div>
              </li>
            </ol>
          </section>

          <section className="panel recent-panel">
            <div className="panel-head">
              <span className="eyebrow">SON SONUÇLAR</span>
              <Dices size={14} className="dim" />
            </div>
            {stats.lastDecided.length === 0 ? (
              <p className="empty-line">Henüz sonuç yazılmadı.</p>
            ) : (
              <ol className="recent-dots">
                {[...stats.lastDecided].reverse().map((run) => {
                  const champion = championById.get(run.championId);
                  return (
                    <li
                      key={run.championId}
                      className={run.result === "win" ? "is-win" : "is-loss"}
                      title={`${champion?.name ?? ""} · ${
                        run.result === "win" ? "Galibiyet" : "Mağlubiyet"
                      }`}
                    >
                      {run.result === "win" ? "G" : "M"}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

type Filter = "all" | "todo" | "win" | "loss" | "pending";

export function RosterScreen({
  onSelect,
}: {
  onSelect: (champion: Champion) => void;
}) {
  const { snapshot, stats } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const runMap = useMemo(
    () => new Map(snapshot.runs.map((run) => [run.championId, run])),
    [snapshot.runs],
  );

  const counts = useMemo(() => {
    let win = 0;
    let loss = 0;
    let pending = 0;
    for (const run of snapshot.runs) {
      if (run.result === "win") win += 1;
      else if (run.result === "loss") loss += 1;
      else pending += 1;
    }
    return {
      all: CHAMPIONS.length,
      todo: CHAMPIONS.length - snapshot.runs.length,
      win,
      loss,
      pending,
    };
  }, [snapshot.runs]);

  const list = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    return CHAMPIONS.filter((champion) => {
      if (q && !`${champion.name} ${champion.title}`.toLocaleLowerCase("tr").includes(q))
        return false;
      const run = runMap.get(champion.id);
      if (filter === "todo") return !run;
      if (filter === "pending") return run && !run.result;
      if (filter === "win") return run?.result === "win";
      if (filter === "loss") return run?.result === "loss";
      return true;
    });
  }, [query, filter, runMap]);

  const filters: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "Tümü", count: counts.all },
    { key: "todo", label: "Oynanmayan", count: counts.todo },
    { key: "win", label: "Galibiyet", count: counts.win },
    { key: "loss", label: "Mağlubiyet", count: counts.loss },
    { key: "pending", label: "Bekleyen", count: counts.pending },
  ];

  return (
    <div className="view">
      <div className="section-head">
        <div>
          <span className="eyebrow">KADRO</span>
          <h2>173 şampiyon, 173 maç</h2>
        </div>
        <span className="section-note">her isim yalnızca bir kez</span>
      </div>

      <div className="roster-toolbar panel">
        <label className="search">
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Şampiyon ara…"
            aria-label="Şampiyon ara"
          />
        </label>
        <div className="filter-row" role="tablist" aria-label="Kadro filtresi">
          {filters.map((item) => (
            <button
              key={item.key}
              role="tab"
              aria-selected={filter === item.key}
              className={`chip${filter === item.key ? " is-on" : ""}`}
              onClick={() => setFilter(item.key)}
            >
              {item.label}
              <small>{item.count}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="roster-summary">
        <span className="mono">{list.length} kayıt</span>
        <span className="dim">
          {stats.played} oynandı · {stats.remaining} kaldı
        </span>
      </div>

      <div className="champ-grid">
        {list.map((champion) => {
          const run = runMap.get(champion.id);
          return (
            <button
              key={champion.id}
              className={`champ-card${
                run
                  ? run.result === "win"
                    ? " is-win"
                    : run.result === "loss"
                      ? " is-loss"
                      : " is-pending"
                  : ""
              }`}
              onClick={() => onSelect(champion)}
              aria-label={`${champion.name} — ${
                run
                  ? run.result === "win"
                    ? "galibiyet"
                    : run.result === "loss"
                      ? "mağlubiyet"
                      : "bekliyor"
                  : "oynanmadı"
              }`}
            >
              <Portrait id={champion.id} name={champion.name} size={64} />
              <span className="champ-name">{champion.name}</span>
              <span className="champ-tag">
                {TAG_LABEL[champion.tags[0]] ?? champion.tags[0]}
              </span>
              {run?.result === "win" && <i className="flag win">G</i>}
              {run?.result === "loss" && <i className="flag loss">M</i>}
              {run && !run.result && <i className="flag pending">•</i>}
            </button>
          );
        })}
      </div>

      {list.length === 0 && (
        <div className="empty-state panel">
          <Search size={20} />
          <p>Bu filtrede şampiyon yok.</p>
          <button className="link-btn" onClick={() => { setQuery(""); setFilter("all"); }}>
            Filtreleri temizle
          </button>
        </div>
      )}
    </div>
  );
}

export function StatsScreen({ onSelect }: { onSelect: (champion: Champion) => void }) {
  const {
    snapshot,
    stats,
    championById,
    setResult,
    discard,
    resetAll,
  } = useStore();
  const [confirming, setConfirming] = useState(false);

  const roles = useMemo(() => {
    const map = new Map<string, { played: number; decided: number; wins: number }>();
    for (const run of snapshot.runs) {
      const champion = championById.get(run.championId);
      if (!champion) continue;
      const tag = champion.tags[0] ?? "Diğer";
      const entry = map.get(tag) ?? { played: 0, decided: 0, wins: 0 };
      entry.played += 1;
      if (run.result) {
        entry.decided += 1;
        if (run.result === "win") entry.wins += 1;
      }
      map.set(tag, entry);
    }
    return [...map.entries()]
      .map(([tag, value]) => ({
        tag,
        ...value,
        rate: value.decided ? Math.round((value.wins / value.decided) * 100) : 0,
      }))
      .sort((a, b) => b.played - a.played);
  }, [snapshot.runs, championById]);

  const history = useMemo(() => [...snapshot.runs].reverse(), [snapshot.runs]);

  return (
    <div className="view">
      <div className="section-head">
        <div>
          <span className="eyebrow">İSTATİSTİK</span>
          <h2>Kazanma oranın</h2>
        </div>
        <span className="section-note">yalnızca sonuçlanan maçlar sayılır</span>
      </div>

      <div className="stats-layout">
        <section className="panel rate-panel">
          <Ring
            value={stats.rate}
            size={204}
            stroke={13}
            label={`Kazanma oranı ${stats.rate}%`}
            caption={`${stats.wins}G · ${stats.losses}M`}
          />
          <div className="rate-copy">
            <span className="eyebrow">GENEL</span>
            <h3>
              {stats.decided
                ? `${stats.wins} galibiyet, ${stats.losses} mağlubiyet`
                : "Henüz sonuç yok"}
            </h3>
            <p>
              {stats.decided
                ? `${stats.decided} maç sonuçlandı, ${stats.pending} maç sonuç bekliyor.`
                : "İlk çarkı çevir, ilk sonucu yaz. Oran burada oluşacak."}
            </p>
            <div className="rate-facts">
              <div>
                <b>{stats.remaining}</b>
                <span>kalan şampiyon</span>
              </div>
              <div>
                <b>{stats.played}</b>
                <span>oynanan</span>
              </div>
              <div>
                <b>
                  {stats.streak
                    ? `${stats.streak.count}${stats.streak.type === "win" ? "G" : "M"}`
                    : "—"}
                </b>
                <span>seri</span>
              </div>
            </div>
          </div>
        </section>

        <section className="panel roles-panel">
          <div className="panel-head">
            <span className="eyebrow">ROLLERE GÖRE</span>
            <Swords size={14} className="dim" />
          </div>
          {roles.length === 0 ? (
            <p className="empty-line">Rol dağılımı için önce maç oyna.</p>
          ) : (
            <ul className="role-list">
              {roles.map((role) => (
                <li key={role.tag}>
                  <div className="role-row">
                    <span>{TAG_LABEL[role.tag] ?? role.tag}</span>
                    <small>
                      {role.played} maç ·{" "}
                      {role.decided ? `${role.rate}%` : "—"}
                    </small>
                  </div>
                  <div className="bar bar-sm">
                    <span
                      style={{
                        width: role.decided
                          ? `${Math.max(2, role.rate)}%`
                          : 0,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel history-panel">
        <div className="panel-head">
          <span className="eyebrow">MAÇ GEÇMİŞİ</span>
          <span className="count-pill">{history.length}</span>
        </div>
        {history.length === 0 ? (
          <div className="empty-state">
            <Trophy size={20} />
            <p>Henüz maç yok. Çarktan başla.</p>
          </div>
        ) : (
          <ul className="history-list">
            {history.map((run) => {
              const champion = championById.get(run.championId);
              if (!champion) return null;
              return (
                <li key={run.championId} className="history-item">
                  <button
                    className="history-main"
                    onClick={() => onSelect(champion)}
                  >
                    <Portrait id={champion.id} name={champion.name} size={40} />
                    <div>
                      <strong>{champion.name}</strong>
                      <small>{dateLabel(run.at)}</small>
                    </div>
                  </button>
                  <div className="history-actions">
                    <ResultBadge result={run.result} />
                    <button
                      className="icon-btn win"
                      onClick={() => setResult(champion.id, "win")}
                      aria-label={`${champion.name} galibiyet yap`}
                    >
                      <Check size={14} strokeWidth={3} />
                    </button>
                    <button
                      className="icon-btn loss"
                      onClick={() => setResult(champion.id, "loss")}
                      aria-label={`${champion.name} mağlubiyet yap`}
                    >
                      <X size={14} strokeWidth={3} />
                    </button>
                    <button
                      className="icon-btn ghost"
                      onClick={() => discard(champion.id)}
                      aria-label={`${champion.name} kaydını sil`}
                    >
                      <RotateCcw size={13} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="panel danger-panel">
        <div>
          <span className="eyebrow">SIFIRLA</span>
          <h3>Tüm kadroyu baştan başlat</h3>
          <p>
            173 şampiyon yeniden havuza döner, tüm sonuçlar ve istatistikler
            silinir. Bu işlem geri alınamaz.
          </p>
        </div>
        {confirming ? (
          <div className="confirm-row">
            <button className="btn btn-ghost" onClick={() => setConfirming(false)}>
              Vazgeç
            </button>
            <button
              className="btn btn-danger"
              onClick={() => {
                resetAll();
                setConfirming(false);
              }}
            >
              Evet, sıfırla
            </button>
          </div>
        ) : (
          <button className="btn btn-ghost" onClick={() => setConfirming(true)}>
            <RotateCcw size={15} /> Sıfırla
          </button>
        )}
      </section>
    </div>
  );
}
