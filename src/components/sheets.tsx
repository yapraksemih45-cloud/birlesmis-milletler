import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Loader2,
  RotateCcw,
  Sparkles,
  Unlink,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import type { Champion } from "../data/champions";
import { useStore, type SyncStatus } from "../lib/store";
import { Portrait, Sheet, TagChips } from "./ui";

export function RevealSheet({
  champion,
  open,
  onClose,
  onPick,
  onDiscard,
}: {
  champion: Champion | null;
  open: boolean;
  onClose: () => void;
  onPick: (result: "win" | "loss") => void;
  onDiscard: () => void;
}) {
  if (!champion) return null;
  return (
    <Sheet open={open} onClose={onClose} label="Çarkın seçtiği şampiyon">
      <div className="reveal">
        <span className="eyebrow reveal-eyebrow">
          <Sparkles size={13} /> ÇARK SEÇTİ
        </span>
        <div className="reveal-portrait">
          <span className="reveal-rays" aria-hidden />
          <Portrait id={champion.id} name={champion.name} size={164} />
        </div>
        <h2 className="reveal-name">{champion.name}</h2>
        <p className="reveal-title">{champion.title}</p>
        <TagChips tags={champion.tags} />
        <p className="reveal-note">
          Bu şampiyon artık havuzdan çıktı. Maç sonucunu yaz.
        </p>
        <div className="reveal-actions">
          <button className="btn btn-win" onClick={() => onPick("win")}>
            <Check size={17} strokeWidth={3} /> Kazandım
          </button>
          <button className="btn btn-loss" onClick={() => onPick("loss")}>
            <X size={17} strokeWidth={3} /> Kaybettim
          </button>
        </div>
        <div className="reveal-links">
          <button className="link-btn" onClick={onClose}>
            Sonra karar ver
          </button>
          <button className="link-btn muted" onClick={onDiscard}>
            <RotateCcw size={12} /> Havuza geri at
          </button>
        </div>
      </div>
    </Sheet>
  );
}

export function ChampionSheet({
  champion,
  open,
  onClose,
}: {
  champion: Champion | null;
  open: boolean;
  onClose: () => void;
}) {
  const { snapshot, setResult, discard, notify } = useStore();
  if (!champion) return null;
  const run = snapshot.runs.find((item) => item.championId === champion.id);

  return (
    <Sheet open={open} onClose={onClose} label={`${champion.name} kaydı`}>
      <div className="champion-sheet">
        <div className="champion-head">
          <Portrait id={champion.id} name={champion.name} size={92} />
          <div>
            <span className="eyebrow">
              {run
                ? run.result === "win"
                  ? "GALİBİYET"
                  : run.result === "loss"
                    ? "MAĞLUBİYET"
                    : "SONUÇ BEKLİYOR"
                : "OYNANMADI"}
            </span>
            <h2>{champion.name}</h2>
            <p className="reveal-title">{champion.title}</p>
            <TagChips tags={champion.tags} />
          </div>
        </div>

        {run ? (
          <>
            <p className="sheet-copy">
              {new Date(run.at).toLocaleDateString("tr-TR", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}{" "}
              tarihinde çarktan çıktı. Sonucu istediğin an değiştirebilirsin.
            </p>
            <div className="reveal-actions">
              <button
                className={`btn btn-win${run.result === "win" ? " is-active" : ""}`}
                onClick={() => {
                  setResult(champion.id, "win");
                  notify(`${champion.name} galibiyet olarak işaretlendi.`);
                }}
              >
                <Check size={17} strokeWidth={3} /> Kazandım
              </button>
              <button
                className={`btn btn-loss${run.result === "loss" ? " is-active" : ""}`}
                onClick={() => {
                  setResult(champion.id, "loss");
                  notify(`${champion.name} mağlubiyet olarak işaretlendi.`);
                }}
              >
                <X size={17} strokeWidth={3} /> Kaybettim
              </button>
            </div>
            <button
              className="btn btn-ghost btn-block"
              onClick={() => {
                discard(champion.id);
                notify(`${champion.name} havuza geri döndü.`);
                onClose();
              }}
            >
              <RotateCcw size={15} /> Kaydı sil, havuza geri at
            </button>
          </>
        ) : (
          <>
            <p className="sheet-copy">
              Bu şampiyon henüz çarktan çıkmadı. Çark onu seçmeden
              oynayamazsın — kural tek: her şampiyon bir kez.
            </p>
            <button className="btn btn-ghost btn-block" onClick={onClose}>
              Kapat
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}

const STATUS_TEXT: Record<SyncStatus, string> = {
  off: "Ortak veri kapalı",
  connecting: "Bağlanıyor…",
  saving: "Kaydediliyor…",
  synced: "Eşitlendi",
  offline: "Bağlantı yok",
};

export function SyncChipStatus({ status }: { status: SyncStatus }) {
  const Icon =
    status === "saving" || status === "connecting"
      ? Loader2
      : status === "offline"
        ? WifiOff
        : Wifi;
  return (
    <span className={`sync-state sync-${status}`}>
      <Icon
        size={14}
        className={
          status === "saving" || status === "connecting" ? "spin" : undefined
        }
      />
      {STATUS_TEXT[status]}
    </span>
  );
}

export function SyncSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    room,
    status,
    createRoom,
    joinRoom,
    leaveRoom,
    syncNow,
    notify,
  } = useStore();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      setCode("");
      setCopied(false);
    }
  }, [open]);

  const handleCreate = async () => {
    setBusy(true);
    const ok = await createRoom();
    setBusy(false);
    notify(
      ok
        ? "Ortak kod oluşturuldu. Telefonunda da aynı kodu gir."
        : "Ortak veri şu an kurulamadı. Sonra tekrar dene.",
    );
  };

  const handleJoin = async () => {
    setBusy(true);
    const ok = await joinRoom(code);
    setBusy(false);
    if (ok) {
      notify("Ortak veriye bağlandın. Kayıtlar eşitlendi.");
      onClose();
    } else {
      notify("Kod bulunamadı. Altı haneli kodu kontrol et.");
    }
  };

  const copyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      notify(`Kodun: ${room}`);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} label="Ortak veri">
      <div className="sync-sheet">
        <span className="eyebrow">ORTAK VERİ</span>
        <h2 className="sheet-title">Telefon ve bilgisayar, aynı kadro</h2>
        <p className="sheet-copy">
          Kayıtlar bu cihazda tutulur. Ortak kod oluşturup diğer cihazda aynı
          kodu girersen iki cihaz da aynı kadroyu görür ve değişiklikler anında
          eşitlenir. Hesap gerekmez.
        </p>

        <div className="sync-status-row">
          <SyncChipStatus status={status} />
          {room && (
            <button className="link-btn" onClick={syncNow}>
              Şimdi eşitle
            </button>
          )}
        </div>

        {room ? (
          <>
            <button className="code-card" onClick={copyCode} aria-label="Kodu kopyala">
              <span className="eyebrow">ORTAK KOD</span>
              <strong>{room}</strong>
              <span className="code-copy">
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "Kopyalandı" : "Kopyala"}
              </span>
            </button>
            <ul className="sync-tips">
              <li>Diğer cihazda bu siteyi aç, “Kodla bağlan”a bu kodu gir.</li>
              <li>Kodu bilen herkes kadroyu görebilir ve düzenleyebilir.</li>
              <li>Bağlantı kopsa bile kayıtlar cihazında kalır.</li>
            </ul>
            <button className="btn btn-ghost btn-block" onClick={leaveRoom}>
              <Unlink size={15} /> Bağlantıyı kes
            </button>
          </>
        ) : (
          <>
            <button
              className="btn btn-gold btn-block"
              onClick={handleCreate}
              disabled={busy}
            >
              {busy ? <Loader2 size={16} className="spin" /> : <Wifi size={16} />}
              Ortak kod oluştur
            </button>

            <div className="or-line">
              <span>veya mevcut koda bağlan</span>
            </div>

            <div className="join-row">
              <input
                className="code-input"
                value={code}
                maxLength={6}
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                placeholder="ABC123"
                aria-label="Ortak kod"
                onChange={(event) =>
                  setCode(
                    event.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, "")
                      .slice(0, 6),
                  )
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter" && code.length === 6) void handleJoin();
                }}
              />
              <button
                className="btn btn-ghost"
                onClick={handleJoin}
                disabled={busy || code.length !== 6}
              >
                {busy ? <Loader2 size={15} className="spin" /> : "Bağlan"}
              </button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}
