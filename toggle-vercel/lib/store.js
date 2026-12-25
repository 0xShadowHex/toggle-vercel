// vercel's built-in runtime cache: no database, no env vars
import { getCache } from "@vercel/functions";

const KEY = "toggle-vercel:state";
const TTL_S = 60 * 60 * 24 * 365;

export async function readState() {
  try {
    const v = await getCache().get(KEY);
    return { ok: true, value: v === "true" };   // empty cache reads false
  } catch {
    return { ok: false, reason: "store-error" };
  }
}

export async function flipState() {
  const current = await readState();
  if (!current.ok) return current;
  try {
    await getCache().set(KEY, current.value ? "false" : "true", { ttl: TTL_S });
    return { ok: true, value: !current.value };
  } catch {
    return { ok: false, reason: "store-error" };
  }
}

// kill every cache layer in front of the response: browser, proxy, vercel edge
export function noStore(res) {
  res.setHeader("Cache-Control", "no-store, max-age=0, must-revalidate");
  res.setHeader("CDN-Cache-Control", "no-store");
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
}
