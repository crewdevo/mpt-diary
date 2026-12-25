// Проверка текста на мат и ссылки. Используется и в браузере, и на сервере.

const LOOKALIKE: Record<string, string> = {
  a: "а", b: "б", c: "с", e: "е", h: "н", k: "к", m: "м", o: "о", p: "р",
  t: "т", x: "х", y: "у", u: "у", i: "и", n: "п", r: "г",
  "0": "о", "3": "з", "4": "ч", "6": "б", "@": "а", "$": "с",
};

// Приставки. Корни пишутся без удвоенных букв: повторы схлопываются.
const P = "(?:а|без|бес|вз|вы|до|за|из|ис|на|над|не|ни|о|об|обо|от|ото|па|по|под|подо|пере|пре|при|про|раз|рас|разо|с|со|у)";

const RULES: RegExp[] = [
  new RegExp(`^${P}{0,2}ху(?:й|я|ю|е|и)`),
  /пизд|пезд(?:а|о|е|у)/,
  new RegExp(`^(?:а|вы|до|за|из|на|ни|не|о|об|от|ото|по|под|пере|при|про|раз|рас|у){0,2}еб(?:а|у|и|е|л|н|ы|о|т|с|к|$)`),
  /^(?:в|с|под|об|от|раз|из)[ъь]еб/,
  /долбоеб|мудоеб|долбаеб/,
  /^бля(?:$|д|т|ц|х)|выбляд|^ублюд/,
  /^муд(?:ак|ач|ил|озвон|аз)/,
  /^(?:пидор|пидар|пидр(?:$|ы|а))|^педик(?:$|и|ов|а$)/,
  /^(?:гандон|гондон|залуп|шлюх|манда(?:$|вош)|мандец|елдак)/,
  new RegExp(`^${P}{0,2}дроч`),
  /^(?:сука|суки|суку|сукой|суко$|сукин|сучар|сучк(?:а|у|ой)$|сученок)/,
  /^(?:на|по|о|ни)?хер(?:$|н(?:я|ю|е|и|ей)|ов(?:о$|ый|ая|ое|ые))/,
];

const LATIN =
  /^(?:(?:na|po|ni|o)?(?:hui|huy|huj|huli|xyi|xyu)(?:$|ni|nya|ov)|pizd|piz[dt]ec|bly(?:a|at|ad)$|blyad|eba[ltn]|zaeb|pid[oa]r|mudak|suka$|(?:mother)?fuck|shit$|bitch|cunt)/;

const collapse = (s: string) => s.replace(/(.)\1+/g, "$1");

function isBad(word: string): boolean {
  if (!word) return false;
  if (/[а-я]/.test(word)) {
    const w = collapse([...word].map((c) => LOOKALIKE[c] ?? c).join(""));
    return RULES.some((r) => r.test(w));
  }
  return LATIN.test(collapse(word));
}

const clean = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKC")
    .replace(/ё/g, "е")
    // невидимые символы и ударения, которыми разрывают слова
    .replace(/[\u00ad\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, (c) =>
      c === "\u0306" || c === "\u0308" ? c : "",
    )
    .normalize("NFC");

export function hasProfanity(text: string): boolean {
  const value = clean(text);
  // замаскированное звёздочками: х*й, бл*ть, п**да
  if (/(?<![а-я])(?:х[*#]+[йяе]|бл[*#]+(?:ь|дь|ть)|п[*#]+(?:зд|да(?![а-я]))|пи[*#]+(?:ец|да)|[*#]бать)/.test(value))
    return true;

  let letters = "";
  for (const chunk of value.split(/\s+/)) {
    const parts = chunk.split(/[^a-zа-я0-9@$]+/).filter(Boolean);
    if (parts.some(isBad) || (parts.length > 1 && isBad(parts.join(""))))
      return true;
    // буквы через пробел: «х у й»
    const joined = parts.join("");
    if (joined.length === 1) letters += joined;
    else if (joined) {
      if (letters.length >= 3 && isBad(letters)) return true;
      letters = "";
    }
  }
  return letters.length >= 3 && isBad(letters);
}

const TLD =
  "(?:com|ru|net|org|me|io|su|info|biz|xyz|top|online|site|store|app|dev|gg|tv|cc|ly|ua|by|kz|club|shop|link|live|pro|ai|co|uk|de)";
const CYR_TLD = "(?:рф|рус|онлайн|сайт|москва)";
const END = "(?![a-zа-яё0-9])";

const LINKS: RegExp[] = [
  /(?:https?|hxxps?|ftp|tg|vk):\/\//,
  /(?<![a-zа-яё])www\s*\./,
  new RegExp(`[a-zа-яё0-9-]\\.${TLD}${END}`),
  new RegExp(`[a-zа-яё0-9-]{2,}\\.${CYR_TLD}${END}`),
  // обход: «сайт точка ру», «site (dot) com», «site[.]com»
  new RegExp(
    `[a-zа-яё0-9-]{2,}\\s*(?:\\[\\s*\\.\\s*\\]|\\(\\s*\\.\\s*\\)|[\\[(]?\\s*(?<![a-zа-яё])(?:точка|dot)(?![a-zа-яё])\\s*[\\])]?)\\s*(?:${TLD}|${CYR_TLD}|ру|ком)${END}`,
  ),
  /(?<![a-z])(?:t|vk|wa)\s*\.\s*(?:me|com|cc)\s*\//,
  /(?<![0-9.])(?:\d{1,3}\.){3}\d{1,3}(?::\d+|\/)/,
];

export function hasLink(text: string): boolean {
  const value = text
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, "")
    .replace(/[。｡]/g, ".");
  return LINKS.some((r) => r.test(value));
}

/** Причина отказа или пустая строка, если текст можно публиковать */
export function moderate(text: string): string {
  if (hasLink(text)) return "Ссылки и адреса сайтов публиковать нельзя.";
  if (hasProfanity(text)) return "В тексте есть нецензурные слова. Исправьте, пожалуйста.";
  return "";
}
