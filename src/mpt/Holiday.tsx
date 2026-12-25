import { today } from "./model";

/** Гирлянда с мигающими лампочками */
export function Garland() {
  return (
    <div className="garland" aria-hidden>
      {Array.from({ length: 60 }, (_, i) => (
        <span key={i}>
          <i />
        </span>
      ))}
    </div>
  );
}

export function SantaHat() {
  return (
    <svg className="hat" viewBox="0 0 40 32" aria-hidden>
      <path d="M5 25C7 11 17 2 27 4c6 2 9 8 9 15l-6-6-3 12Z" fill="#e23b4e" />
      <rect x="2" y="21" width="29" height="8" rx="4" fill="#fff" transform="rotate(-4 16 25)" />
      <circle cx="35" cy="20" r="4.5" fill="#fff" />
    </svg>
  );
}

function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0-62L16-38H8L23-18H13L29 4H-29L-13-18H-23L-8-38H-16Z" />
      <rect x="-4" y="4" width="8" height="10" />
    </g>
  );
}

function daysToNewYear() {
  const now = new Date(today() * 86400000),
    year = now.getUTCFullYear(),
    celebrating =
      (now.getUTCMonth() === 0 && now.getUTCDate() <= 14) ||
      (now.getUTCMonth() === 11 && now.getUTCDate() === 31);
  return {
    celebrating,
    year: now.getUTCMonth() === 0 ? year : year + 1,
    left: Date.UTC(year + 1, 0, 1) / 86400000 - today(),
  };
}

const plural = (n: number, [one, few, many]: string[]) =>
  n % 10 === 1 && n % 100 !== 11
    ? one
    : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
      ? few
      : many;

/** Праздничный баннер с обратным отсчётом */
export function Countdown() {
  const { celebrating, year, left } = daysToNewYear();
  return (
    <div className="festive" data-snow="banner" data-snow-max="9">
      <svg viewBox="-34 -74 68 90" className="festive-tree" aria-hidden>
        <g className="needles">
          <Tree x={0} y={0} />
        </g>
        <path d="M0-73l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z" fill="#ffd45e" />
        {[
          [-6, -42],
          [8, -30],
          [-10, -20],
          [3, -10],
          [16, -2],
          [-18, -3],
        ].map(([cx, cy], i) => (
          <circle key={i} className="bauble" cx={cx} cy={cy} r="3.4" />
        ))}
      </svg>
      <div>
        <b>{celebrating ? `С Новым ${year} годом!` : "С наступающим!"}</b>
        <span>
          {celebrating
            ? "Пусть все зачёты сдаются с первого раза"
            : `До ${year} года ${plural(left, ["остался", "осталось", "осталось"])} ${left} ${plural(left, ["день", "дня", "дней"])}`}
        </span>
      </div>
      {!celebrating && (
        <strong>
          {left}
          <small>{plural(left, ["день", "дня", "дней"])}</small>
        </strong>
      )}
    </div>
  );
}

/** Ёлочные игрушки в шапке календаря */
export function Baubles() {
  return (
    <svg className="baubles" viewBox="0 0 300 80" aria-hidden>
      {(
        [
          [30, 34, 11, "#4d77ff"],
          [88, 52, 14, "#90acff"],
          [148, 30, 9, "#ffd45e"],
          [208, 48, 13, "#305afa"],
          [266, 32, 10, "#b9ccff"],
        ] as const
      ).map(([x, y, r, color], i) => (
        <g key={x} style={{ animationDelay: `${-i * 0.7}s`, transformOrigin: `${x}px 0px` }}>
          <path d={`M${x} 0V${y - r - 3}`} stroke="#90acff" strokeWidth="1.3" />
          <rect x={x - 4} y={y - r - 4} width="8" height="6" rx="1.5" fill="#e5b84b" />
          <circle cx={x} cy={y} r={r} fill={color} />
          <path
            d={`M${x - r * 0.6} ${y}a${r * 0.6} ${r * 0.6} 0 0 1 ${r * 0.6} ${-r * 0.6}`}
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
            opacity=".75"
          />
        </g>
      ))}
    </svg>
  );
}

/** Зимний пейзаж внизу страницы */
export function Winter() {
  return (
    <svg className="winter" viewBox="0 0 1040 130" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <g className="forest">
        <Tree x={70} y={96} s={1.1} />
        <Tree x={122} y={104} s={0.7} />
        <Tree x={330} y={110} s={0.55} />
        <Tree x={640} y={102} s={0.65} />
        <Tree x={920} y={100} s={0.8} />
        <Tree x={972} y={92} s={1.2} />
      </g>
      {/* снеговик */}
      <g transform="translate(560 88)">
        <circle cy="14" r="18" className="drift" />
        <circle cy="-12" r="12" className="drift" />
        <path d="M-10-22h20v-3h-4v-13h-12v13h-4Z" fill="#305afa" />
        <circle cx="-4" cy="-15" r="1.6" fill="#26365c" />
        <circle cx="4" cy="-15" r="1.6" fill="#26365c" />
        <path d="M0-11l12 2-12 2Z" fill="#ff983d" />
        <path d="M-11-2q11 6 22 0" stroke="#e23b4e" strokeWidth="4" fill="none" />
      </g>
      <path className="drift" d="M0 108C130 78 250 130 420 108S700 80 850 106s150-6 190-4V130H0Z" />
    </svg>
  );
}
