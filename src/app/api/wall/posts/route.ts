import { and, asc, count, desc, eq, gt, inArray, lt } from "drizzle-orm";
import sharp from "sharp";
import { db } from "@/db";
import { comments, photos, posts, reactions } from "@/db/schema";
import { MAX_PHOTOS, MAX_POST, type Post } from "@/lib/wall-types";
import {
  HttpError, checkText, handle, identity, isModerator, photoSignature, throttle, viewer,
} from "@/lib/wall";

export const dynamic = "force-dynamic";
const PAGE = 10;
const MAX_FILE = 8 * 1024 * 1024;

export const GET = (req: Request) =>
  handle(async () => {
    const me = viewer(req),
      moderator = isModerator(req),
      before = Number(new URL(req.url).searchParams.get("before")) || 0;
    const rows = await db
      .select()
      .from(posts)
      .where(and(
        moderator ? undefined : eq(posts.hidden, false),
        before > 0 ? lt(posts.id, Math.min(before, 2147483647)) : undefined,
      ))
      .orderBy(desc(posts.id))
      .limit(PAGE + 1);
    const page = rows.slice(0, PAGE),
      ids = page.map((p) => p.id);
    const [pics, likes, mine, talk] = ids.length
      ? await Promise.all([
          db.select({ id: photos.id, postId: photos.postId, width: photos.width, height: photos.height })
            .from(photos).where(inArray(photos.postId, ids)).orderBy(asc(photos.position)),
          db.select({ postId: reactions.postId, emoji: reactions.emoji, n: count() })
            .from(reactions).where(inArray(reactions.postId, ids))
            .groupBy(reactions.postId, reactions.emoji),
          db.select().from(reactions)
            .where(and(inArray(reactions.postId, ids), eq(reactions.author, me))),
          db.select({ postId: comments.postId, n: count() }).from(comments)
            .where(and(inArray(comments.postId, ids), moderator ? undefined : eq(comments.hidden, false)))
            .groupBy(comments.postId),
        ])
      : [[], [], [], []];
    const list: Post[] = page.map((p) => ({
      id: p.id,
      name: p.name,
      group: p.group,
      body: p.body,
      createdAt: p.createdAt.toISOString(),
      mine: p.author === me,
      hidden: p.hidden,
      photos: pics.filter((x) => x.postId === p.id).map((x) => ({
        url: `/api/wall/photos/${x.id}` + (p.hidden ? `?k=${photoSignature(x.id)}` : ""),
        width: x.width,
        height: x.height,
      })),
      reactions: Object.fromEntries(likes.filter((x) => x.postId === p.id).map((x) => [x.emoji, x.n])),
      myReaction: mine.find((x) => x.postId === p.id)?.emoji ?? null,
      comments: talk.find((x) => x.postId === p.id)?.n ?? 0,
    }));
    return Response.json({ posts: list, more: rows.length > PAGE, moderator });
  });

async function toPhoto(file: File) {
  if (file.size > MAX_FILE) throw new HttpError(413, "Фото слишком большое (до 8 МБ).");
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000 });
    const { format } = await image.metadata();
    if (!["jpeg", "png", "webp", "gif"].includes(format ?? "")) throw new Error();
    // Перекодирование убирает метаданные (геопозицию, модель телефона)
    const { data, info } = await image
      .rotate()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  } catch {
    throw new HttpError(415, "Можно прикреплять только фото (JPG, PNG, WebP, GIF). Видео нельзя.");
  }
}

export const POST = (req: Request) =>
  handle(async () => {
    throttle(req);
    const me = viewer(req);
    if (Number(req.headers.get("content-length")) > MAX_PHOTOS * MAX_FILE + 100_000)
      throw new HttpError(413, "Слишком большой объём фото.");
    const form = await req.formData().catch(() => {
      throw new HttpError(400, "Некорректный запрос.");
    });
    const body = checkText(form.get("body"), MAX_POST),
      who = identity(form.get("anonymous"), form.get("name"), form.get("group")),
      files = form.getAll("photos").filter((f): f is File => typeof f !== "string");
    if (files.length > MAX_PHOTOS)
      throw new HttpError(400, `Не больше ${MAX_PHOTOS} фото в одном посте.`);
    if (!body && !files.length) throw new HttpError(400, "Напишите текст или добавьте фото.");

    const [recent] = await db.select({ n: count() }).from(posts)
      .where(and(eq(posts.author, me), gt(posts.createdAt, new Date(Date.now() - 30_000))));
    if (recent.n) throw new HttpError(429, "Следующий пост можно опубликовать через 30 секунд.");

    const images: Awaited<ReturnType<typeof toPhoto>>[] = [];
    for (const file of files) images.push(await toPhoto(file));

    await db.transaction(async (tx) => {
      const [post] = await tx.insert(posts).values({ author: me, body, ...who }).returning({ id: posts.id });
      if (images.length)
        await tx.insert(photos).values(images.map((x, position) => ({ ...x, position, postId: post.id })));
    });
    return Response.json({ ok: true }, { status: 201 });
  });
