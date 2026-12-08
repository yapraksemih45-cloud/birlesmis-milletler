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
  const { state, today, addTransaction, deleteTransaction, updateSettings } =
    useApp();
  const [open, setOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [budgetInput, setBudgetInput] = useState("");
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

  const budget = state.settings.budget;
  const budgetRatio = budget > 0 ? expense / budget : 0;
  const budgetLeft = budget - expense;
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = daysInMonth - now.getDate() + 1;
  const dailyAllowance = daysLeft > 0 ? budgetLeft / daysLeft : budgetLeft;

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

  const saveBudget = () => {
    const value = Number(budgetInput.replace(",", "."));
    updateSettings({
      budget: Number.isFinite(value) && value > 0 ? Math.round(value) : 0,
    });
    setBudgetOpen(false);
  };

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

      <GlassCard>
        <CardHead
          label="Aylık bütçe"
          action={
            <button
              className="card-action"
              onClick={() => {
                setBudgetInput(budget > 0 ? String(budget) : "");
                setBudgetOpen(true);
              }}
            >
              {budget > 0 ? "Düzenle" : "Belirle"}
            </button>
          }
        />
        {budget > 0 ? (
          <>
            <div className="kv" style={{ marginBottom: 7 }}>
              <span>
                {formatMoney(expense)} / {formatMoney(budget)}
              </span>
              <b>{Math.round(budgetRatio * 100)}%</b>
            </div>
            <div className={cx("progress", budgetRatio >= 1 && "over")}>
              <span style={{ width: `${Math.min(100, budgetRatio * 100)}%` }} />
            </div>
            <p className="muted" style={{ margin: "9px 0 0" }}>
              {budgetRatio >= 1
                ? `Bütçe aşıldı · ${formatMoney(Math.abs(budgetLeft))} fazla`
                : `${formatMoney(budgetLeft)} kaldı · günde ${formatMoney(
                    Math.max(0, dailyAllowance),
                  )} pay`}
            </p>
          </>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            Aylık gider hedefi belirle; kalan günlere göre günlük harcama payını
            gör.
          </p>
        )}
      </GlassCard>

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
        open={budgetOpen}
        onClose={() => setBudgetOpen(false)}
        title="Aylık bütçe"
        subtitle="Bu ay için toplam gider hedefin."
        footer={
          <>
            <button className="btn" onClick={() => setBudgetOpen(false)}>
              Vazgeç
            </button>
            <button className="btn primary" onClick={saveBudget}>
              Kaydet
            </button>
          </>
        }
      >
        <div className="form-stack">
          <div>
            <label className="label" htmlFor="budget-amount">
              Bütçe (₺)
            </label>
            <input
              id="budget-amount"
              className="field"
              inputMode="decimal"
              value={budgetInput}
              onChange={(event) => setBudgetInput(event.target.value)}
              placeholder="Örn. 15000"
            />
          </div>
          <p className="muted" style={{ margin: 0 }}>
            Boş bırakıp kaydedersen hedef kaldırılır.
          </p>
        </div>
      </Sheet>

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
