import { and, asc, count, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { comments } from "@/db/schema";
import { MAX_COMMENT, type Comment } from "@/lib/wall-types";
import {
  HttpError, checkText, handle, identity, isModerator, parseId, throttle, viewer, visiblePost,
} from "@/lib/wall";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const GET = (req: Request, { params }: Ctx) =>
  handle(async () => {
    const me = viewer(req),
      moderator = isModerator(req),
      post = await visiblePost(parseId((await params).id), moderator);
    const rows = await db.select().from(comments)
      .where(and(eq(comments.postId, post.id), moderator ? undefined : eq(comments.hidden, false)))
      .orderBy(asc(comments.id))
      .limit(500);
    const list: Comment[] = rows.map((c) => ({
      id: c.id,
      name: c.name,
      group: c.group,
      body: c.body,
      createdAt: c.createdAt.toISOString(),
      mine: c.author === me,
      hidden: c.hidden,
      // Метка «Автор» только при той же подписи, что у поста, чтобы не раскрыть анонима
      isAuthor: c.author === post.author && c.name === post.name,
    }));
    return Response.json({ comments: list });
  });

export const POST = (req: Request, { params }: Ctx) =>
  handle(async () => {
    throttle(req);
    const me = viewer(req),
      post = await visiblePost(parseId((await params).id), isModerator(req));
    const input = await req.json().catch(() => null);
    const body = checkText(input?.body, MAX_COMMENT),
      who = identity(input?.anonymous, input?.name, input?.group);
    if (!body) throw new HttpError(400, "Напишите комментарий.");
    const [recent] = await db.select({ n: count() }).from(comments)
      .where(and(eq(comments.author, me), gt(comments.createdAt, new Date(Date.now() - 5_000))));
    if (recent.n) throw new HttpError(429, "Не так быстро — подождите пару секунд.");
    await db.insert(comments).values({ postId: post.id, author: me, body, ...who });
    return Response.json({ ok: true }, { status: 201 });
  });
