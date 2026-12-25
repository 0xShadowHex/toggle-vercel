// one key, overwritten in place: there is never an older copy to serve
const KEY = "toggle:state";
const TIMEOUT_MS = 4000;

// the marketplace can prefix variable names (STORAGE_KV_REST_API_URL), match by ending
function env(...endings) {
  for (const ending of endings) {
    const name = Object.keys(process.env).find((k) => k.endsWith(ending));
    if (name && process.env[name]) return process.env[name];
  }
  return undefined;
}

async function redis(command) {
  const url = env("KV_REST_API_URL", "UPSTASH_REDIS_REST_URL");
  const token = env("KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN");
  if (!url || !token) return { ok: false, reason: "env-missing" };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return { ok: false, reason: "store-error" };
    const data = await res.json();
    return data.error ? { ok: false, reason: "store-error" } : { ok: true, result: data.result };
  } catch {
    return { ok: false, reason: "store-error" };
  }
}

export async function readState() {
  const r = await redis(["GET", KEY]);
  return r.ok ? { ok: true, value: r.result === "true" } : r;
}

// read and invert in one step, two flips at once can't cancel into one
const FLIP = `local v = redis.call('GET', KEYS[1]) == 'true' and 'false' or 'true'
redis.call('SET', KEYS[1], v)
return v`;

export async function flipState() {
  const r = await redis(["EVAL", FLIP, "1", KEY]);
  return r.ok ? { ok: true, value: r.result === "true" } : r;
}

// kill every cache layer: browser, proxy, vercel edge
export function noStore(res) {
  res.setHeader("Cache-Control", "no-store, max-age=0, must-revalidate");
  res.setHeader("CDN-Cache-Control", "no-store");
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
}
