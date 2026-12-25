// Серверное автообновление: сразу после запуска и далее каждые 30 минут,
// даже если приложение никто не открывал.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getSchedule, REFRESH_INTERVAL } = await import("@/lib/schedule");
  const run = () => getSchedule(true).catch((error) => console.error("auto refresh failed", error));
  setTimeout(run, 1000);
  setInterval(run, REFRESH_INTERVAL);
}
