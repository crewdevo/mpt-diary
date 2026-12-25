import { handle, parseId, removeEntry, restoreEntry } from "@/lib/wall";

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = (req: Request, { params }: Ctx) =>
  handle(async () => removeEntry(req, "post", parseId((await params).id)));

export const PATCH = (req: Request, { params }: Ctx) =>
  handle(async () => restoreEntry(req, "post", parseId((await params).id)));
