import { readState, noStore } from "../lib/store.js";

const POLL_MS = 1000;

// browser view: the bare word, repainted in place
const PAGE = `<!doctype html>
<meta charset="utf-8">
<title>state</title>
<body style="margin:0;font:16px monospace;white-space:pre"><span id="v"></span>
<script>
const v = document.getElementById("v");
async function tick() {
  if (!document.hidden) {
    try {
      const r = await fetch("/raw", { cache: "no-store", signal: AbortSignal.timeout(5000) });
      if (r.ok) v.textContent = await r.text();
    } catch {}
  }
  setTimeout(tick, ${POLL_MS});
}
tick();
</script>`;

export default async function handler(req, res) {
  noStore(res);
  if (req.method !== "GET" && req.method !== "HEAD") return res.status(405).end();

  const wantsPage = !req.query.raw && String(req.headers.accept || "").includes("text/html");
  res.setHeader("Vary", "Accept");

  if (wantsPage) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(PAGE);
  }

  const state = await readState();
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  // fail closed: unreachable store reads as false, flagged by the 503
  if (!state.ok) {
    res.setHeader("x-state-error", state.reason);
    return res.status(503).send("false");
  }
  return res.status(200).send(state.value ? "true" : "false");
}
