


import type { Data } from "@/client/model";
import snapshot from "@/client/schedule.json";
import { fetchChanges, fetchExams, fetchSchedule } from "./mpt";

export const REFRESH_INTERVAL = 30 * 60 * 1000;
// Защита mpt.ru: принудительное обновление не чаще раза в 20 секунд.
const FORCE_COOLDOWN = 20 * 1000;

type State = { data?: Data; running?: Promise<Data>; attempted: number };
const globalState = globalThis as typeof globalThis & { __mptSchedule?: State };
const state: State = (globalState.__mptSchedule ??= { attempted: 0 });

let ready: Promise<unknown> | undefined;


async function load(): Promise<Data | undefined> {
  return (globalThis as { scheduleMemory?: Data }).scheduleMemory;
}

async function store(data: Data) {
  (globalThis as { scheduleMemory?: Data }).scheduleMemory = data;
}

async function update(previous: Data): Promise<Data> {
  const [schedule, changes, exams] = await Promise.allSettled([fetchSchedule(), fetchChanges(), fetchExams()]);
  for (const result of [schedule, changes, exams]) {
    if (result.status === "rejected") console.error("mpt.ru update failed", result.reason);
  }
  const saved = [schedule, changes, exams].map((r) => r.status === "rejected");
  const data: Data = {
    ...previous,
    ...(schedule.status === "fulfilled" ? schedule.value : {}),
    changes: changes.status === "fulfilled" ? changes.value : previous.changes,
    exams: exams.status === "fulfilled" ? exams.value : previous.exams,
    // checked — время последней успешной проверки
    checked: saved.every(Boolean) ? previous.checked : Date.now(),
    saved,
  };
  state.data = data;
  if (!saved.every(Boolean)) await store(data);
  return data;
}

export async function getSchedule(force = false): Promise<Data> {
  if (state.running) return state.running;
  const previous = state.data ?? (await load()) ?? { ...(snapshot as Data), checked: 0, saved: [true, true, true] };
  state.data = previous;
  if (state.running) return state.running;

  const now = Date.now();
  const stale = now - previous.checked >= REFRESH_INTERVAL;
  if ((!force && !stale) || now - state.attempted < FORCE_COOLDOWN) return previous;

  state.attempted = now;
  state.running = update(previous).finally(() => {
    state.running = undefined;
  });
  return state.running;
}
