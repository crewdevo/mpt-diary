// Разбор страниц mpt.ru: расписание, замены и экзамены.
import * as cheerio from "cheerio";
import type { Data, Change } from "@/client/model";

const SITE = "https://mpt.ru";
const WEEKDAYS = ["ПОНЕДЕЛЬНИК", "ВТОРНИК", "СРЕДА", "ЧЕТВЕРГ", "ПЯТНИЦА", "СУББОТА", "ВОСКРЕСЕНЬЕ"];

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const splitGroups = (s: string) => clean(s).split(/\s*[;,]\s*/).filter(Boolean);

async function page(path: string) {
  const response = await fetch(`${SITE}${path}?t=${Date.now()}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
    headers: { "User-Agent": "Mozilla/5.0 (compatible; mpt-diary)", "Cache-Control": "no-cache" },
  });
  if (!response.ok) throw new Error(`mpt.ru ${path}: ${response.status}`);
  return cheerio.load(await response.text());
}

export async function fetchSchedule(): Promise<Pick<Data, "groups" | "anchor">> {
  const $ = await page("/raspisanie/");
  const groups: Data["groups"] = {};

  $("h3").each((_, heading) => {
    const title = clean($(heading).text());
    if (!title.startsWith("Группа ")) return;
    const days: Data["groups"][string] = Array.from({ length: 14 }, () => []);

    $(heading)
      .parent()
      .children("table")
      .each((_, table) => {
        const h4 = $(table).find("h4").first();
        const place = clean(h4.find("span").text());
        const weekday = WEEKDAYS.indexOf(clean(h4.clone().children().remove().end().text()).toUpperCase());
        if (weekday < 0) return;

        $(table)
          .find("tr")
          .each((_, row) => {
            const cells = $(row).children("td");
            if (cells.length < 3) return;
            const n = Number(clean(cells.eq(0).text()));
            if (!n) return;
            // week 0 — числитель (label-danger), 1 — знаменатель (label-info)
            ["danger", "info"].forEach((label, week) => {
              const value = (i: number) => {
                const cell = cells.eq(i);
                return clean(cell.find(".label").length ? cell.find(`.label-${label}`).text() : cell.text());
              };
              const name = value(1);
              if (!name || name === "-") return;
              days[weekday + 7 * week].push({ n, name, teacher: value(2), place });
            });
          });
      });

    for (const group of splitGroups(title.slice("Группа ".length))) groups[group] = days;
  });

  if (Object.keys(groups).length < 10) throw new Error("Не удалось разобрать расписание");

  const label = clean($("h3:contains('Неделя') .label").first().text());
  if (!/числитель|знаменатель/i.test(label)) throw new Error("Не найден тип недели");
  const moscowDay = Math.floor((Date.now() + 10800000) / 86400000);
  // В воскресенье сайт уже может показывать тип следующей недели, но
  // такой же расчёт по календарной неделе использует и приложение.
  const week = Math.floor((moscowDay + 3) / 7);
  return { groups, anchor: /знаменатель/i.test(label) ? week - 1 : week };
}

export async function fetchChanges(): Promise<Change[]> {
  const $ = await page("/izmeneniya-v-raspisanii/");
  const changes: Change[] = [];
  let date = "";
  let headings = 0;

  $("h4, table").each((_, element) => {
    const node = $(element);
    if (node.is("h4")) {
      const match = clean(node.text()).match(/Замены на (\d{2}\.\d{2}\.\d{4})/);
      if (match) {
        date = match[1];
        headings++;
      }
      return;
    }
    if (!date) return;
    const caption = node.find("caption b").first().text();
    node.find("tr").each((_, row) => {
      const cell = (name: string) => clean($(row).find(`td.${name}`).text());
      const n = Number(cell("lesson-number"));
      if (!n) return;
      for (const group of splitGroups(caption)) {
        changes.push({
          group,
          date,
          n,
          from: cell("replace-from"),
          to: cell("replace-to"),
          updated: cell("updated-at"),
        });
      }
    });
  });

  // Пустой список допустим только если страница действительно та самая.
  if (!headings && !$("body").text().includes("Замен")) throw new Error("Не удалось разобрать замены");
  return changes;
}

export async function fetchExams(): Promise<Data["exams"]> {
  const $ = await page("/raspisanie-ekzamenov/");
  const exams = $("a[href*='pdfExam']")
    .toArray()
    .map((a) => ({
      name: clean($(a).text()).replace(/^Расписание экзаменов\s*/i, ""),
      url: new URL($(a).attr("href")!, SITE).href,
    }));
  if (!exams.length) throw new Error("Не удалось разобрать экзамены");
  return exams;
}
