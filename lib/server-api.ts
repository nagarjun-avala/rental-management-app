import "server-only";

/** Server-component fetches (revalidate = 0 means always fresh) for public data (listings, search) go straight to the API. */
const API = process.env.SERVER_API_URL ?? "http://localhost:4000";

export async function serverGet<T>(path: string, revalidate = 30): Promise<{ ok: true; data: T } | { ok: false; status: number }> {
  try {
    const res = await fetch(`${API}${path}`, revalidate > 0 ? { next: { revalidate } } : { cache: "no-store" });
    if (!res.ok) return { ok: false, status: res.status };
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return { ok: false, status: 503 };
  }
}
