import { useEffect, useRef } from "react";

// Ширина одной «колонки» сугроба в пикселях
const STEP = 4;

type Flake = {
  x: number;
  y: number;
  r: number;
  v: number;
  phase: number;
  sway: number;
  /** упадёт ли снежинка на первый встреченный элемент */
  sticky: boolean;
};
type Crumb = { x: number; y: number; vx: number; vy: number; r: number; life: number };
type Surface = { key: string; rect: DOMRect; max: number; heap: Float32Array };

/**
 * Падающий снег, который копится на элементах с атрибутом data-snow.
 * data-snow — постоянный ключ сугроба, data-snow-max — его высота в пикселях.
 */
export default function Snow({ dark }: { dark: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null),
    night = useRef(dark);
  night.current = dark;

  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!,
      heaps = new Map<string, Float32Array>();
    let width = 0,
      height = 0,
      flakes: Flake[] = [],
      crumbs: Crumb[] = [],
      elements: HTMLElement[] = [],
      scanned = 0,
      last = performance.now(),
      frame = 0;

    const spawn = (y = -10): Flake => {
      const r = 1 + Math.random() ** 2 * 2.8;
      return {
        x: Math.random() * width,
        y,
        r,
        v: 22 + r * 13 + Math.random() * 12,
        phase: Math.random() * Math.PI * 2,
        sway: 8 + Math.random() * 18,
        sticky: Math.random() < 0.45,
      };
    };

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = document.documentElement.clientWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(130, Math.max(45, width / 10)));
      while (flakes.length < count) flakes.push(spawn(Math.random() * height));
      flakes.length = count;
    }

    // Форма сугроба: к краям сходит на нет, сверху неровный
    const capacity = (i: number, w: number, max: number) => {
      const x = i * STEP,
        edge = Math.max(0, Math.min(1, (Math.min(x, w - x) - 4) / 22));
      return (
        max *
        Math.sqrt(edge) *
        (0.76 + 0.16 * Math.sin(i * 0.23) + 0.08 * Math.sin(i * 0.71 + 2))
      );
    };

    function deposit(s: Surface, x: number, amount: number) {
      const center = Math.round((x - s.rect.left) / STEP);
      for (let k = -4; k <= 4; k++) {
        const i = center + k;
        if (i < 0 || i >= s.heap.length) continue;
        const cap = capacity(i, s.rect.width, s.max);
        s.heap[i] = Math.min(cap, s.heap[i] + amount * Math.exp(-(k * k) / 6));
      }
    }

    function surfaces(now: number): Surface[] {
      if (now - scanned > 300 || elements.some((e) => !e.isConnected)) {
        elements = [...document.querySelectorAll<HTMLElement>("[data-snow]")];
        scanned = now;
      }
      const result: Surface[] = [];
      for (const el of elements) {
        const rect = el.getBoundingClientRect();
        if (rect.width < 30 || rect.bottom < 0 || rect.top > height + 20)
          continue;
        const key = el.dataset.snow!,
          length = Math.ceil(rect.width / STEP) + 1;
        let heap = heaps.get(key);
        if (!heap || heap.length !== length) {
          const old = heap;
          heap = new Float32Array(length);
          if (old)
            for (let i = 0; i < length; i++)
              heap[i] = old[Math.floor((i / length) * old.length)];
          heaps.set(key, heap);
        }
        result.push({ key, rect, heap, max: Number(el.dataset.snowMax || 8) });
      }
      return result;
    }

    function drawHeap({ rect, heap }: Surface) {
      if (!heap.some((h) => h > 0.6)) return;
      const top = rect.top,
        x = (i: number) => rect.left + Math.min(i * STEP, rect.width);
      const ridge = () => {
        for (let i = 1; i < heap.length - 1; i++)
          ctx.quadraticCurveTo(
            x(i),
            top - heap[i],
            (x(i) + x(i + 1)) / 2,
            top - (heap[i] + heap[i + 1]) / 2,
          );
      };
      // рисуем только там, где снег уже есть
      let from = 0,
        to = heap.length - 1;
      while (from < to && heap[from] < 0.3) from++;
      while (to > from && heap[to] < 0.3) to--;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x(from) - STEP, top - 40, x(to) - x(from) + STEP * 2, 48);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(x(0), top + 1);
      ridge();
      ctx.lineTo(x(heap.length - 1), top + 1);
      for (let i = heap.length - 2; i >= 0; i--)
        ctx.lineTo(x(i), top + Math.min(2.5, heap[i] * 0.35));
      ctx.closePath();
      const fill = ctx.createLinearGradient(0, top - 10, 0, top + 3);
      fill.addColorStop(0, "#ffffff");
      fill.addColorStop(1, night.current ? "#c5d5fb" : "#dbe7ff");
      ctx.fillStyle = fill;
      ctx.shadowColor = night.current ? "#0006" : "#3c64b438";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1.5;
      ctx.fill();
      ctx.shadowColor = "transparent";
      if (!night.current) {
        ctx.beginPath();
        ctx.moveTo(x(0), top);
        ridge();
        ctx.lineTo(x(heap.length - 1), top);
        ctx.strokeStyle = "#86a5e670";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawFlake(f: Flake, x: number, time: number) {
      ctx.globalAlpha = 0.45 + f.r / 8;
      if (f.r < 2.8) {
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      const turn = f.phase + time / 2600;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = turn + (i * Math.PI) / 3,
          dx = Math.cos(a) * f.r * 1.7,
          dy = Math.sin(a) * f.r * 1.7;
        ctx.moveTo(x - dx, f.y - dy);
        ctx.lineTo(x + dx, f.y + dy);
      }
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    let visible: Surface[] = [];
    function tick(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, width, height);
      visible = surfaces(now);

      // Нижнее меню перекрывает контент — сугробы под ним не показываем.
      // На компьютере меню стоит в шапке, там снег на нём не нужен
      const bottom = (s: Surface) => s.rect.bottom >= height - 2,
        nav = visible.find((s) => s.key === "nav" && bottom(s)),
        floor = nav ? nav.rect.top : height;
      const open = visible.filter((s) =>
        s.key === "nav" ? s === nav : s.rect.top < floor - 2,
      );

      // Мягкая «пороша», чтобы снег копился равномерно на всех элементах
      for (const s of open)
        if (Math.random() < dt * (s.rect.width / 100))
          deposit(s, s.rect.left + Math.random() * s.rect.width, 0.45);

      const color = night.current ? "#eef3ff" : "#86a8f2";
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineCap = "round";
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i],
          prev = f.y;
        f.y += f.v * dt;
        const x = f.x + Math.sin(now / 1400 + f.phase) * f.sway;
        let landed = false;
        if (f.sticky)
          for (const s of open) {
            const col = Math.round((x - s.rect.left) / STEP);
            if (col < 0 || col >= s.heap.length) continue;
            const surface = s.rect.top - s.heap[col];
            if (prev <= surface && f.y >= surface) {
              deposit(s, x, f.r * 0.4);
              landed = true;
              break;
            }
          }
        if (landed || f.y > height + 10) flakes[i] = spawn();
        else drawFlake(f, x, now);
      }

      ctx.globalAlpha = 1;
      for (const s of open) drawHeap(s);

      ctx.fillStyle = color;
      crumbs = crumbs.filter((c) => c.life > 0 && c.y < height);
      for (const c of crumbs) {
        c.vy += 320 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.life -= dt;
        ctx.globalAlpha = Math.min(1, c.life * 2);
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(tick);
    }

    // Касание верхнего края элемента стряхивает снег
    function shake(e: PointerEvent) {
      for (const s of visible) {
        const { left, right, top } = s.rect;
        if (
          e.clientX < left ||
          e.clientX > right ||
          e.clientY < top - 16 ||
          e.clientY > top + 30
        )
          continue;
        const center = Math.round((e.clientX - left) / STEP);
        for (let i = center - 14; i <= center + 14; i++) {
          const h = s.heap[i];
          if (!h || h < 1) continue;
          if (i % 2 === 0)
            crumbs.push({
              x: left + i * STEP,
              y: top - h / 2,
              vx: (i - center) * 4 + (Math.random() - 0.5) * 30,
              vy: -30 - Math.random() * 60,
              r: 1 + Math.random() * 2,
              life: 0.6 + Math.random() * 0.5,
            });
          s.heap[i] = h * Math.min(1, Math.abs(i - center) / 16);
        }
      }
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", shake, { passive: true });
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", shake);
    };
  }, []);

  return <canvas ref={ref} className="snow" aria-hidden />;
}
