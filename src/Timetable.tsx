import { useLayoutEffect, useRef, useState } from "react";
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
const icons: [RegExp, LucideIcon, string][] = [
  [/настройка/i, Settings2, "blue"],
  [/измерени/i, Ruler, "gold"],
  [/функционирования КС/i, Blocks, "purple"],
  [/автоматизац/i, Bot, "blue"],
  [/подготовка данных/i, DatabaseBackup, "pink"],
  [/БД/i, DatabaseZap, "purple"],
  [/испытания/i, ClipboardCheck, "blue"],
  [/менеджмент/i, Briefcase, "gold"],
  [/инженерно/i, Wrench, "blue"],
  [/численные/i, Sigma, "purple"],
  [/схемотех/i, CircuitBoard, "green"],
  [/производства/i, Factory, "gold"],
  [/пакеты/i, AppWindow, "blue"],
  [/аддитив/i, Box, "purple"],
  [/возд суд/i, PlaneTakeoff, "blue"],
  [/аэродинамик/i, Wind, "green"],
  [/материаловед/i, Layers, "purple"],
  [/гражданск/i, Gavel, "gold"],
  [/введение в спец/i, Compass, "blue"],
  [/креатив/i, Lightbulb, "gold"],
  [/мультипликац/i, Clapperboard, "pink"],
  [/алгоритм/i, CodeXml, "purple"],
  [/безопасн|защи/i, ShieldCheck, "green"],
  [/баз[ыа]? данн/i, Database, "pink"],
  [/истори/i, Landmark, "gold"],
  [/физич|спорт/i, Dumbbell, "green"],
  [/иностран|англий/i, Languages, "gold"],
  [/сет|коммуникац/i, Network, "purple"],
  [/дискрет/i, Braces, "purple"],
  [/матем|вероят/i, Calculator, "blue"],
  [/микро|архитектур|аппарат/i, Cpu, "pink"],
  [/тестир|отладка/i, Bug, "green"],
  [/программир/i, FileCode2, "purple"],
  [/физик/i, Atom, "blue"],
  [/хими/i, FlaskConical, "purple"],
  [/биолог/i, Dna, "green"],
  [/географ|веб|web/i, Globe, "blue"],
  [/прав|обществ/i, Scale, "gold"],
  [/эконом|финанс/i, ChartNoAxesCombined, "green"],
  [/русск|письм/i, PenTool, "pink"],
  [/практик/i, BriefcaseBusiness, "blue"],
  [/электр/i, Cable, "gold"],
  [/администр|операцион/i, Server, "purple"],
  [/дизайн|график/i, Palette, "pink"],
  [/психол|философ/i, Brain, "purple"],
  [/радио|связ/i, Radio, "blue"],
  [/документ/i, FolderOpen, "gold"],
  [/литератур/i, BookMarked, "pink"],
  [/информ|компьют/i, Monitor, "blue"],
  [/проект|разработ/i, Workflow, "green"],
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
}: {
  item: Lesson;
  staff: boolean;
  only: boolean;
}) {
  const [open, set] = useState(only),
    { n, name, teacher, kind, change, group, replaced } = item;
  const [, Icon, color] = icons.find(([r]) => r.test(name)) || [
    null,
    BookOpen,
    "blue",
  ];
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
      <article className={kind + (open ? " open" : "")}>
        <button className="row" aria-expanded={open} onClick={() => set(!open)}>
          <span className="ordinal">
            <strong>{n}</strong>пара
          </span>
          <span className={"symbol " + color}>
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
                  ? "· проспект, д. 21"
                  : item.place === "Нежинская"
                    ? "· ул., д. 7"
                    : ""}
              </div>
            )}
          </div>
        )}
      </article>
    </>
  );
}
function Plane() {
  return (
    <svg className="plane" viewBox="0 0 440 105" fill="none" aria-hidden>
      <path
        d="M4 78C78 34 149 107 194 63C228 28 169 21 167 52C165 94 247 87 345 37"
        stroke="#90acff"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="5 7"
      />
      <g className="fly">
        <path d="M307 32L422 6L353 52Z" fill="#688eff" />
        <path d="M348 49L422 6L354 79Z" fill="#244cca" />
        <path d="M354 79L363 50L422 6Z" fill="#91b4ff" />
        <path d="M359 53L422 6L390 84Z" fill="#416ff9" />
        <path d="M359 53L422 6L389 36Z" fill="#547efe" />
      </g>
      <path
        d="M270 23h14m-7-7v14M95 34h9m-4-5v10M422 68h10m-5-5v10"
        stroke="#acc0ff"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
const range = (start: number, count: number) =>
  Array.from({ length: count }, (_, i) => start + i);
export default function Timetable({
  data,
  group,
  teacher,
  only,
  day,
  setDay,
  changed,
}: {
  data: Data;
  group: string;
  teacher: string;
  only: boolean;
  day: number;
  setDay: (d: number) => void;
  changed: Set<string>;
}) {
  const [week, setWeek] = useState(false),
    rail = useRef<HTMLDivElement>(null),
    start = day - weekday(day),
    end = start + 6,
    den = parity(data, day);
  const [center, centerOn] = useState(start);
  const jump = (d: number) => {
    setDay(d);
    centerOn(d - weekday(d));
    if (center === d - weekday(d)) align(d);
  };
  function align(d: number) {
    const el = rail.current;
    if (!el) return;
    const first = el.children[28] as HTMLElement,
      active = el.children[28 + weekday(d)] as HTMLElement;
    el.scrollLeft = Math.max(
      first.offsetLeft,
      active.offsetLeft + active.offsetWidth - el.clientWidth,
    );
  }
  useLayoutEffect(() => {
    align(day);
    const el = rail.current!;
    const resize = () => align(day);
    window.addEventListener("resize", resize);
    let x = 0,
      left = 0,
      down = false,
      drag = false;
    el.onpointerdown = (e) => {
      drag = false;
      down = e.pointerType === "mouse";
      x = e.clientX;
      left = el.scrollLeft;
    };
    el.onpointermove = (e) => {
      if (!down || !e.buttons) return;
      if (Math.abs(x - e.clientX) > 5) {
        drag = true;
        el.setPointerCapture(e.pointerId);
        el.scrollLeft = left + x - e.clientX;
      }
    };
    el.onpointerup = () => {
      down = false;
    };
    el.onclick = (e) => {
      if (drag && e.detail) {
        e.stopPropagation();
        drag = false;
      }
    };
    return () => window.removeEventListener("resize", resize);
  }, [center, day]);
  return (
    <>
      <div className="calendar">
        <Plane />
        <div className="controls">
          <button title="Предыдущая неделя" onClick={() => jump(day - 7)}>
            <ChevronLeft />
          </button>
          <button title="Следующая неделя" onClick={() => jump(day + 7)}>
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
          {range(center - 28, 63).map((d) => (
            <button
              key={d}
              aria-label={date(d)}
              className={
                !week && d === day ? "selected" : d === today() ? "current" : ""
              }
              onClick={() => {
                jump(d);
                setWeek(false);
              }}
            >
              {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"][weekday(d)]}
              <strong>{new Date(d * 86400000).getUTCDate()}</strong>
              {changed.has(
                date(d, { day: "2-digit", month: "2-digit", year: "numeric" }),
              ) && <i title="Есть изменения" />}
            </button>
          ))}
        </div>
      </div>
      <div className="list">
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
        {(week ? range(start, 7) : [day]).map((d) => {
          const items = lessons(data, d, group, teacher, only),
            n = items.length,
            locations = [...new Set(items.map((i) => i.place).filter(Boolean))];
          return (
            <section key={d}>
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
                    <Card item={item} staff={!!teacher} only={only} />
                  </div>
                ))
              ) : (
                <article className="empty">
                  <CalendarOff />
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
