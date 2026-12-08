import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, Trash2, Wallet } from "lucide-react";
import { useApp } from "../store";
import {
  CardHead,
  EmptyState,
  GlassCard,
  Segmented,
  Sheet,
  cx,
} from "../components/ui";
import {
  formatDateLabel,
  formatMoney,
  monthKey,
  sum,
} from "../lib/utils";

const EXPENSE_CATEGORIES = [
  "Market",
  "Yemek",
  "Ulaşım",
  "Fatura",
  "Eğlence",
  "Sağlık",
  "Diğer",
];
const INCOME_CATEGORIES = ["Maaş", "Freelance", "Satış", "Diğer"];

export default function Finance() {
  const { state, today, addTransaction, deleteTransaction } = useApp();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Market");
  const [note, setNote] = useState("");

  const month = monthKey();
  const monthLabel = new Date().toLocaleDateString("tr-TR", {
    month: "long",
    year: "numeric",
  });

  const monthTxs = useMemo(
    () =>
      [...state.transactions]
        .filter((tx) => tx.date.startsWith(month))
        .sort((a, b) =>
          a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date),
        ),
    [state.transactions, month],
  );

  const income = sum(
    monthTxs.filter((tx) => tx.type === "income").map((tx) => tx.amount),
  );
  const expense = sum(
    monthTxs.filter((tx) => tx.type === "expense").map((tx) => tx.amount),
  );
  const net = income - expense;

  const categories = useMemo(() => {
    const totals = new Map<string, number>();
    monthTxs
      .filter((tx) => tx.type === "expense")
      .forEach((tx) => {
        totals.set(tx.category, (totals.get(tx.category) ?? 0) + tx.amount);
      });
    const list = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const max = list[0]?.[1] ?? 1;
    return list.map(([name, total]) => ({ name, total, ratio: total / max }));
  }, [monthTxs]);

  const switchType = (next: "income" | "expense") => {
    setType(next);
    setCategory(next === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
  };

  const save = () => {
    const value = Number(amount.replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) return;
    addTransaction({
      type,
      amount: value,
      category,
      note: note.trim(),
      date: today,
    });
    setAmount("");
    setNote("");
    setOpen(false);
  };

  const categoriesForType =
    type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <>
      <GlassCard>
        <CardHead label={`${monthLabel} · net`} />
        <p className={cx("money-amount", net < 0 && "negative")}>{formatMoney(net)}</p>
        <div className="money-split">
          <div>
            <b style={{ color: "var(--success)" }}>+{formatMoney(income)}</b>
            <span>GELİR</span>
          </div>
          <div>
            <b style={{ color: "var(--danger)" }}>−{formatMoney(expense)}</b>
            <span>GİDER</span>
          </div>
          <div>
            <b>{monthTxs.length}</b>
            <span>İŞLEM</span>
          </div>
        </div>
      </GlassCard>

      <button className="btn primary block" onClick={() => setOpen(true)}>
        <Plus size={17} /> İşlem ekle
      </button>

      {categories.length > 0 && (
        <GlassCard>
          <CardHead label="Bu ay gider dağılımı" />
          <div className="section-gap">
            {categories.map((item) => (
              <div key={item.name}>
                <div className="kv" style={{ marginBottom: 6 }}>
                  <span>{item.name}</span>
                  <b>{formatMoney(item.total)}</b>
                </div>
                <div className="progress">
                  <span style={{ width: `${Math.max(4, item.ratio * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      <GlassCard>
        <CardHead label="İşlemler" />
        {monthTxs.length === 0 ? (
          <EmptyState
            icon={<Wallet size={20} />}
            title="Bu ay işlem yok"
            text="Gelir ve giderlerini ekleyerek bütçeni takip et."
          />
        ) : (
          <div>
            {monthTxs.map((tx) => (
              <div className="row" key={tx.id}>
                <span className={cx("tx-icon", tx.type)}>
                  {tx.type === "income" ? (
                    <ArrowDownLeft size={16} />
                  ) : (
                    <ArrowUpRight size={16} />
                  )}
                </span>
                <div className="row-main">
                  <span className="row-title">
                    {tx.note || tx.category}
                  </span>
                  <span className="row-sub">
                    {tx.category} · {formatDateLabel(tx.date)}
                  </span>
                </div>
                <span className={cx("tx-amount", tx.type)}>
                  {tx.type === "income" ? "+" : "−"}
                  {formatMoney(tx.amount)}
                </span>
                <button
                  className="trash"
                  onClick={() => deleteTransaction(tx.id)}
                  aria-label="İşlemi sil"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Yeni işlem"
        subtitle="Gelir veya gider ekle, bütçen güncel kalsın."
        footer={
          <>
            <button className="btn" onClick={() => setOpen(false)}>
              Vazgeç
            </button>
            <button className="btn primary" onClick={save} disabled={!amount}>
              Kaydet
            </button>
          </>
        }
      >
        <div className="form-stack">
          <Segmented
            value={type}
            onChange={switchType}
            label="İşlem türü"
            options={[
              { value: "expense", label: "Gider" },
              { value: "income", label: "Gelir" },
            ]}
          />
          <div>
            <label className="label" htmlFor="amount">
              Tutar (₺)
            </label>
            <input
              id="amount"
              className="field"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0"
            />
          </div>
          <div>
            <span className="label">Kategori</span>
            <div className="chips">
              {categoriesForType.map((item) => (
                <button
                  key={item}
                  className={cx("chip", category === item && "active")}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="tx-note">
              Açıklama (isteğe bağlı)
            </label>
            <input
              id="tx-note"
              className="field"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Örn. Haftalık market"
              maxLength={80}
            />
          </div>
        </div>
      </Sheet>
    </>
  );
}
