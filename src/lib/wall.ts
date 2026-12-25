import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { comments, posts, reports } from "@/db/schema";
import { moderate } from "./moderation";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const hash = (s: string) => createHash("sha256").update(s).digest("hex");

export function isModerator(req: Request) {
  const key = process.env.MODERATOR_KEY,
    given = decodeURIComponent(req.headers.get("x-moderator") ?? "");
  return !!key && !!given && timingSafeEqual(Buffer.from(hash(key)), Buffer.from(hash(given)));
}

/** Подпись, по которой модератор видит фото скрытых постов */
export const photoSignature = (id: string) =>
  createHmac("sha256", process.env.MODERATOR_KEY || "-").update(id).digest("hex");

/** Хеш идентификатора устройства из заголовка x-device */
export function viewer(req: Request) {
  const id = req.headers.get("x-device") ?? "";
  if (!/^[a-f0-9]{32}$/.test(id))
    throw new HttpError(400, "Не удалось определить устройство. Обновите страницу.");
  return hash(id);
}

// Мягкий общий лимит по IP: в одной сети колледжа может быть много студентов
const hits = new Map<string, number[]>();
export function throttle(req: Request, limit = 90) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local",
    now = Date.now(),
    recent = (hits.get(ip) ?? []).filter((t) => now - t < 60000);
  if (recent.length >= limit)
    throw new HttpError(429, "Слишком много действий. Подождите минуту.");
  hits.set(ip, [...recent, now]);
  if (hits.size > 5000) hits.clear();
}

export function parseId(value: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647)
    throw new HttpError(404, "Не найдено");
  return id;
}

export function checkText(value: unknown, max: number) {
  const text = typeof value === "string" ? value.replace(/\r/g, "").trim() : "";
  if (text.length > max)
    throw new HttpError(400, `Не больше ${max} символов.`);
  const reason = moderate(text);
  if (reason) throw new HttpError(422, reason);
  return text;
}

/** Подпись: анонимно (name = null) либо имя и группа */
export function identity(anonymous: unknown, name: unknown, group: unknown) {
  if (anonymous !== false && anonymous !== "false")
    return { name: null, group: null };
  const n = checkText(name, 40).replace(/\s+/g, " ");
  if (n.length < 2) throw new HttpError(400, "Укажите имя (от 2 символов).");
  return { name: n, group: checkText(group, 30) || null };
}

export async function visiblePost(id: number, moderator: boolean) {
  const [post] = await db.select().from(posts).where(eq(posts.id, id));
  if (!post || (post.hidden && !moderator))
    throw new HttpError(404, "Пост не найден");
  return post;
}

export async function removeEntry(req: Request, target: "post" | "comment", id: number) {
  const table = target === "post" ? posts : comments;
  const where = isModerator(req)
    ? eq(table.id, id)
    : and(eq(table.id, id), eq(table.author, viewer(req)));
  const removed = await db.delete(table).where(where).returning({ id: table.id });
  if (!removed.length) throw new HttpError(403, "Удалить можно только своё.");
  await db.delete(reports).where(and(eq(reports.target, target), eq(reports.targetId, id)));
  return Response.json({ ok: true });
}

export async function restoreEntry(req: Request, target: "post" | "comment", id: number) {
  if (!isModerator(req)) throw new HttpError(403, "Только для модератора.");
  const table = target === "post" ? posts : comments;
  await db.update(table).set({ hidden: false }).where(eq(table.id, id));
  await db.delete(reports).where(and(eq(reports.target, target), eq(reports.targetId, id)));
  return Response.json({ ok: true });
}

export async function handle(run: () => Promise<Response>) {
  try {
    return await run();
  } catch (e) {
    if (e instanceof HttpError)
      return Response.json({ error: e.message }, { status: e.status });
    console.error(e);
    return Response.json({ error: "Что-то пошло не так. Попробуйте ещё раз." }, { status: 500 });
  }
}
