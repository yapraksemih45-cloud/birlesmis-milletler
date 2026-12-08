import { useCallback, useEffect, useRef, useState } from "react";
import type { Champion } from "../data/champions";

type Target = { index: number; nonce: number };

export function Wheel({
  pool,
  target,
  spinning,
  onSpin,
  onDone,
}: {
  pool: Champion[];
  target: Target | null;
  spinning: boolean;
  onSpin: () => void;
  onDone: (index: number) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState(320);
  const poolRef = useRef(pool);
  const rotationRef = useRef(-Math.PI / 2);
  const highlightRef = useRef(-1);
  const rafRef = useRef(0);
  const doneRef = useRef(onDone);
  const [animating, setAnimating] = useState(false);

  poolRef.current = pool;
  doneRef.current = onDone;

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    const measure = () => setSize(Math.max(240, Math.round(node.clientWidth)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const draw = useCallback(
    (rotation: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixels = Math.round(size * dpr);
      if (canvas.width !== pixels || canvas.height !== pixels) {
        canvas.width = pixels;
        canvas.height = pixels;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const c = size / 2;
      const outer = c - 4;
      const rim = outer - 9;
      const disc = rim - 9;
      const list = poolRef.current;
      const n = list.length;

      // dış ışık
      const glow = ctx.createRadialGradient(c, c, disc * 0.4, c, c, outer);
      glow.addColorStop(0, "rgba(216,178,91,0)");
      glow.addColorStop(0.78, "rgba(216,178,91,0.06)");
      glow.addColorStop(1, "rgba(216,178,91,0.16)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(c, c, outer, 0, Math.PI * 2);
      ctx.fill();

      if (n > 0) {
        const step = (Math.PI * 2) / n;
        const base = ctx.createRadialGradient(c, c, disc * 0.25, c, c, disc);
        base.addColorStop(0, "#0a0e17");
        base.addColorStop(0.72, "#0b1019");
        base.addColorStop(1, "#111827");
        ctx.beginPath();
        ctx.arc(c, c, disc, 0, Math.PI * 2);
        ctx.fillStyle = base;
        ctx.fill();
        for (let i = 0; i < n; i++) {
          const start = rotation + i * step;
          const end = start + step + 0.0025;
          ctx.beginPath();
          ctx.moveTo(c, c);
          ctx.arc(c, c, disc, start, end);
          ctx.closePath();
          if (highlightRef.current === i) {
            const gold = ctx.createRadialGradient(c, c, disc * 0.2, c, c, disc);
            gold.addColorStop(0, "rgba(247,228,174,0.55)");
            gold.addColorStop(1, "rgba(216,178,91,0.16)");
            ctx.fillStyle = gold;
          } else {
            ctx.fillStyle =
              i % 2 === 0
                ? "rgba(216,178,91,0.24)"
                : "rgba(96,146,255,0.085)";
          }
          ctx.fill();
          if (n <= 84) {
            ctx.strokeStyle = "rgba(255,255,255,0.06)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        // merkeze doğru derinlik
        const shade = ctx.createRadialGradient(c, c, disc * 0.18, c, c, disc);
        shade.addColorStop(0, "rgba(5,7,12,0.82)");
        shade.addColorStop(0.55, "rgba(5,7,12,0.35)");
        shade.addColorStop(0.86, "rgba(5,7,12,0)");
        ctx.beginPath();
        ctx.arc(c, c, disc, 0, Math.PI * 2);
        ctx.fillStyle = shade;
        ctx.fill();

        // şampiyon adları (kalabalık değilse)
        if (n <= 30) {
          const fontSize = n > 20 ? 10 : n > 12 ? 11 : 12;
          for (let i = 0; i < n; i++) {
            const mid = rotation + (i + 0.5) * step;
            ctx.save();
            ctx.translate(c, c);
            ctx.rotate(mid);
            ctx.textAlign = "right";
            ctx.textBaseline = "middle";
            ctx.fillStyle =
              highlightRef.current === i
                ? "#f7e4ae"
                : "rgba(232,238,250,0.68)";
            ctx.font = `500 ${fontSize}px Sora, system-ui, sans-serif`;
            const label =
              list[i].name.length > 11
                ? `${list[i].name.slice(0, 10)}…`
                : list[i].name;
            ctx.fillText(label, disc - 16, 0);
            ctx.restore();
          }
        } else {
          // çok kalabalık: dış halkada ince çizgiler
          for (let i = 0; i < n; i += 1) {
            const angle = rotation + (i + 0.5) * step;
            const x = c + Math.cos(angle) * (rim + 2);
            const y = c + Math.sin(angle) * (rim + 2);
            ctx.beginPath();
            ctx.arc(x, y, 1.35, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(247,228,174,0.45)";
            ctx.fill();
          }
        }
      }

      // çemberler
      ctx.beginPath();
      ctx.arc(c, c, disc, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(216,178,91,0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();

      const rimGradient = ctx.createLinearGradient(0, 0, size, size);
      rimGradient.addColorStop(0, "rgba(247,228,174,0.85)");
      rimGradient.addColorStop(0.5, "rgba(216,178,91,0.35)");
      rimGradient.addColorStop(1, "rgba(127,210,255,0.6)");
      ctx.beginPath();
      ctx.arc(c, c, rim, 0, Math.PI * 2);
      ctx.strokeStyle = rimGradient;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(c, c, outer, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // göbek
      const hub = disc * 0.42;
      const hubGradient = ctx.createRadialGradient(
        c - hub * 0.3,
        c - hub * 0.4,
        hub * 0.1,
        c,
        c,
        hub,
      );
      hubGradient.addColorStop(0, "#121a2b");
      hubGradient.addColorStop(1, "#05070c");
      ctx.beginPath();
      ctx.arc(c, c, hub, 0, Math.PI * 2);
      ctx.fillStyle = hubGradient;
      ctx.fill();
      ctx.strokeStyle = "rgba(216,178,91,0.40)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(c, c, hub + 6, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.stroke();
    },
    [size],
  );

  useEffect(() => {
    draw(rotationRef.current);
  }, [draw, pool]);

  useEffect(() => {
    if (!target) return;
    const list = poolRef.current;
    const n = Math.max(1, list.length);
    const step = (Math.PI * 2) / n;
    const start = rotationRef.current;
    const mod = (x: number) => ((x % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const delta = mod(-Math.PI / 2 - (target.index + 0.5) * step - start);
    const turns = Math.PI * 2 * (5 + Math.random());
    const total = turns + delta;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? 550 : 4400;
    const from = start;
    const t0 = performance.now();

    highlightRef.current = -1;
    setAnimating(true);
    cancelAnimationFrame(rafRef.current);

    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 4.2);
      rotationRef.current = from + total * eased;
      draw(rotationRef.current);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        highlightRef.current = target.index;
        draw(rotationRef.current);
        setAnimating(false);
        doneRef.current(target.index);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, draw]);

  const busy = spinning || animating;

  return (
    <div className="wheel-stage" ref={wrapRef}>
      <div className={`wheel-halo${busy ? " is-busy" : ""}`} aria-hidden />
      <canvas
        ref={canvasRef}
        className={`wheel-canvas${busy ? " is-spinning" : ""}`}
        style={{ width: size, height: size }}
      />
      <div className="wheel-pointer" aria-hidden>
        <span />
      </div>
      <button
        type="button"
        className="wheel-center"
        onClick={onSpin}
        disabled={busy || pool.length === 0}
        aria-label="Çarkı çevir"
      >
        <span className="wheel-center-label">{busy ? "…" : "ÇEVİR"}</span>
        <span className="wheel-center-sub">
          {pool.length > 0 ? `${pool.length} kaldı` : "bitti"}
        </span>
      </button>
    </div>
  );
}
