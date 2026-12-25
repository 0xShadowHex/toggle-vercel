import { flipState, noStore } from "../lib/store.js";

export default async function handler(req, res) {
  noStore(res);
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  // post only, so link previews and crawlers can't flip it
  if (req.method !== "POST") return res.status(405).send("method not allowed");

  const state = await flipState();
  if (!state.ok) {
    res.setHeader("x-state-error", state.reason);
    return res.status(503).send("unavailable");
  }
  return res.status(200).send(state.value ? "true" : "false");
}
