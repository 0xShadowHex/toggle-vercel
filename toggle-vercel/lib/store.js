// one key, overwritten in place: there is never an older copy to serve
const KEY = "toggle:state";
const TIMEOUT_MS = 4000;

async function redis(command) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return { ok: false };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return { ok: false };
    const data = await res.json();
    return data.error ? { ok: false } : { ok: true, result: data.result };
  } catch {
    return { ok: false };
  }
}

export async function readState() {
  const r = await redis(["GET", KEY]);
  return r.ok ? { ok: true, value: r.result === "true" } : { ok: false };
}

export async function writeState(value) {
  const r = await redis(["SET", KEY, value ? "true" : "false"]);
  return { ok: r.ok };
}

// kill every cache layer: browser, proxy, vercel edge
export function noStore(res) {
  res.setHeader("Cache-Control", "no-store, max-age=0, must-revalidate");
  res.setHeader("CDN-Cache-Control", "no-store");
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
}
