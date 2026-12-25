import { eq } from "drizzle-orm";
import { db } from "@/db";
import { photos, posts } from "@/db/schema";
import { HttpError, handle, photoSignature } from "@/lib/wall";

type Ctx = { params: Promise<{ id: string }> };

export const GET = (req: Request, { params }: Ctx) =>
  handle(async () => {
    const { id } = await params;
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id))
      throw new HttpError(404, "Не найдено");
    const [row] = await db.select({ data: photos.data, hidden: posts.hidden })
      .from(photos).innerJoin(posts, eq(posts.id, photos.postId))
      .where(eq(photos.id, id));
    const signed =
      !!process.env.MODERATOR_KEY && new URL(req.url).searchParams.get("k") === photoSignature(id);
    if (!row || (row.hidden && !signed)) throw new HttpError(404, "Не найдено");
    return new Response(new Uint8Array(row.data), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  });
