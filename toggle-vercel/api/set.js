import { createHash, timingSafeEqual } from "node:crypto";
import { writeState, noStore } from "../lib/store.js";

const digest = (s) => createHash("sha256").update(s).digest();

export default async function handler(req, res) {
  noStore(res);
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  if (req.method !== "POST") return res.status(405).send("method not allowed");

  // no secret configured means nobody can write
  const secret = process.env.TOGGLE_SECRET;
  const given = String(req.headers["x-toggle-secret"] || "");
  if (!secret || !timingSafeEqual(digest(given), digest(secret))) {
    return res.status(401).send("unauthorized");
  }

  const body = String(req.body ?? "").trim();
  if (body !== "true" && body !== "false") return res.status(400).send("bad value");

  const { ok } = await writeState(body === "true");
  if (!ok) return res.status(503).send("store unavailable");
  return res.status(200).send(body);
}
