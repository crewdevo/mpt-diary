import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { reactions } from "@/db/schema";
import { EMOJI } from "@/lib/wall-types";
import { HttpError, handle, isModerator, parseId, throttle, viewer, visiblePost } from "@/lib/wall";

type Ctx = { params: Promise<{ id: string }> };

/** Ставит реакцию (emoji) или снимает её (null) */
export const PUT = (req: Request, { params }: Ctx) =>
  handle(async () => {
    throttle(req, 150);
    const me = viewer(req),
      { id } = await visiblePost(parseId((await params).id), isModerator(req));
    const emoji = (await req.json().catch(() => null))?.emoji;
    if (emoji !== null && !EMOJI.includes(emoji)) throw new HttpError(400, "Неизвестная реакция.");
    if (emoji === null)
      await db.delete(reactions).where(and(eq(reactions.postId, id), eq(reactions.author, me)));
    else
      await db.insert(reactions).values({ postId: id, author: me, emoji })
        .onConflictDoUpdate({ target: [reactions.postId, reactions.author], set: { emoji } });
    const rows = await db.select({ emoji: reactions.emoji, n: count() }).from(reactions)
      .where(eq(reactions.postId, id)).groupBy(reactions.emoji);
    return Response.json({
      reactions: Object.fromEntries(rows.map((r) => [r.emoji, r.n])),
      myReaction: emoji,
    });
  });
