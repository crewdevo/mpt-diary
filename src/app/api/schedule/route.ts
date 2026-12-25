import { getSchedule } from "@/lib/schedule";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// CORS открыт, чтобы статическая версия на GitHub Pages тоже могла читать API.
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "no-store",
};

export async function GET(request: Request) {
  const force = new URL(request.url).searchParams.has("refresh");
  return Response.json(await getSchedule(force), { headers });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers });
}
