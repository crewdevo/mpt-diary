"use client";
import { useState, useMemo, useRef, useEffect } from "react";
import {
  GraduationCap,
  CalendarDays,
  FileText,
  UserRound,
  RefreshCw,
  Moon,
  Sun,
  Users,
  ChevronDown,
  X,
  Search,
  Star,
  ExternalLink,
  Clock,
  Bell,
  Presentation,
  ChevronLeft,
  ChevronRight,
  Send,
  Snowflake,
} from "lucide-react";
import Timetable from "./Timetable";
import Snow from "./Snow";
import { Garland, SantaHat, Countdown, Winter } from "./Holiday";
import { initial, firstDay, roster, today, lessons, type Data } from "./model";
const tabs = ["Расписание", "Экзамены", "Профиль"],
  titles = ["Расписание занятий", "Расписание экзаменов", "Профиль"],
  icons = [CalendarDays, GraduationCap, UserRound];
const docs = [
  "Справка в организацию",
  "В военкомат (приложение № 4)",
  "Копия лицензии и аккредитации",
  "Справка с гербовой печатью",
  "Выписка оценок",
];
function Documents() {
  const [i, choose] = useState(0);
  return (
    <section className="docs">
      <article data-snow="docs-list">
        <h2>Выберите документ</h2>
        {docs.map((s, j) => (
          <button key={s} aria-pressed={i === j} onClick={() => choose(j)}>
            {s}
            <i />
          </button>
        ))}
      </article>
      <article data-snow="docs-info">
        <h2>{docs[i]}</h2>
        <p>
          <Clock />
          Срок изготовления:{" "}
          {i === 4
            ? "10 рабочих дней"
            : i === 1 || i === 3
              ? "до 10 дней"
              : "3 рабочих дня"}
        </p>
        <p>
          Войдите с учебной почтой <b>@mpt.ru</b> и{" "}
          {i === 4
            ? "оформите заказ в ЭИОС"
            : "выберите этот документ в официальной форме МПТ"}
          . Уведомление о готовности придёт на учебную почту.
        </p>
        <a
          className="primary"
          target="_blank"
          rel="noreferrer"
          href={
            i === 4
              ? "https://mpt.rea.ru"
              : "https://docs.google.com/forms/d/e/1FAIpQLSePlA47aOJOqc0Tm1-of5T_EibJhpAV57I1PruOkYjEyNqTgw/viewform?usp=dialog"
          }
        >
          {i === 4 ? "Перейти в ЭИОС" : "Оформить заявку"}
          <ExternalLink />
        </a>
        <h3>Получение</h3>
        <p>Нежинская ул., 7. Возьмите студенческий билет или паспорт.</p>
        <p>
          {i === 4
            ? "Кабинет 304."
            : "Кабинет 230 — первый курс после 9 класса, кроме юристов. Кабинет 308 — остальные студенты. Пн–пт, 11:40–12:00 и 13:30–13:50."}
        </p>
        <a
          target="_blank"
          rel="noreferrer"
          href="https://sites.google.com/mpt.ru/spravki"
        >
          Другие документы и правила МПТ <ExternalLink />
        </a>
      </article>
    </section>
  );
}
function Exams({ data, g }: { data: Data; g: string }) {
  const [q, search] = useState("");
  const match = (s: string) =>
    Number(s.split(/[ ,]+/).includes(g.split("-")[0]));
  const list = data.exams
    .filter((e) => e.name.toLowerCase().includes(q.toLowerCase().trim()))
    .sort((a, b) => match(b.name) - match(a.name));
  return (
    <section>
      <label data-snow="search">
        <Search />
        <input
          type="search"
          placeholder="Поиск по специальности или коду"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div className="head">
        <h2>Утверждённое расписание</h2>
        <span>{list.length}</span>
      </div>
      {list.map((e, i) => (
        <a
          key={e.url}
          data-snow={"exam-" + i}
          data-snow-max="6"
          className="document"
          href={e.url}
          target="_blank"
          rel="noreferrer"
        >
          <span className="symbol blue">
            <FileText />
          </span>
          <b>{e.name}</b>
          {!!match(e.name) && <em>Ваша специальность</em>}
          <ExternalLink />
        </a>
      ))}
      {!list.length && <article className="empty">Ничего не найдено</article>}
    </section>
  );
}
const REFRESH_INTERVAL = 30 * 60 * 1000;
function useSaved<T>(key: string, value: T): [T, (v: T) => void] {
  const [v, set] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem("mpt." + key) ?? "null") ?? value;
    } catch {
      return value;
    }
  });
  return [
    v,
    (next) => {
      set(next);
      localStorage.setItem("mpt." + key, JSON.stringify(next));
    },
  ];
}
function edits(data: Data, g: string, t: string) {
  return data.changes.filter((c) => {
    if (!t) return c.group === g;
    const [d, m, y] = c.date.split(".").map(Number);
    return lessons(data, Date.UTC(y, m - 1, d) / 86400000, g, t, true).some(
      (x) => x.change === c,
    );
  });
}
export default function App() {
  const [data, load] = useState<Data>(initial),
    [page, go] = useState(0),
    [busy, wait] = useState(false),
    [notice, notify] = useState(""),
    [offline, cache] = useState(true);
  const [def, setDef] = useSaved("default", localStorage.group || "П-1-25"),
    [group, setGroup] = useState(def),
    [staff, role] = useSaved("staff", false),
    [teacher, setTeacher] = useSaved("teacher", "В.А. Чибук"),
    [alerts, toggle] = useSaved("alerts", false),
    [snow, letItSnow] = useSaved(
      "snow",
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [help, showHelp] = useState(false),
    [dark, night] = useSaved("dark", localStorage.theme === "dark"),
    [stars, fav] = useSaved<string[]>("stars", []);
  const [day, setDay] = useState(() =>
      staff ? today() : firstDay(initial, def),
    ),
    [mode, pick] = useState("group"),
    [query, search] = useState(""),
    dialog = useRef<HTMLDialogElement>(null);
  const people = useMemo(() => roster(data), [data]),
    t = staff ? teacher : "";
  const changes = useMemo(() => edits(data, group, t), [data, group, t]),
    dates = new Set(changes.map((x) => x.date));
  const options = (mode === "teacher" ? people : Object.keys(data.groups))
    .filter((x) => x.toLowerCase().includes(query.toLowerCase().trim()))
    .sort(
      (a, b) =>
        +stars.includes(b) - +stars.includes(a) ||
        (mode === "teacher" ? 0 : a.localeCompare(b, "ru", { numeric: true })),
    );
  function open(m: string) {
    pick(m);
    search("");
    dialog.current?.showModal();
    dialog.current?.querySelector("input")?.focus();
  }
  function select(x: string) {
    if (mode === "teacher") {
      setTeacher(x);
      setDay(today());
    } else {
      if (mode === "default") setDef(x);
      setGroup(x);
      if (!staff) setDay(firstDay(data, x));
    }
    dialog.current?.close();
  }
  const current = useRef({ data, group, t, alerts });
  current.current = { data, group, t, alerts };
  const loading = useRef(false),
    lastRefresh = useRef(0);
  async function refresh(manual = false) {
    if (manual) wait(true);
    // Не запускаем второй запрос, пока первый ещё идёт
    if (loading.current) return;
    loading.current = true;
    lastRefresh.current = Date.now();
    try {
      const r = await fetch(process.env.NEXT_PUBLIC_SCHEDULE_URL || "/api/schedule?refresh", {
        cache: "no-store",
        signal: AbortSignal.timeout(60000),
      });
      if (!r.ok) throw Error();
      const next: Data = await r.json();
      if (!next.groups || !next.changes || !next.exams) throw Error();
      const { data, group, t, alerts } = current.current;
      let message = manual ? "Расписание обновлено" : "";
      if (alerts) {
        const old = new Set(
          edits(data, group, t).map((c) => JSON.stringify(c)),
        );
        const fresh = edits(next, group, t).filter(
          (c) => !old.has(JSON.stringify(c)),
        );
        if (fresh.length) {
          const c = fresh[0];
          message = `Изменения: ${c.group}, ${c.date.slice(0, 5)}, ${c.n}-я пара. ${c.to}`;
          if ("Notification" in window && Notification.permission === "granted")
            try {
              new Notification("МПТ · Изменения в расписании", {
                body: message,
              });
            } catch {}
        }
      }
      load(next);
      cache(false);
      if (manual && next.saved.some(Boolean))
        message = "МПТ не отвечает. Часть данных из сохранённой версии.";
      if (message) notify(message);
    } catch {
      cache(true);
      if (manual) notify("Нет связи с МПТ. Показана сохранённая версия.");
    } finally {
      loading.current = false;
      wait(false);
    }
  }
  useEffect(() => {
    // При загрузке страницы и далее каждые 30 минут
    refresh();
    const id = setInterval(() => refresh(), REFRESH_INTERVAL);
    // Телефоны замораживают таймеры в фоне — догоняем при возвращении
    const resume = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastRefresh.current >= REFRESH_INTERVAL
      )
        refresh();
    };
    const online = () => refresh();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", online);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", online);
    };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => notify(""), 5000);
    return () => clearTimeout(id);
  }, [notice]);
  async function notifications() {
    toggle(!alerts);
    if (alerts) return;
    notify("Уведомления включены в приложении");
    if ("Notification" in window && Notification.permission === "default")
      try {
        await Notification.requestPermission();
      } catch {}
  }
  function changeRole(next: boolean) {
    role(next);
    setDay(next ? today() : firstDay(data, group));
  }
  function navigate(i: number) {
    go(i);
    showHelp(false);
    window.scrollTo(0, 0);
  }
  const picker = (m: string, x: string) => (
    <button className="group" onClick={() => open(m)}>
      {m === "teacher" ? <Presentation /> : <Users />}
      {x}
      <ChevronDown />
    </button>
  );
  return (
    <div className={"app" + (dark ? " dark" : "")}>
      <Garland />
      <header>
        <div className="wrap bar">
          <div className="brand">
            <span>
              <GraduationCap />
              <SantaHat />
            </span>
            МПТ
          </div>
          <nav data-snow="nav" data-snow-max="6" aria-label="Разделы">
            {tabs.map((name, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={i}
                  className={page === i ? "active" : ""}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => navigate(i)}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </nav>
          <div className="actions">
            <button
              title="Обновить данные"
              disabled={busy}
              onClick={() => refresh(true)}
            >
              <RefreshCw className={busy ? "spin" : ""} />
            </button>
            <button title="Сменить тему" onClick={() => night(!dark)}>
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="title">
          {page === 2 && help ? (
            <div className="subtitle">
              <button
                className="back"
                title="Назад в профиль"
                onClick={() => showHelp(false)}
              >
                <ChevronLeft />
              </button>
              <h1>Заказ справок</h1>
            </div>
          ) : (
            <h1>{titles[page]}</h1>
          )}
          {page < 2 &&
            (staff && page === 0
              ? picker("teacher", teacher)
              : picker("group", group))}
        </div>
        {page === 0 ? (
          <>
            <Countdown />
            <Timetable
              key={group + t}
              data={data}
              day={day}
              setDay={setDay}
              group={group}
              teacher={t}
              changed={dates}
            />
          </>
        ) : page === 1 ? (
          <Exams data={data} g={group} />
        ) : help ? (
          <Documents />
        ) : (
          <section className="settings">
            <article data-snow="profile-main">
              <h2>Версия приложения</h2>
              <div className="roles">
                <button aria-pressed={!staff} onClick={() => changeRole(false)}>
                  <GraduationCap />
                  Студент
                </button>
                <button aria-pressed={staff} onClick={() => changeRole(true)}>
                  <Presentation />
                  Преподаватель
                </button>
              </div>
              {staff && (
                <div className="setting">
                  Преподаватель{picker("teacher", teacher)}
                </div>
              )}
              <div className="setting">
                Группа по умолчанию{picker("default", def)}
              </div>
              <div className="setting">
                <Bell />
                <div>
                  Уведомления о заменах
                  <small>
                    Проверка каждые 30 минут, пока приложение открыто
                  </small>
                </div>
                <button
                  role="switch"
                  aria-label="Уведомления о заменах"
                  aria-checked={alerts}
                  onClick={notifications}
                />
              </div>
            </article>
            <div>
              <article data-snow="profile-look">
                <h2>Оформление</h2>
                <div className="setting">
                  <Moon />
                  Тёмная тема
                  <button
                    role="switch"
                    aria-label="Тёмная тема"
                    aria-checked={dark}
                    onClick={() => night(!dark)}
                  />
                </div>
                <div className="setting">
                  <Snowflake />
                  Снегопад
                  <button
                    role="switch"
                    aria-label="Снегопад"
                    aria-checked={snow}
                    onClick={() => letItSnow(!snow)}
                  />
                </div>
              </article>
              <article className="links" data-snow="profile-links">
                <button
                  className="link"
                  onClick={() => {
                    showHelp(true);
                    window.scrollTo(0, 0);
                  }}
                >
                  <FileText />
                  <span>
                    Справки
                    <small>Сроки, получение и оформление</small>
                  </span>
                  <ChevronRight />
                </button>
                <a
                  className="link"
                  href="https://t.me/dedikoff_fin"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Send />
                  <span>
                    Связаться с разработчиком
                    <small>Telegram · @dedikoff_fin</small>
                  </span>
                  <ExternalLink />
                </a>
              </article>
            </div>
          </section>
        )}
        {page < 2 && (
          <footer>
            <a
              target="_blank"
              rel="noreferrer"
              href={
                "https://mpt.ru/" +
                ["raspisanie", "raspisanie-ekzamenov"][page] +
                "/"
              }
            >
              Источник: МПТ <ExternalLink />
            </a>{" "}
            ·{" "}
            {offline ||
            (page === 0 ? data.saved[0] || data.saved[1] : data.saved[2])
              ? "Сохранённая версия"
              : "Обновлено в " +
                new Date(data.checked).toLocaleTimeString("ru", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Europe/Moscow",
                })}
          </footer>
        )}
      </main>
      <Winter />
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="picker">
          <div className="title">
            <h2>Выберите {mode === "teacher" ? "преподавателя" : "группу"}</h2>
            <button title="Закрыть" onClick={() => dialog.current?.close()}>
              <X />
            </button>
          </div>
          <label>
            <Search />
            <input
              type="search"
              value={query}
              placeholder={
                mode === "teacher" ? "Поиск преподавателя" : "Поиск группы"
              }
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="options">
            {options.map((x) => (
              <div key={x}>
                <button
                  className={
                    (mode === "default"
                      ? def
                      : mode === "teacher"
                        ? teacher
                        : group) === x
                      ? "chosen"
                      : ""
                  }
                  onClick={() => select(x)}
                >
                  {x}
                </button>
                <button
                  title="В избранное"
                  aria-pressed={stars.includes(x)}
                  onClick={() =>
                    fav(
                      stars.includes(x)
                        ? stars.filter((a) => a !== x)
                        : [x, ...stars],
                    )
                  }
                >
                  <Star />
                </button>
              </div>
            ))}
            {!options.length && "Ничего не найдено"}
          </div>
        </div>
      </dialog>
      {notice && <div role="status">{notice}</div>}
      {snow && <Snow dark={dark} />}
    </div>
  );
}
