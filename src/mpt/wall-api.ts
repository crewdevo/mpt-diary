let device = "";

/** Случайный идентификатор браузера: нужен, чтобы удалять своё и ставить одну реакцию */
function deviceId() {
  if (device) return device;
  try {
    device = localStorage.getItem("mpt.device") ?? "";
  } catch {}
  if (!/^[a-f0-9]{32}$/.test(device)) {
    device = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    try {
      localStorage.setItem("mpt.device", device);
    } catch {}
  }
  return device;
}

export const moderatorKey = {
  get: () => sessionStorage.getItem("mpt.mod") ?? "",
  set: (v: string) =>
    v ? sessionStorage.setItem("mpt.mod", v) : sessionStorage.removeItem("mpt.mod"),
};

export async function api<T = unknown>(
  url: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = { "x-device": deviceId() };
  const mod = moderatorKey.get();
  if (mod) headers["x-moderator"] = encodeURIComponent(mod);
  const form = body instanceof FormData;
  if (body && !form) headers["Content-Type"] = "application/json";
  let r: Response;
  try {
    r = await fetch("/api/wall/" + url, {
      method,
      headers,
      cache: "no-store",
      body: form ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Нет связи с сервером. Проверьте интернет.");
  }
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) throw new Error(data?.error || "Не удалось выполнить действие.");
  return data as T;
}
