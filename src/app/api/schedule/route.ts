export const dynamic = "force-dynamic";

const UPSTREAM =
  process.env.SCHEDULE_UPSTREAM ||
  "https://add-animations-and-scheduling-featu.vercel.app/api/schedule";

let saved: { body: string; at: number } | null = null;

// Тот же источник, из которого свежее расписание берёт исходный сайт
export async function GET(req: Request) {
  const force = new URL(req.url).searchParams.has("refresh"),
    age = saved ? Date.now() - saved.at : Infinity;
  if (age > (force ? 30_000 : 300_000)) {
    try {
      const r = await fetch(UPSTREAM + (force ? "?refresh" : ""), {
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      if (!r.ok) throw new Error(String(r.status));
      const data = await r.json();
      if (!data.groups || !data.changes || !data.exams) throw new Error("bad data");
      saved = { body: JSON.stringify(data), at: Date.now() };
    } catch {
      // Клиент сам покажет сохранённую копию
      if (!saved || force)
        return Response.json({ error: "Нет связи с МПТ" }, { status: 502 });
    }
  }
  return new Response(saved!.body, {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
