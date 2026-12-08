import { useMemo, useState, type CSSProperties } from "react";
import { Pin, PinOff, Plus, Search, StickyNote, Trash2 } from "lucide-react";
import { useApp } from "../store";
import { EmptyState, GlassCard, Sheet } from "../components/ui";
import type { Note } from "../types";

const TINTS = ["#8b6bff", "#38d9ff", "#ff5cab", "#ffb057", "#34d399", "#a78bfa"];

export default function Notes() {
  const { state, addNote, updateNote, deleteNote, togglePin } = useApp();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [draftPinned, setDraftPinned] = useState(false);

  const notes = useMemo(() => {
    const search = query.trim().toLocaleLowerCase("tr");
    return [...state.notes]
      .filter(
        (note) =>
          !search ||
          note.title.toLocaleLowerCase("tr").includes(search) ||
          note.body.toLocaleLowerCase("tr").includes(search),
      )
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });
  }, [state.notes, query]);

  const openEditor = (note?: Note) => {
    setEditingId(note?.id ?? null);
    setDraftTitle(note?.title ?? "");
    setDraftBody(note?.body ?? "");
    setDraftPinned(note?.pinned ?? false);
    setOpen(true);
  };

  const save = () => {
    if (!draftTitle.trim() && !draftBody.trim()) {
      setOpen(false);
      return;
    }
    if (editingId) {
      updateNote(editingId, { title: draftTitle, body: draftBody });
      if (draftPinned !== state.notes.find((note) => note.id === editingId)?.pinned) {
        togglePin(editingId);
      }
    } else {
      addNote(draftTitle, draftBody);
    }
    setOpen(false);
  };

  const remove = () => {
    if (!editingId) return;
    deleteNote(editingId);
    setOpen(false);
  };

  return (
    <>
      <div className="search">
        <Search size={17} />
        <input
          className="field"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Notlarda ara"
          aria-label="Notlarda ara"
        />
      </div>

      <button className="btn primary block" onClick={() => openEditor()}>
        <Plus size={17} /> Yeni not
      </button>

      {notes.length === 0 ? (
        <GlassCard>
          <EmptyState
            icon={<StickyNote size={20} />}
            title={query ? "Sonuç yok" : "Henüz not yok"}
            text={
              query
                ? "Başka bir kelimeyle aramayı dene."
                : "Fikirlerini, planlarını ve küçük hatırlatmalarını buraya yaz."
            }
          />
        </GlassCard>
      ) : (
        <div className="notes-grid">
          {notes.map((note, index) => (
            <button
              key={note.id}
              className="note-card"
              style={{ "--tint": TINTS[index % TINTS.length] } as CSSProperties}
              onClick={() => openEditor(note)}
            >
              <h3>
                {note.pinned && <Pin size={12} className="note-pin" />}
                {note.title || "Başlıksız"}
              </h3>
              {note.body && <p>{note.body}</p>}
              <time>
                {new Date(note.updatedAt).toLocaleDateString("tr-TR", {
                  day: "numeric",
                  month: "short",
                })}
              </time>
            </button>
          ))}
        </div>
      )}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={editingId ? "Notu düzenle" : "Yeni not"}
        subtitle="Yazdıkların yalnızca bu cihazda saklanır."
        footer={
          <>
            {editingId && (
              <>
                <button
                  className="btn"
                  onClick={() => {
                    togglePin(editingId);
                    setDraftPinned((value) => !value);
                  }}
                  aria-label={draftPinned ? "Sabitlemeyi kaldır" : "Sabitle"}
                >
                  {draftPinned ? <PinOff size={15} /> : <Pin size={15} />}
                  {draftPinned ? "Sabit" : "Sabitle"}
                </button>
                <button className="btn danger" onClick={remove} aria-label="Notu sil">
                  <Trash2 size={15} />
                </button>
              </>
            )}
            <button className="btn primary" onClick={save}>
              Kaydet
            </button>
          </>
        }
      >
        <div className="form-stack">
          <input
            className="field"
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
            placeholder="Başlık"
            aria-label="Not başlığı"
            maxLength={80}
            style={{ fontSize: 18, fontWeight: 600 }}
          />
          <textarea
            className="field"
            value={draftBody}
            onChange={(event) => setDraftBody(event.target.value)}
            placeholder="Bir şeyler yaz…"
            aria-label="Not içeriği"
            style={{ minHeight: 220 }}
          />
        </div>
      </Sheet>
    </>
  );
}
