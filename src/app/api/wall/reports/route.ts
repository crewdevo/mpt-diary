import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { comments, posts, reports } from "@/db/schema";
import { HttpError, handle, parseId, throttle, viewer } from "@/lib/wall";

const LIMIT = 3; // столько жалоб скрывает публикацию до проверки

export const POST = (req: Request) =>
  handle(async () => {
    throttle(req, 30);
    const me = viewer(req),
      input = await req.json().catch(() => null),
      target = input?.target;
    if (target !== "post" && target !== "comment") throw new HttpError(400, "Некорректный запрос.");
    const id = parseId(String(input.id)),
      table = target === "post" ? posts : comments;
    const [found] = await db.select({ id: table.id }).from(table).where(eq(table.id, id));
    if (!found) throw new HttpError(404, "Не найдено");
    await db.insert(reports).values({ target, targetId: id, author: me }).onConflictDoNothing();
    const [total] = await db.select({ n: count() }).from(reports)
      .where(and(eq(reports.target, target), eq(reports.targetId, id)));
    const hidden = total.n >= LIMIT;
    if (hidden) await db.update(table).set({ hidden: true }).where(eq(table.id, id));
    return Response.json({ hidden });
  });
