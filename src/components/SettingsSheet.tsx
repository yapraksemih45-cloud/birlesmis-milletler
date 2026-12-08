import { useRef, useState } from "react";
import {
  Check,
  Download,
  Smartphone,
  Trash2,
  Upload,
} from "lucide-react";
import { ACCENTS, useApp } from "../store";
import { Sheet, Segmented, cx } from "./ui";
import { dayKey } from "../lib/utils";
import type { AppState, ThemeMode } from "../types";

export default function SettingsSheet({
  open,
  onClose,
  canInstall,
  onInstall,
}: {
  open: boolean;
  onClose: () => void;
  canInstall: boolean;
  onInstall: () => void;
}) {
  const { state, updateSettings, replaceState, resetAll } = useApp();
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `prism-yedek-${dayKey()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage("Yedek indirildi.");
  };

  const importData = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppState;
      if (
        parsed?.version !== 1 ||
        !Array.isArray(parsed.tasks) ||
        !Array.isArray(parsed.habits) ||
        !Array.isArray(parsed.notes)
      ) {
        throw new Error("invalid");
      }
      replaceState({
        ...parsed,
        settings: { ...state.settings, ...parsed.settings },
      });
      setMessage("Yedek geri yüklendi.");
    } catch {
      setMessage("Dosya okunamadı. Geçerli bir Prism yedeği seç.");
    }
  };

  const confirmReset = () => {
    if (
      window.confirm(
        "Tüm görevler, alışkanlıklar, notlar ve işlemler silinecek. Emin misin?",
      )
    ) {
      resetAll();
      setMessage("Tüm veriler sıfırlandı.");
    }
  };

  const stats = [
    { label: "Görev", value: state.tasks.length },
    { label: "Alışkanlık", value: state.habits.length },
    { label: "Not", value: state.notes.length },
    { label: "İşlem", value: state.transactions.length },
  ];

  return (
    <Sheet
      open={open}
      onClose={() => {
        setMessage("");
        onClose();
      }}
      title="Ayarlar"
      subtitle="Prism'i kendine göre ayarla."
    >
      <div className="settings-block">
        <label className="label" htmlFor="profile-name" style={{ marginLeft: 0 }}>
          Adın
        </label>
        <input
          id="profile-name"
          className="field"
          value={state.settings.name}
          onChange={(event) => updateSettings({ name: event.target.value })}
          placeholder="Ana ekranda seni selamlayalım"
          maxLength={24}
        />
      </div>

      <div className="settings-block">
        <span className="label" style={{ marginLeft: 0 }}>
          Görünüm
        </span>
        <Segmented<ThemeMode>
          value={state.settings.theme}
          onChange={(theme) => updateSettings({ theme })}
          label="Tema"
          options={[
            { value: "auto", label: "Oto" },
            { value: "light", label: "Açık" },
            { value: "dark", label: "Koyu" },
          ]}
        />
        <span className="label" style={{ margin: "6px 0 0" }}>
          Vurgu rengi
        </span>
        <div className="swatches">
          {ACCENTS.map((accent) => (
            <button
              key={accent.id}
              className={cx(
                "swatch",
                accent.id,
                state.settings.accent === accent.id && "active",
              )}
              onClick={() => updateSettings({ accent: accent.id })}
              aria-label={accent.label}
              aria-pressed={state.settings.accent === accent.id}
            >
              {state.settings.accent === accent.id && <Check size={16} />}
            </button>
          ))}
        </div>
      </div>

      <div className="settings-block">
        <span className="label" style={{ marginLeft: 0 }}>
          Hedefler
        </span>
        <div className="goal-row">
          <label htmlFor="focus-goal">Günlük odak (dk)</label>
          <input
            id="focus-goal"
            className="field"
            inputMode="numeric"
            value={state.settings.focusGoal || ""}
            placeholder="120"
            onChange={(event) =>
              updateSettings({
                focusGoal: Math.min(
                  600,
                  Number(event.target.value.replace(/\D/g, "")) || 0,
                ),
              })
            }
          />
        </div>
        <div className="goal-row">
          <label htmlFor="monthly-budget">Aylık bütçe (₺)</label>
          <input
            id="monthly-budget"
            className="field"
            inputMode="numeric"
            value={state.settings.budget || ""}
            placeholder="0"
            onChange={(event) =>
              updateSettings({
                budget: Math.min(
                  10000000,
                  Number(event.target.value.replace(/\D/g, "")) || 0,
                ),
              })
            }
          />
        </div>
        <p className="muted" style={{ margin: "8px 0 0" }}>
          Boş bırakırsan bu hedefler kapalı kalır.
        </p>
      </div>

      <div className="settings-block">
        <div className="settings-row">
          <div>
            <strong>Ana ekrana ekle</strong>
            <p>
              {canInstall
                ? "Prism'i uygulama gibi tam ekran kullan."
                : "Safari'de Paylaş simgesine dokun, ardından “Ana Ekrana Ekle”yi seç."}
            </p>
          </div>
          <Smartphone size={20} style={{ color: "var(--text-3)", flex: "0 0 auto" }} />
        </div>
        {canInstall && (
          <button className="btn primary block" onClick={onInstall}>
            <Smartphone size={16} /> Prism'i yükle
          </button>
        )}
      </div>

      <div className="settings-block">
        <div className="settings-row">
          <div>
            <strong>Verilerin</strong>
            <p>
              {stats.map((stat) => `${stat.value} ${stat.label.toLocaleLowerCase("tr")}`).join(" · ")}
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn small" onClick={exportData}>
            <Download size={14} /> Yedek al
          </button>
          <button className="btn small" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> Geri yükle
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => {
              void importData(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>
        <p className="muted" style={{ margin: 0 }}>
          Tüm veriler yalnızca bu cihazın tarayıcısında saklanır. Sunucuya
          gönderilmez.
        </p>
      </div>

      <div className="settings-block">
        <button className="btn danger block" onClick={confirmReset}>
          <Trash2 size={15} /> Tüm verileri sıfırla
        </button>
        <p className="muted" style={{ margin: 0 }}>
          Prism 1.0 · Liquid glass kişisel panel
        </p>
      </div>

      {message && <p className="toast-inline">{message}</p>}
    </Sheet>
  );
}
