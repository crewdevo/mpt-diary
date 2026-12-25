import snapshot from "./schedule.json";
export type Change = {
  group: string;
  date: string;
  n: number;
  from: string;
  to: string;
  updated: string;
};
type Item = { n: number; name: string; teacher: string; place: string };
export type Data = {
  groups: Record<string, Item[][]>;
  changes: Change[];
  anchor: number;
  checked: number;
  exams: { name: string; url: string }[];
  saved: boolean[];
};
export const initial: Data = snapshot;
export const today = () => Math.floor((Date.now() + 10800000) / 86400000);
export const weekday = (day: number) => (day + 3) % 7;
export const parity = (data: Data, day: number) =>
  Math.abs(Math.floor((day + 3) / 7) - data.anchor) % 2;
export const date = (
  day: number,
  opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" },
) =>
  new Date(day * 86400000).toLocaleDateString("ru-RU", {
    ...opts,
    timeZone: "UTC",
  });
export const stamp = (d: number) =>
  date(d, { day: "2-digit", month: "2-digit", year: "numeric" });
const teachers = (name: string) =>
  name
    .split(/[,;/]/)
    .map((s) =>
      s
        .trim()
        .replace(/\.\s*(?=[А-ЯЁ]\.)/g, ".")
        .replace(/\.\s*(?=[А-ЯЁ][а-яё])/g, ". "),
    )
    .filter(Boolean);
function parse(text: string) {
  const i = text.search(/(?:[А-ЯЁ]\.\s*){2}[А-ЯЁ][а-яё]/);
  return i < 0
    ? { name: text, teacher: "" }
    : { name: text.slice(0, i).trim(), teacher: text.slice(i) };
}
export function roster(data: Data) {
  return [
    ...new Set([
      ...Object.values(data.groups)
        .flat(2)
        .flatMap((x) => teachers(x.teacher)),
      ...data.changes.flatMap((c) => teachers(parse(c.to).teacher)),
    ]),
  ].sort((a, b) =>
    a.split(" ").slice(-1)[0].localeCompare(b.split(" ").slice(-1)[0], "ru"),
  );
}
export function lessons(
  data: Data,
  day: number,
  group: string,
  teacher: string,
  only = false,
) {
  const idx = weekday(day) + 7 * parity(data, day),
    key = stamp(day),
    changes = data.changes.filter((x) => x.date === key);
  return (teacher ? Object.keys(data.groups) : [group])
    .flatMap((g) => {
      const base = data.groups[g]?.[idx] || [],
        edits = changes.filter((x) => x.group === g);
      return [...new Set([...base, ...edits].map((x) => x.n))].flatMap((n) => {
        const change = edits.find((x) => x.n === n),
          old = base.find((x) => x.n === n);
        if (only && !change) return [];
        const kind = !change
          ? ""
          : /перенес/i.test(change.to)
            ? "move"
            : /отмен/i.test(change.to)
              ? "cancel"
              : /дополн/i.test(change.from + change.to)
                ? "add"
                : "swap";
        const previous = old || parse(change?.from || "");
        const actual =
          change && (kind === "swap" || kind === "add")
            ? parse(change.to)
            : previous;
        const replaced =
          !!teacher && !teachers(actual.teacher).includes(teacher);
        if (
          replaced &&
          (!change ||
            (!teachers(previous.teacher).includes(teacher) &&
              !teachers(parse(change.from).teacher).includes(teacher)))
        )
          return [];
        return [
          {
            ...(replaced ? previous : actual),
            n,
            change,
            kind,
            group: g,
            replaced,
            place: old?.place || base[0]?.place || "",
          },
        ];
      });
    })
    .sort((a, b) => a.n - b.n);
}
export type Lesson = ReturnType<typeof lessons>[number];
export function firstDay(data: Data, g: string) {
  const start = today();
  for (let d = start; d < start + 14; d++)
    if (lessons(data, d, g, "").length) return d;
  return start;
}
