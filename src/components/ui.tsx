import {
  useEffect,
  useId,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

export const TAG_LABEL: Record<string, string> = {
  Fighter: "Savaşçı",
  Mage: "Büyücü",
  Assassin: "Suikastçı",
  Marksman: "Nişancı",
  Tank: "Tank",
  Support: "Destek",
};

export function Sheet({
  open,
  onClose,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(event) => event.stopPropagation()}
      >
        <span className="sheet-grip" aria-hidden />
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Portrait({
  id,
  name,
  size = 64,
  className = "",
}: {
  id: string;
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <img
      className={`portrait ${className}`}
      src={`/champions/${id}.png`}
      alt={name}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      draggable={false}
      style={{ "--s": `${size}px` } as CSSProperties}
    />
  );
}

export function TagChips({ tags }: { tags: string[] }) {
  return (
    <div className="tags">
      {tags.map((tag) => (
        <span className="tag" key={tag}>
          {TAG_LABEL[tag] ?? tag}
        </span>
      ))}
    </div>
  );
}

export function Ring({
  value,
  size = 190,
  stroke = 12,
  caption,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  caption?: string;
  label?: string;
}) {
  const gradientId = useId().replace(/:/g, "");
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (Math.min(100, Math.max(0, value)) / 100) * circumference;

  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `${value}%`}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f7e4ae" />
            <stop offset="48%" stopColor="#d8b25b" />
            <stop offset="100%" stopColor="#7fd2ff" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={stroke}
        />
        <circle
          className="ring-value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-center">
        <strong>
          {value}
          <span>%</span>
        </strong>
        {caption && <small>{caption}</small>}
      </div>
    </div>
  );
}

export function Toast({ message }: { message: string | null }) {
  return (
    <div className={`toast${message ? " is-on" : ""}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}
