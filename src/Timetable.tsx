import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  CalendarDays,
  CalendarCheck,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  UserRound,
  Users,
  ArrowLeftRight,
  Plus,
  X,
  CalendarClock,
  CalendarOff,
  CodeXml,
  ShieldCheck,
  Database,
  Landmark,
  Dumbbell,
  Languages,
  Monitor,
  Network,
  Braces,
  Calculator,
  Cpu,
  Bug,
  BookOpen,
  Atom,
  FlaskConical,
  Dna,
  Globe,
  Scale,
  ChartNoAxesCombined,
  PenTool,
  BriefcaseBusiness,
  Cable,
  Server,
  FileCode2,
  Palette,
  Brain,
  Radio,
  FolderOpen,
  BookMarked,
  Workflow,
  Settings2,
  Ruler,
  Blocks,
  Bot,
  DatabaseZap,
  DatabaseBackup,
  ClipboardCheck,
  Briefcase,
  Wrench,
  Sigma,
  CircuitBoard,
  Factory,
  AppWindow,
  Box,
  PlaneTakeoff,
  Wind,
  Layers,
  Gavel,
  Compass,
  Lightbulb,
  Clapperboard,
  Gift,
  TreePine,
  type LucideIcon,
} from "lucide-react";
import {
  date,
  weekday,
  parity,
  lessons,
  today,
  type Data,
  type Lesson,
} from "./model";
import { Baubles } from "./Holiday";
const icons: [RegExp, LucideIcon][] = [
  [/настройка/i, Settings2],
  [/измерени/i, Ruler],
  [/функционирования КС/i, Blocks],
  [/автоматизац/i, Bot],
  [/подготовка данных/i, DatabaseBackup],
  [/БД/i, DatabaseZap],
  [/испытания/i, ClipboardCheck],
  [/менеджмент/i, Briefcase],
  [/инженерно/i, Wrench],
  [/численные/i, Sigma],
  [/схемотех/i, CircuitBoard],
  [/производства/i, Factory],
  [/пакеты/i, AppWindow],
  [/аддитив/i, Box],
  [/возд суд/i, PlaneTakeoff],
  [/аэродинамик/i, Wind],
  [/материаловед/i, Layers],
  [/гражданск/i, Gavel],
  [/введение в спец/i, Compass],
  [/креатив/i, Lightbulb],
  [/мультипликац/i, Clapperboard],
  [/алгоритм/i, CodeXml],
  [/безопасн|защи/i, ShieldCheck],
  [/баз[ыа]? данн/i, Database],
  [/истори/i, Landmark],
  [/физич|спорт/i, Dumbbell],
  [/иностран|англий/i, Languages],
  [/сет|коммуникац/i, Network],
  [/дискрет/i, Braces],
  [/матем|вероят/i, Calculator],
  [/микро|архитектур|аппарат/i, Cpu],
  [/тестир|отладка/i, Bug],
  [/программир/i, FileCode2],
  [/физик/i, Atom],
  [/хими/i, FlaskConical],
  [/биолог/i, Dna],
  [/географ|веб|web/i, Globe],
  [/прав|обществ/i, Scale],
  [/эконом|финанс/i, ChartNoAxesCombined],
  [/русск|письм/i, PenTool],
  [/практик/i, BriefcaseBusiness],
  [/электр/i, Cable],
  [/администр|операцион/i, Server],
  [/дизайн|график/i, Palette],
  [/психол|философ/i, Brain],
  [/радио|связ/i, Radio],
  [/документ/i, FolderOpen],
  [/литератур/i, BookMarked],
  [/информ|компьют/i, Monitor],
  [/проект|разработ/i, Workflow],
];
const times = [
  "",
  "08:30 – 10:00",
  "10:10 – 11:40",
  "12:00 – 13:30",
  "13:50 – 15:20",
  "15:30 – 17:00",
  "17:10 – 18:40",
];
function Card({
  item,
  staff,
  only,
  slot,
}: {
  item: Lesson;
  staff: boolean;
  only: boolean;
  slot: number;
}) {
  const [open, set] = useState(only),
    { n, name, teacher, kind, change, group, replaced } = item;
  const Icon = icons.find(([r]) => r.test(name))?.[1] ?? BookOpen;
  const Badge =
    kind === "swap"
      ? ArrowLeftRight
      : kind === "move"
        ? CalendarClock
        : kind === "add"
          ? Plus
          : X;
  return (
    <>
      <div className="slot">
        <Clock />
        {times[n] || `${n}-я пара`}
      </div>
      <article
        className={kind + (open ? " open" : "")}
        data-snow={"lesson-" + slot}
      >
        <button className="row" aria-expanded={open} onClick={() => set(!open)}>
          <span className="ordinal">
            <strong>{n}</strong>
          </span>
          <span className="symbol blue">
            <Icon />
          </span>
          <span className="info">
            <b
              className={
                replaced || kind === "cancel" || kind === "move" ? "cross" : ""
              }
            >
              {name}
            </b>
            <span className="meta">
              {staff ? (
                <span>
                  <Users />
                  {group}
                </span>
              ) : (
                teacher && (
                  <span>
                    <UserRound />
                    {teacher}
                  </span>
                )
              )}
            </span>
          </span>
          {change && (
            <span className="badge">
              <Badge />
              {kind === "swap"
                ? "Замена"
                : kind === "move"
                  ? "Перенос"
                  : kind === "add"
                    ? "Добавлено"
                    : "Отмена"}
            </span>
          )}
          <ChevronRight className="arrow" />
        </button>
        {open && (
          <div className="details">
            <b>
              {n}-я пара · {group}
            </b>
            {change ? (
              <>
                <div>Было: {change.from}</div>
                <div>Изменение: {change.to}</div>
                <small>
                  Обновлено: {change.updated.replace(/\.\d{4}/, "")}
                </small>
              </>
            ) : (
              <div>
                {teacher || name}{" "}
                {item.place === "Нахимовский"
                  ? "· Нахимовский проспект, д. 21"
                  : item.place === "Нежинская"
                    ? "· Нежинская улица, д. 7"
                    : ""}
              </div>
            )}
          </div>
        )}
      </article>
    </>
  );
}
const range = (start: number, count: number) =>
  Array.from({ length: count }, (_, i) => start + i);
const HALF = 26; // недель до и после текущей
const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const calm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Timetable({
  data,
  group,
  teacher,
  day,
  setDay,
  changed,
}: {
  data: Data;
  group: string;
  teacher: string;
  day: number;
  setDay: (d: number) => void;
  changed: Set<string>;
}) {
  const [week, setWeek] = useState(false),
    [only, setOnly] = useState(false),
    [slide, setSlide] = useState(""),
    rail = useRef<HTMLDivElement>(null),
    start = day - weekday(day),
    end = start + 6,
    den = parity(data, day);
  const [first] = useState(() => today() - weekday(today()) - HALF * 7),
    total = (HALF * 2 + 1) * 7,
    last = first + total - 1;

  // Прокрутка ленты так, чтобы была видна неделя выбранного дня
  function align(d: number, behavior: ScrollBehavior) {
    const el = rail.current;
    if (!el) return;
    const monday = el.children[d - first - weekday(d)] as HTMLElement,
      active = el.children[d - first] as HTMLElement;
    if (!monday || !active) return;
    el.scrollTo({
      left: Math.max(
        monday.offsetLeft,
        active.offsetLeft + active.offsetWidth - el.clientWidth,
      ),
      behavior: calm() ? "auto" : behavior,
    });
  }

  function jump(d: number, scroll = true) {
    const next = Math.min(last, Math.max(first, d));
    if (next !== day) setSlide(next > day ? "from-right" : "from-left");
    setDay(next);
    if (scroll) align(next, "smooth");
  }

  const selected = useRef(day);
  selected.current = day;
  useLayoutEffect(() => {
    align(selected.current, "auto");
    // Выравниваем только при смене ширины: на телефонах высота окна
    // меняется во время прокрутки из-за адресной строки
    let width = rail.current!.clientWidth;
    const observer = new ResizeObserver(() => {
      const next = rail.current!.clientWidth;
      if (next !== width) align(selected.current, "auto");
      width = next;
    });
    observer.observe(rail.current!);
    return () => observer.disconnect();
  }, []);

  // Перетаскивание ленты мышью с инерцией (на сенсорных экранах — родная прокрутка)
  useEffect(() => {
    const el = rail.current!;
    let down = false,
      drag = false,
      x = 0,
      lastX = 0,
      lastT = 0,
      speed = 0,
      frame = 0,
      timer = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
    function settle() {
      const items = [...el.children] as HTMLElement[];
      const nearest = items.reduce((a, b) =>
        Math.abs(b.offsetLeft - el.scrollLeft) <
        Math.abs(a.offsetLeft - el.scrollLeft)
          ? b
          : a,
      );
      el.scrollTo({ left: nearest.offsetLeft, behavior: "smooth" });
      timer = window.setTimeout(() => el.classList.remove("dragging"), 450);
    }
    function glide() {
      el.scrollLeft -= speed * 16;
      speed *= 0.94;
      if (Math.abs(speed) > 0.05) frame = requestAnimationFrame(glide);
      else settle();
    }
    const press = (e: PointerEvent) => {
      stop();
      drag = false;
      if (e.pointerType !== "mouse" || e.button) {
        el.classList.remove("dragging");
        return;
      }
      down = true;
      x = lastX = e.clientX;
      lastT = e.timeStamp;
      speed = 0;
    };
    const move = (e: PointerEvent) => {
      if (!down) return;
      if (!drag && Math.abs(e.clientX - x) > 5) {
        drag = true;
        el.classList.add("dragging");
        el.setPointerCapture(e.pointerId);
      }
      if (drag) {
        const dx = e.clientX - lastX;
        el.scrollLeft -= dx;
        speed = dx / Math.max(8, e.timeStamp - lastT);
      }
      lastX = e.clientX;
      lastT = e.timeStamp;
    };
    const release = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      if (!drag) return el.classList.remove("dragging");
      if (e.timeStamp - lastT > 80 || calm()) speed = 0;
      frame = requestAnimationFrame(glide);
    };
    const click = (e: MouseEvent) => {
      if (drag && e.detail) {
        e.stopPropagation();
        drag = false;
      }
    };
    el.addEventListener("pointerdown", press);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
    el.addEventListener("click", click, true);
    return () => {
      stop();
      el.removeEventListener("pointerdown", press);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", release);
      el.removeEventListener("pointercancel", release);
      el.removeEventListener("click", click, true);
    };
  }, []);

  // Свайп по списку пар листает дни (в режиме недели — недели)
  const touch = useRef<{ x: number; y: number } | null>(null);
  function swipeStart(e: ReactPointerEvent) {
    touch.current =
      e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY };
  }
  function swipeEnd(e: ReactPointerEvent) {
    const from = touch.current;
    touch.current = null;
    if (!from) return;
    const dx = e.clientX - from.x,
      dy = e.clientY - from.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5)
      jump(day + (dx < 0 ? 1 : -1) * (week ? 7 : 1));
  }

  const shown = week ? range(start, 7) : [day],
    edited = shown.reduce(
      (sum, d) => sum + lessons(data, d, group, teacher, true).length,
      0,
    );

  return (
    <>
      <div className="calendar" data-snow="calendar" data-snow-max="11">
        <Baubles />
        <div className="controls">
          <button
            title="Предыдущая неделя"
            disabled={day - 7 < first}
            onClick={() => jump(day - 7)}
          >
            <ChevronLeft />
          </button>
          <button
            title="Следующая неделя"
            disabled={day + 7 > last}
            onClick={() => jump(day + 7)}
          >
            <ChevronRight />
          </button>
          <b>
            {date(start, { month: "numeric" }) ===
            date(end, { month: "numeric" })
              ? date(start, { day: "numeric" })
              : date(start)}{" "}
            – {date(end)}
          </b>
          <span className={den ? "den" : "num"}>
            {den ? "Знаменатель" : "Числитель"}
          </span>
          <button
            className="today"
            title="Сегодня"
            onClick={() => {
              jump(today());
              setWeek(false);
            }}
          >
            <CalendarCheck />
            Сегодня
          </button>
        </div>
        <div className="dates" ref={rail}>
          {range(first, total).map((d) => {
            const value = new Date(d * 86400000),
              holiday = /^(12-31|01-01)$/.test(
                value.toISOString().slice(5, 10),
              );
            return (
              <button
                key={d}
                aria-label={date(d)}
                aria-pressed={!week && d === day}
                className={
                  !week && d === day
                    ? "selected"
                    : d === today()
                      ? "current"
                      : ""
                }
                onClick={() => {
                  // видимый день не сдвигает ленту
                  const el = rail.current!,
                    item = el.children[d - first] as HTMLElement,
                    offset = item.offsetLeft - el.scrollLeft;
                  jump(
                    d,
                    offset < -2 ||
                      offset + item.offsetWidth > el.clientWidth + 2,
                  );
                  setWeek(false);
                }}
              >
                {WEEKDAYS[weekday(d)]}
                <strong>{value.getUTCDate()}</strong>
                {holiday && <TreePine className="holiday" />}
                {changed.has(
                  date(d, {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  }),
                ) && <i title="Есть изменения" />}
              </button>
            );
          })}
        </div>
      </div>
      <div
        className="list"
        onPointerDown={swipeStart}
        onPointerUp={swipeEnd}
        onPointerCancel={() => (touch.current = null)}
      >
        <div className="toolbar">
          <button
            className="filter"
            aria-pressed={only}
            onClick={() => setOnly(!only)}
          >
            <ArrowLeftRight />
            Изменения
            {edited > 0 && <em>{edited}</em>}
          </button>
          <div className="switch">
            <button
              className={!week ? "on" : ""}
              title="День"
              onClick={() => setWeek(false)}
            >
              <CalendarDays />
              День
            </button>
            <button
              className={week ? "on" : ""}
              title="Неделя"
              onClick={() => setWeek(true)}
            >
              <CalendarRange />
              Неделя
            </button>
          </div>
        </div>
        {shown.map((d, index) => {
          const items = lessons(data, d, group, teacher, only),
            n = items.length,
            locations = [...new Set(items.map((i) => i.place).filter(Boolean))],
            before = shown
              .slice(0, index)
              .reduce(
                (sum, x) =>
                  sum + lessons(data, x, group, teacher, only).length,
                0,
              );
          return (
            <section key={`${d}-${only}`} className={slide}>
              <div className="head">
                <h2>
                  {date(d, { weekday: "long", day: "numeric", month: "long" })}
                </h2>
                <span>
                  {n}{" "}
                  {
                    (only
                      ? ["изменение", "изменения", "изменений"]
                      : ["пара", "пары", "пар"])[
                      n === 1 ? 0 : n > 1 && n < 5 ? 1 : 2
                    ]
                  }
                </span>
                {locations.length === 1 && (
                  <div className="location">
                    <MapPin />
                    {locations[0]}
                  </div>
                )}
              </div>
              {n ? (
                items.map((item, i) => (
                  <div key={item.group + item.n}>
                    {locations.length > 1 &&
                      items[i - 1]?.place !== item.place && (
                        <div className="location">
                          <MapPin />
                          {item.place}
                        </div>
                      )}
                    <Card
                      item={item}
                      staff={!!teacher}
                      only={only}
                      slot={before + i}
                    />
                  </div>
                ))
              ) : (
                <article className="empty" data-snow={"empty-" + index}>
                  {only ? <CalendarOff /> : <Gift />}
                  {only
                    ? "Изменений на этот день нет"
                    : "В этот день занятий нет"}
                </article>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
