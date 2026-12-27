/* =====================================================================
   AJFX mailer: a tiny Cloudflare Worker that sends account emails
   through Resend.

   The website calls  POST /notify  { type, id }  with the member's
   Firebase login token. The Worker:
     1. checks the token is a real, current AJFX login,
     2. reads the record from Firestore *with that same login*, so the
        database rules decide what it may see (a member can only trigger
        emails about their own payout; only admins can trigger the
        "receipt approved / payout paid / payout rejected / won" emails),
     3. sends one email to the member it belongs to.

   Secrets (set with `wrangler secret put`, never in this file):
     RESEND_API_KEY
   ===================================================================== */

import { countdownGif } from "./timer.js";

const PROJECT = "ajfx-rewards";
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const FROM = "AJFX Rewards <rewards@anuragjat.com>";
const SITE = "https://ajfx.anuragjat.com";
const DISCORD = "https://discord.gg/mJKdh3bvYn";
const ORIGINS = ["https://ajfx.anuragjat.com", "http://localhost:5517", "http://127.0.0.1:5517"];
const POINT_INR = 1, POINT_USD = 0.01;

// People only see messages we wrote (they carry a status). Anything else is logged for us and shown as a plain "try again".
const problem = e => { if (!e.status) console.error(e && e.stack || e); return { error: e.status ? e.message : "Something went wrong. Try again." }; };

export default {
  async fetch(req, env) {
    const origin = req.headers.get("origin") || "";
    const cors = { "access-control-allow-origin": ORIGINS.includes(origin) ? origin : ORIGINS[0], "access-control-allow-headers": "authorization, content-type, x-dev-admin", "access-control-allow-methods": "POST, OPTIONS", vary: "origin" };
    const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    if (req.method === "GET" && url.pathname === "/") return reply(200, { ok: true, service: "ajfx-mailer" });
    /* Countdown picture for offer emails: /timer/<end, unix seconds>.gif. Drawn when the email is opened, so it must never be cached. */
    const tm = /^\/timer\/(\d{10})\.gif$/.exec(url.pathname);
    if (tm && (req.method === "GET" || req.method === "HEAD")) {
      return new Response(req.method === "HEAD" ? null : countdownGif(+tm[1] * 1000), { headers: { "content-type": "image/gif", "cache-control": "no-store, no-cache, must-revalidate, max-age=0", expires: "0", pragma: "no-cache" } });
    }
    if (url.pathname.startsWith("/support/")) {
      if (req.method === "GET" && url.pathname.startsWith("/support/f/")) return supportFile(req, url, env);
      if (req.method !== "POST") return reply(404, { error: "not found" });
      if (!ORIGINS.includes(origin)) return reply(403, { error: "origin not allowed" });
      try { return reply(200, await supportRoute(url, req, env)); }
      catch (e) { return reply(e.status || 500, problem(e)); }
    }
    if (req.method !== "POST" || !["/notify", "/spin", "/spin/me", "/spin/list", "/spin/credit", "/firmlogo", "/readpayout"].includes(url.pathname)) return reply(404, { error: "not found" });
    if (!ORIGINS.includes(origin)) return reply(403, { error: "origin not allowed" });
    if (url.pathname === "/readpayout") {
      try {
        const me = await verifyFirebaseToken((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""));
        const day = new Date().toISOString().slice(0, 10), ck = `read:${me.uid}:${day}`, used = +(await env.SPINS.get(ck)) || 0;
        if (used >= 40) return reply(429, { error: "Auto-fill limit reached for today. Fill the details by hand." });
        await env.SPINS.put(ck, String(used + 1), { expirationTtl: 172800 });
        const b = await req.json().catch(() => ({})), img = String(b.img || "");
        if (!/^data:image\/(jpeg|png|webp);base64,/.test(img) || img.length > 1500000) return reply(400, { error: "bad image" });
        return reply(200, await readPayout(env, img));
      } catch (e) { return reply(e.status || 500, problem(e)); }
    }
    if (url.pathname === "/firmlogo") {
      try {
        const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
        const me = await verifyFirebaseToken(token);
        if (!(await fsGet(`admins/${me.uid}`, token))) return reply(403, { error: "admins only" });
        const b = await req.json().catch(() => ({}));
        return reply(200, await findFirm(String(b.name || "").slice(0, 40), String(b.domain || "").slice(0, 80)));
      } catch (e) { return reply(e.status || 500, problem(e)); }
    }
    if (url.pathname.startsWith("/spin")) {
      try { return reply(200, await spinRoute(url.pathname, req, env)); }
      catch (e) { return reply(e.status || 500, problem(e)); }
    }

    try {
      const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const me = await verifyFirebaseToken(token);
      const { type, id, cert } = await req.json();
      if (!/^[A-Za-z0-9_-]{4,64}$/.test(String(id || ""))) return reply(400, { error: "bad id" });
      const get = path => fsGet(path, token);
      const isAdmin = async () => !!(await get(`admins/${me.uid}`));
      const send = (to, subject, html, files) => resend(env, to, subject, html, files);
      const ago = ms => Date.now() - ms;

      if (type === "payout_requested") {
        const r = await get(`redemptions/${id}`);
        if (!r || r.uid !== me.uid || r.status !== "pending" || ago(r.created) > 15 * 60e3) return reply(409, { error: "not sendable" });
        if (!me.email || !(await once(env, `payout_requested:${id}`, me.uid, 5))) return reply(200, { sent: 0 });
        await send(me.email, `Payout requested: ${money(r)}`, payoutRequested(r));
        return reply(200, { sent: 1 });
      }

      if (type === "welcome") {
        const u = await get(`users/${me.uid}`);
        if (id !== me.uid || !u || !me.email || !u.joined || ago(u.joined) > 15 * 60e3) return reply(409, { error: "not sendable" });
        if (!(await once(env, `welcome:${me.uid}`, me.uid, 5))) return reply(200, { sent: 0 });
        await send(me.email, "Welcome to AJFX 👋", welcome(u));
        return reply(200, { sent: 1 });
      }

      if (!(await isAdmin())) return reply(403, { error: "admins only" });

      // Only when a receipt is approved, once per receipt. Bonus, referral and other point changes send nothing.
      if (type === "claim_approved") {
        const c = await get(`claims/${id}`);
        if (!c || c.status !== "approved" || !(c.points > 0) || !c.email) return reply(409, { error: "not sendable" });
        if (!(await once(env, `claim_approved:${id}`, `receipts:${c.uid}`, 50))) return reply(200, { sent: 0 }); // counted apart from the member's own 5 a day
        await send(c.email, `Your ${pts(c.points)} approved ✅`, claimApproved(c));
        return reply(200, { sent: 1 });
      }
      if (type === "payout_paid" || type === "payout_rejected") {
        const r = await get(`redemptions/${id}`);
        const want = type === "payout_paid" ? "paid" : "rejected";
        if (!r || r.status !== want) return reply(409, { error: "status mismatch" });
        const m = want === "paid" && typeof cert === "string" && cert.length < 4e6 && /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(cert);
        const files = m ? [{ filename: `AJFX-${id.slice(0, 6).toUpperCase()}-payout-certificate.${m[1] === "png" ? "png" : "jpg"}`, content: m[2] }] : null;
        await send(r.email, want === "paid" ? `Payout approved and paid ✅ ${money(r)}` : "Your payout request was declined", want === "paid" ? payoutPaid(r, !!files) : payoutRejected(r), files);
        return reply(200, { sent: 1 });
      }
      if (type === "giveaway_won") {
        const g = await get(`giveaways/${id}`);
        if (!g || !Array.isArray(g.winners) || !g.winners.length) return reply(409, { error: "no winners" });
        let n = 0;
        for (const w of g.winners) {
          const u = await get(`users/${w.uid}`);
          if (u && u.email) { await send(u.email, `🎉 You won: ${g.prize}`, giveawayWon(g, u)); n++; }
        }
        return reply(200, { sent: n });
      }
      return reply(400, { error: "unknown type" });
    } catch (e) {
      return reply(e.status || 500, problem(e));
    }
  },
};

/* ---------- Spin & Win ----------
   One free spin for every account a member bought (every approved receipt).
   The prize is drawn here with crypto randomness, never in the browser.
   1. Spin number n is locked in Firestore as spinLocks/{uid}_{n} with "must not exist yet",
      so the same spin can't be used twice, even if it is sent many times at once.
   2. Results are kept in KV (only this worker can write it), so nobody can fake a prize. */
const JACKPOTS = [["acct100k", "FREE $100K account"], ["acct50k", "FREE $50K account"], ["acct10k", "FREE $10K account"], ["acct5k", "FREE $5K account"]];
const OFFER_FIRMS = ["fundednext", "fundingpips", "ftm", "blueguardian", "nextlevelfunded", "earn2trade"];
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
/* The chances live in the private SPIN_ODDS setting (npx wrangler secret put SPIN_ODDS), not in this public file.
   No valid setting = no spin, and the member keeps it. */
function spinOdds(env) {
  let o = null; try { o = JSON.parse(env.SPIN_ODDS); } catch (e) {}
  const keys = [...JACKPOTS.map(j => j[0]), "pts50", "pts100", "extraSmall", "extraBig"];
  if (!o || keys.some(k => typeof o[k] !== "number" || !(o[k] >= 0 && o[k] <= 1))) throw Object.assign(new Error("The wheel is being updated. Try again in a few minutes. Your spin is safe."), { status: 503 });
  return o;
}
function drawPrize(o) {
  let r = rand(), acc = 0;
  for (const [kind, label] of JACKPOTS) { acc += o[kind]; if (r < acc) return { kind, label, points: 0 }; }
  r = rand();
  if (r < o.pts100) return { kind: "pts100", points: 100, label: "+100 points" };
  if (r < o.pts100 + o.pts50) return { kind: "pts50", points: 50, label: "+50 points" };
  // exclusive deal, sometimes with 1-100% extra points on the member's next purchase
  r = rand();
  const boost = r < o.extraBig ? 6 + Math.floor(rand() * 95) : r < o.extraBig + o.extraSmall ? 1 + Math.floor(rand() * 5) : 0;
  return { kind: "offer", firm: OFFER_FIRMS[Math.floor(rand() * OFFER_FIRMS.length)], points: 0, label: boost ? `Exclusive deal + ${boost}% extra points` : "Exclusive deal", ...(boost ? { boost } : {}) };
}
async function approvedAccounts(uid, token) {
  const r = await fetch(`${FS}:runQuery`, { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "claims" }], where: { fieldFilter: { field: { fieldPath: "uid" }, op: "EQUAL", value: { stringValue: uid } } }, select: { fields: [{ fieldPath: "status" }] }, limit: 1000 } }) });
  if (!r.ok) throw new Error("couldn't check your accounts (" + r.status + ")");
  return (await r.json()).filter(x => x.document && x.document.fields && x.document.fields.status && x.document.fields.status.stringValue === "approved").length;
}
async function mySpins(env, uid) {
  const out = []; let cursor;
  do { const l = await env.SPINS.list({ prefix: `spin:${uid}:`, cursor }); cursor = l.list_complete ? null : l.cursor;
    for (const k of l.keys) { const v = await env.SPINS.get(k.name, "json"); if (v) out.push(v); } } while (cursor);
  return out.sort((a, b) => a.n - b.n);
}
async function spinRoute(path, req, env) {
  if (!env.SPINS) throw new Error("spin storage missing");
  const odds = path === "/spin" ? spinOdds(env) : null;   // checked first, long before the spin is locked
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const me = await verifyFirebaseToken(token);
  const body = await req.json().catch(() => ({}));
  if (path === "/spin/me" || path === "/spin") {
    const [earned, used] = await Promise.all([approvedAccounts(me.uid, token), mySpins(env, me.uid)]);
    if (path === "/spin/me") return { earned, spins: used, left: Math.max(0, earned - used.length) };
    if (used.length >= earned) throw Object.assign(new Error(earned ? "You've used all your spins. Buy another account with code AJFX to get one more." : "Buy a challenge with code AJFX and send your receipt to get a free spin."), { status: 409 });
    const n = used.length + 1;
    const lock = await fetch(`${FS}:commit`, {
      method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ writes: [{ update: { name: `projects/${PROJECT}/databases/(default)/documents/spinLocks/${me.uid}_${n}`, fields: { uid: { stringValue: me.uid } } },
        updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } }] }) });
    if (!lock.ok) throw Object.assign(new Error("That spin was already used. Refresh the page."), { status: 409 });
    const u = await fsGet(`users/${me.uid}`, token) || {};
    const spin = { key: `spin:${me.uid}:${n}`, n, uid: me.uid, email: me.email || u.email || "", name: u.name || "", ...drawPrize(odds), at: Date.now(), credited: false };
    await env.SPINS.put(spin.key, JSON.stringify(spin));
    if (spin.kind.startsWith("acct") && spin.email) {
      try { await resend(env, spin.email, `🎉 You won a ${spin.label} on the AJFX wheel!`, spinWon(spin)); } catch (e) {}
    }
    return { spin, earned, left: earned - n };
  }
  if (!(await fsGet(`admins/${me.uid}`, token))) throw Object.assign(new Error("admins only"), { status: 403 });
  if (path === "/spin/list") {
    const out = []; let cursor;
    do { const l = await env.SPINS.list({ prefix: "spin:", cursor }); cursor = l.list_complete ? null : l.cursor;
      for (const k of l.keys) { const v = await env.SPINS.get(k.name, "json"); if (v) out.push(v); } } while (cursor);
    return { spins: out.sort((a, b) => b.at - a.at) };
  }
  if (path === "/spin/credit") {
    const key = String(body.key || ""); if (!/^spin:[\w-]+:\d+$/.test(key)) throw Object.assign(new Error("bad spin"), { status: 400 });
    const v = await env.SPINS.get(key, "json");
    if (!v) throw Object.assign(new Error("no spin"), { status: 404 });
    v.credited = true; v.creditedAt = Date.now(); await env.SPINS.put(key, JSON.stringify(v));
    return { ok: true };
  }
  throw Object.assign(new Error("not found"), { status: 404 });
}

/* ---------- Firebase login check (RS256 JWT, Google's public keys) ---------- */
let keyCache = { at: 0, keys: null };
async function googleKeys() {
  if (keyCache.keys && Date.now() - keyCache.at < 3600e3) return keyCache.keys;
  const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
  keyCache = { at: Date.now(), keys: (await r.json()).keys };
  return keyCache.keys;
}
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function verifyFirebaseToken(token) {
  const fail = () => Object.assign(new Error("not logged in"), { status: 401 });
  const parts = String(token).split(".");
  if (parts.length !== 3) throw fail();
  let head, body, sig;
  try { head = JSON.parse(new TextDecoder().decode(b64u(parts[0]))); body = JSON.parse(new TextDecoder().decode(b64u(parts[1]))); sig = b64u(parts[2]); } catch (e) { throw fail(); }
  const jwk = (await googleKeys()).find(k => k.kid === head.kid);
  if (!jwk || head.alg !== "RS256") throw fail();
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, new TextEncoder().encode(parts[0] + "." + parts[1]));
  const now = Date.now() / 1000;
  if (!ok || body.aud !== PROJECT || body.iss !== `https://securetoken.google.com/${PROJECT}` || body.exp < now || !body.sub) throw fail();
  return { uid: body.sub, email: body.email };
}

/* ---------- Firestore read, as the logged-in user ---------- */
async function fsGet(path, token) {
  const r = await fetch(`${FS}/${path}`, { headers: { authorization: "Bearer " + token } });
  if (r.status === 404 || r.status === 403) return null;
  if (!r.ok) throw new Error("database read failed (" + r.status + ")");
  const d = await r.json();
  return decode({ mapValue: { fields: d.fields || {} } });
}
function decode(v) {
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return +v.integerValue;
  if ("doubleValue" in v) return +v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return Date.parse(v.timestampValue);
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(decode);
  if ("mapValue" in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = decode(x); return o; }
  return null;
}

/* Automatic emails go out once per event, at most `perDay` per member, and only to the email they log in with.
   (Without this, one login could make us email the same address over and over.) */
async function once(env, key, uid, perDay) {
  const now = Date.now();
  const n = await env.SUPPORT.prepare("SELECT COUNT(*) AS n FROM sent WHERE uid = ? AND at > ?").bind(uid, now - 86400e3).first();
  if (n.n >= perDay) return false;
  const r = await env.SUPPORT.prepare("INSERT OR IGNORE INTO sent (k, uid, at) VALUES (?,?,?)").bind(key, uid, now).run();
  return r.meta.changes === 1;
}

/* ---------- Resend ---------- */
async function resend(env, to, subject, html, files) {
  if (!env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is not set");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject: String(subject).replace(/\s+/g, " ").slice(0, 200), html, ...(files ? { attachments: files } : {}) }),
  });
  if (!r.ok) throw new Error("email failed: " + (await r.text()).slice(0, 200));
}

/* ---------- email designs ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = n => "₹" + Math.round(+n).toLocaleString("en-IN");
const usd = n => "$" + (+n).toFixed(2);
const METHODS = { upi: "UPI", bank: "Bank transfer", bep20: "USDT (BEP20)", usdt: "USDT (TRC20)", paypal: "PayPal" };
const isInr = m => m === "upi" || m === "bank";
const money = r => isInr(r.method) ? inr(r.points * POINT_INR) : usd(r.points * POINT_USD); // from the points, never from a number the member's browser sent
const mask = a => { a = String(a || ""); return a.length > 16 ? a.slice(0, 8) + "…" + a.slice(-4) : a; };
const pts = n => `${(+n).toLocaleString("en-IN")} ${+n === 1 ? "point is" : "points are"}`;
const first = n => String(n || "trader").trim().split(/\s+/)[0];

function layout({ tag, color = "#00dfff", title, intro, rows = [], note = "", cta = { text: "Open my dashboard", href: SITE + "/dashboard.html" } }) {
  const tr = rows.map(([k, v]) => `<tr><td style="padding:10px 0;border-top:1px solid #1f2a33;color:#8fa3b0;font-size:14px">${esc(k)}</td><td align="right" style="padding:10px 0;border-top:1px solid #1f2a33;color:#ffffff;font-size:14px;font-weight:600">${v}</td></tr>`).join("");
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#050507">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#050507;padding:28px 12px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
  <tr><td style="padding:0 4px 18px"><span style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-.5px">AJ<span style="color:#00dfff">FX</span></span></td></tr>
  <tr><td style="background:#0c1116;border:1px solid #1c2a33;border-radius:18px;padding:28px 26px">
    <span style="display:inline-block;font:700 11px/1 monospace;letter-spacing:1px;text-transform:uppercase;color:${color};border:1px solid ${color};border-radius:99px;padding:6px 10px">${esc(tag)}</span>
    <h1 style="margin:16px 0 8px;font-size:24px;line-height:1.25;color:#ffffff">${title}</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#c5d3db">${intro}</p>
    ${tr ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px">${tr}</table>` : ""}
    ${note ? `<p style="margin:0 0 20px;font-size:13px;line-height:1.6;color:#8fa3b0">${note}</p>` : ""}
    <a href="${cta.href}" style="display:inline-block;background:#ffffff;color:#050507;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:99px">${esc(cta.text)}</a>
  </td></tr>
  <tr><td style="padding:18px 6px;font-size:12px;line-height:1.6;color:#6b7c88">Questions? Ask in <a href="${DISCORD}" style="color:#00dfff">our Discord</a>. You're getting this because you have an AJFX rewards account at <a href="${SITE}" style="color:#00dfff">ajfx.anuragjat.com</a>.</td></tr>
</table></td></tr></table></body></html>`;
}

const welcome = u => layout({ tag: "Welcome", color: "#b79cff", title: `Welcome to AJFX, ${esc(first(u.name))} 👋`,
  intro: "Your account is ready. Use code <b style=\"color:#fff\">AJFX</b> at checkout with any of our prop firms, send your receipt, and collect reward points you can cash out.",
  rows: [["Your code", "AJFX"], ["Earn", "100 points for every $15 spent"], ["1 point", "₹1 by UPI or bank"], ["Cash out from", "50 points by UPI, 1,000 by bank or USDT"]],
  note: "Your points update live on your dashboard. We'll email you when a receipt is approved, when you request a payout and when it's paid.", cta: { text: "Pick a prop firm", href: SITE + "/#firms" } });
const claimApproved = c => layout({ tag: "Receipt approved", color: "#5cf0a8", title: `Your ${pts(c.points)} approved ✅`,
  intro: `Hi ${esc(first(c.name))}, we checked your receipt and added the points to your balance.`,
  rows: [["Points added", "+" + (+c.points).toLocaleString("en-IN")], ["Worth", `${inr(c.points * POINT_INR)} by UPI or bank, or ${usd(c.points * POINT_USD)} in USDT`], ["Prop firm", esc(c.firmName || c.firm)], ["Challenge", esc(c.challenge)]].filter(r => r[1]),
  note: "You can cash out from 50 points by UPI, or from 1,000 points by bank transfer or USDT. This receipt also gives you 1 free spin on the Spin & Win wheel.",
  cta: { text: "See my points", href: SITE + "/dashboard.html" } });
const payoutRequested = r => layout({ tag: "Payout requested", title: `We got your payout request for ${money(r)}`,
  intro: `Hi ${esc(first(r.name))}, your request is in. We check and send payouts by hand, usually within 3 working days.`,
  rows: [["Amount", money(r)], ["Points used", r.points], ["Paid to", esc(METHODS[r.method] || r.method)], ["Details", esc(mask(r.address))], ["Status", "Under review"]],
  note: "If any of these details are wrong, message us on Discord before it's paid: payments to a wrong account can't be reversed." });
const payoutPaid = (r, cert) => layout({ tag: "Approved and paid", color: "#5cf0a8", title: `Your ${money(r)} payout is approved and paid ✅`,
  intro: `Hi ${esc(first(r.name))}, we approved your payout and sent the money.`,
  rows: [["Amount", money(r)], ["Points used", r.points], ["Paid to", esc(METHODS[r.method] || r.method)], ["Details", esc(mask(r.address))], ["Status", "Approved and paid"]],
  note: (cert ? "🏆 Your payout certificate is attached. You can also download it any time from your dashboard. " : "") + (isInr(r.method) ? "UPI arrives in minutes; bank transfers can take up to a working day." : "USDT is sent on BNB Smart Chain (BEP20). It can take a few minutes to show in your wallet.") });
const payoutRejected = r => layout({ tag: "Payout declined", color: "#ff8a8a", title: "Your payout request was declined",
  intro: `Hi ${esc(first(r.name))}, we couldn't send this payout. <b style="color:#fff">Your ${r.points} points are back in your balance</b>, so you can request again.`,
  rows: [["Amount", money(r)], ["Reason", esc(r.note || "Not given")]] });
const spinWon = s => layout({ tag: "Spin & Win", color: "#ffd84d", title: `🎉 You won a ${esc(s.label)}!`,
  intro: `Congratulations ${esc(first(s.name))}! You hit the jackpot on the AJFX wheel.`,
  rows: [["Prize", esc(s.label)], ["Account", esc(s.email)]], note: "We'll email you within 2 working days with the details to claim your account. You can also message us on Discord.",
  cta: { text: "Open my dashboard", href: SITE + "/dashboard.html" } });
const giveawayWon = (g, u) => layout({ tag: "Giveaway winner", color: "#ff9ee0", title: `🎉 You won the ${esc(g.title)}!`,
  intro: `Congratulations ${esc(first(u.name))}! You were drawn as a winner.`,
  rows: [["Prize", esc(g.prize)]], note: "We'll contact you about your prize. You can also message us on Discord.", cta: { text: "See the giveaway", href: SITE + "/dashboard.html" } });

/* ---------- find a prop firm's website and logo from its name (admin only) ----------
   Tries the domains the firm name points to (qtfunded.com, tradeify.co …), keeps the ones
   whose page is about the firm, then takes the site's own app icon (or Google's copy of it). */
const UA = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36" };
const GENERIC = ["funded", "fund", "funding", "capital", "trader", "traders", "trading", "prop", "firm", "futures", "markets", "fx", "the"];
async function findFirm(name, domain) {
  const w = name.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean), full = w.join(""), core = w.filter(x => !GENERIC.includes(x)).join("");
  if (full.length < 2 && !domain) throw Object.assign(new Error("Enter the firm name"), { status: 400 });
  let cands;
  if (domain) cands = [{ d: domain.replace(/^https?:\/\//i, "").replace(/[/?#].*$/, "").toLowerCase(), rank: 0 }];
  else {
    const tlds = ["com", "co", "io", "net", "app"];
    cands = [...new Set([full, w.join("-")])].flatMap(b => tlds.map((t, i) => ({ d: `${b}.${t}`, rank: i })));
    if (core && core !== full && core.length >= 3) cands.push(...tlds.map((t, i) => ({ d: `${core}.${t}`, rank: 10 + i, strict: true })));
  }
  const look = await Promise.all(cands.map(async c => {
    try {
      const r = await fetch("https://" + c.d, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(7000) });
      if (!r.ok) return null;
      const h = (await r.text()).slice(0, 300000), low = h.toLowerCase();
      if (/domain (is )?for sale|buy this domain|parked/i.test(h.slice(0, 20000))) return null;
      const title = ((h.match(/<title[^>]*>([^<]*)/i) || [])[1] || "").replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&amp;/g, "&").trim();
      const about = /prop(rietary)? (trading )?firm|funded (trader|account)|challenge|payout|evaluation/.test(low);
      const named = (title + " " + ((h.match(/og:site_name"\s+content="([^"]*)/i) || [])[1] || "")).toLowerCase().replace(/[^a-z0-9]/g, "");
      if (c.strict && !(about && named.includes(core))) return null;
      const icons = [...h.matchAll(/<link[^>]+>/gi)].map(m => m[0]).filter(t => /rel=["'][^"']*(apple-touch-icon|icon)[^"']*["']/i.test(t))
        .map(t => ({ href: (t.match(/href=["']([^"']+)/i) || [])[1], apple: /apple-touch/i.test(t), size: +((t.match(/sizes=["'](\d+)/i) || [])[1] || 0) })).filter(i => i.href);
      icons.sort((a, b) => (b.apple - a.apple) || (b.size - a.size));
      return { ...c, host: new URL(r.url).hostname.replace(/^www\./, ""), base: r.url, title: title.slice(0, 90), about, score: c.rank - (about ? 5 : 0) - (named.includes(full) ? 5 : 0), icons };
    } catch (e) { return null; }
  }));
  const sites = look.filter(Boolean).sort((a, b) => a.score - b.score);
  if (!sites.length) return { found: false, tried: cands.map(c => c.d) };
  const s = sites[0];
  const urls = s.icons.slice(0, 3).map(i => new URL(i.href, s.base).href).concat([`https://www.google.com/s2/favicons?domain=${s.host}&sz=256`, `https://www.google.com/s2/favicons?domain=${s.d}&sz=256`]);
  let logo = "";
  for (const u of urls) {
    try {
      const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(7000) }), type = (r.headers.get("content-type") || "").split(";")[0];
      if (!r.ok || !/^image\/(png|jpeg|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon)$/.test(type)) continue;
      const buf = new Uint8Array(await r.arrayBuffer()); if (buf.length < 300 || buf.length > 400000) continue;
      let bin = ""; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode(...buf.subarray(i, i + 8192));
      logo = `data:${type};base64,${btoa(bin)}`; break;
    } catch (e) {}
  }
  return { found: true, domain: s.host, title: s.title, about: s.about, logo, others: sites.slice(1, 4).map(x => x.host) };
}

/* ---------- read a payout certificate with Cloudflare AI: firm, amount, date ---------- */
async function readPayout(env, img) {
  const prompt = 'This image is a payout certificate or payout screenshot from a prop trading firm. Reply with JSON only: '
    + '{"firm": prop firm name or null, "amount": payout amount in US dollars as a number or null, "date": payout date as YYYY-MM-DD or null, "isPayout": true if it shows money paid to the trader, "lifetime": true only if the main title or headline amount is a lifetime, all-time, overall or total-payouts figure}. '
    + 'A certificate for one reward, payout or withdrawal is not lifetime, even if it also lists a small "total rewards" line. '
    + 'Amount is the main money paid out (not account size, not a phase pass). Date: the payout, paid-out or processed date, else the certificate date. '
    + 'Write dates as YYYY-MM-DD; read 01/06/2026 style dates as day/month/year.';
  const r = await env.AI.run("@cf/mistralai/mistral-small-3.1-24b-instruct", { messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: img } }] }], max_tokens: 200, temperature: 0 });
  let o = r && r.response; if (typeof o === "string") { const m = o.match(/\{[\s\S]*\}/); try { o = m ? JSON.parse(m[0]) : {}; } catch (e) { o = {}; } } o = o || {};
  const amount = Math.round(+o.amount * 100) / 100, today = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || "") && o.date <= today && o.date >= "2015-01-01" ? o.date : null;
  const firm = typeof o.firm === "string" ? o.firm.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[._]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 40) : null;
  return { firm: firm && firm.length >= 2 ? firm : null, amount: amount > 0 && amount < 1e7 ? amount : null, date, isPayout: o.isPayout !== false, lifetime: o.lifetime === true };
}


/* =====================================================================
   Support chat. Tickets and messages live in D1 (env.SUPPORT), files in
   R2 (env.FILES). Anyone can open a ticket (guests get a secret key that
   their browser keeps); signed-in members also see their tickets on any
   device. Only admins (admins/{uid} in Firestore) see every ticket.
   Files: only pictures, PDFs, voice notes and videos, max 30 MB, checked
   by their real bytes (not the name), and served so a browser can never
   run them as a page or script.
   ===================================================================== */
const MAX_FILE = 30 * 1024 * 1024, STORE_CAP = 8 * 1024 ** 3, KEEP_DAYS = 90;
const DAY_PER_PERSON = 300 * 1024 * 1024; // files one person (one internet connection) can send per day
const ALERTS_PER_DAY = 30;                // "new chat" emails to us per day; past that, chats still show in the inbox
const bad = (m, status = 400) => Object.assign(new Error(m), { status });
const rid = (n = 18) => { const b = crypto.getRandomValues(new Uint8Array(n)); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const clip = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);

/* One home or phone connection owns a whole block of IPv6 addresses, so limits count the block (/64), not the single address. */
function ipGroup(ip) {
  if (!ip.includes(":") || /^::ffff:\d+\./i.test(ip)) return ip;
  const [a, b] = ip.toLowerCase().split("::"), l = a ? a.split(":") : [], r = b ? b.split(":") : [];
  const full = b === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill("0"), ...r];
  return full.slice(0, 4).map(x => x.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

/* Work out what a file really is from its first bytes. Anything not on this list is refused. */
function sniff(b) {
  const at = (i, ...xs) => xs.every((x, j) => b[i + j] === x), str = (i, t) => [...t].every((c, j) => b[i + j] === c.charCodeAt(0));
  if (at(0, 0xff, 0xd8, 0xff)) return ["image/jpeg", "image"];
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return ["image/png", "image"];
  if (str(0, "GIF87a") || str(0, "GIF89a")) return ["image/gif", "image"];
  if (str(0, "RIFF") && str(8, "WEBP")) return ["image/webp", "image"];
  if (str(0, "RIFF") && str(8, "WAVE")) return ["audio/wav", "audio"];
  if (str(0, "%PDF-")) return ["application/pdf", "pdf"];
  if (str(0, "OggS")) return ["audio/ogg", "audio"];
  if (str(0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06))) return ["audio/mpeg", "audio"];
  if (at(0, 0x1a, 0x45, 0xdf, 0xa3)) return ["video/webm", "video"];
  if (str(4, "ftyp")) {
    const brand = String.fromCharCode(...b.slice(8, 12));
    if (/^M4A |^M4B /.test(brand)) return ["audio/mp4", "audio"];
    if (brand === "qt  ") return ["video/quicktime", "video"];
    if (/^(isom|iso\d|mp41|mp42|avc1|dash|MSNV|3gp\d|3g2\w|mmp4|f4v |M4V )/.test(brand)) return ["video/mp4", "video"];
  }
  return null;
}

async function supportRoute(url, req, env) {
  const db = env.SUPPORT; if (!db) throw bad("Support isn't set up yet.", 503);
  const path = url.pathname.slice("/support/".length);
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const me = token ? await verifyFirebaseToken(token) : null;
  // DEV_ADMIN is only set in .dev.vars for local testing (never deployed), so the inbox can be tried without a real admin login.
  const local = /^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  const isAdmin = async () => !!(local && env.DEV_ADMIN && req.headers.get("x-dev-admin") === env.DEV_ADMIN) || !!(me && await fsGet(`admins/${me.uid}`, token));
  const ip = ipGroup(req.headers.get("cf-connecting-ip") || "");
  const now = Date.now();
  const one = (q, ...a) => db.prepare(q).bind(...a).first();
  const all = async (q, ...a) => (await db.prepare(q).bind(...a).all()).results || [];
  const run = (q, ...a) => db.prepare(q).bind(...a).run();
  /* ticket the caller may use: admin, its signed-in owner, or anyone holding its key */
  const ticketFor = async (id, key, admin) => {
    const t = await one("SELECT * FROM tickets WHERE id = ?", String(id || ""));
    if (!t) throw bad("Chat not found.", 404);
    if (admin || (me && t.uid && t.uid === me.uid) || (key && key === t.key)) return t;
    throw bad("Chat not found.", 404);
  };
  const pub = (t, withKey) => ({ id: t.id, key: withKey ? t.key : undefined, name: t.name, email: t.email, subject: t.subject, status: t.status, created: t.created, updated: t.updated, last_from: t.last_from, unread_admin: t.unread_admin, unread_user: t.unread_user, member: !!t.uid });
  const msgs = async (tid, since) => (await all("SELECT m.id, m.sender, m.text, m.created, f.id AS fid, f.mime, f.kind, f.size, f.name FROM messages m LEFT JOIN files f ON f.id = m.file WHERE m.ticket = ? AND m.id > ? ORDER BY m.id LIMIT 500", tid, +since || 0))
    .map(m => ({ id: m.id, from: m.sender, text: m.text || "", at: m.created, file: m.fid ? (now - m.created > KEEP_DAYS * 86400e3 ? { expired: true, kind: m.kind, name: m.name } : { id: m.fid, mime: m.mime, kind: m.kind, size: m.size, name: m.name }) : null }));

  /* ---- upload a file (raw body). Returns a file id to attach to the next message. ---- */
  if (path === "upload") {
    if (!env.FILES) throw bad("File uploads are being switched on. For now, send text.", 503);
    const admin = url.searchParams.get("admin") === "1" && await isAdmin();
    const t = await ticketFor(url.searchParams.get("id"), url.searchParams.get("key"), admin);
    const len = +req.headers.get("content-length") || 0;
    if (!len) throw bad("Empty file.");
    if (len > MAX_FILE) throw bad("Files can be up to 30 MB.", 413);
    if (!admin) { const n = await one("SELECT COUNT(*) AS n FROM files WHERE ticket = ? AND created > ?", t.id, now - 3600e3); if (n.n >= 20) throw bad("Too many files in the last hour. Try again later.", 429);
      const d = await one("SELECT COALESCE(SUM(f.size), 0) AS s FROM files f JOIN tickets t ON t.id = f.ticket WHERE f.created > ? AND (t.id = ? OR t.ip = ?)", now - 86400e3, t.id, t.ip || t.id);
      if (d.s + len > DAY_PER_PERSON) throw bad("You've sent a lot of files today. Please try again tomorrow, or send a link.", 429); }
    // stay inside R2's free 10 GB: files are kept 90 days (bucket lifecycle rule), and uploads pause past 8 GB
    const used = await one("SELECT COALESCE(SUM(size), 0) AS s FROM files WHERE created > ?", now - KEEP_DAYS * 86400e3);
    if (used.s + len > STORE_CAP) throw bad("File storage is full right now. Please describe it in text, or send a link.", 507);
    const buf = new Uint8Array(await req.arrayBuffer());
    if (buf.length > MAX_FILE) throw bad("Files can be up to 30 MB.", 413);
    let kind = sniff(buf);
    if (kind && url.searchParams.get("kind") === "audio" && kind[1] === "video") kind = [kind[0].replace("video/", "audio/").replace("quicktime", "mp4"), "audio"]; // voice notes come as WebM/MP4 audio
    if (!kind) throw bad("This file type isn't allowed. Send a photo (JPG, PNG, WebP, GIF), a PDF, a voice note or a video (MP4, MOV, WebM).", 415);
    const id = rid(), name = clip(url.searchParams.get("name"), 80).replace(/[^\w .()\-]/g, "_") || kind[1];
    await env.FILES.put(id, buf, { httpMetadata: { contentType: kind[0] } });
    await run("INSERT INTO files (id, ticket, mime, kind, size, name, used, created) VALUES (?,?,?,?,?,?,0,?)", id, t.id, kind[0], kind[1], buf.length, name, now);
    return { file: { id, mime: kind[0], kind: kind[1], size: buf.length, name } };
  }

  const body = await req.json().catch(() => ({}));

  /* ---- open a new chat ---- */
  if (path === "open") {
    const name = clip(body.name, 60), email = clip(me && me.email || body.email, 120).toLowerCase(), subject = clip(body.subject, 120).replace(/\s+/g, " "), text = clip(body.text, 4000);
    if (name.length < 2) throw bad("Enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw bad("Enter a valid email so we can reply.");
    if (text.length < 2) throw bad("Write your message.");
    const n = await one("SELECT COUNT(*) AS n FROM tickets WHERE ip = ? AND created > ?", ip, now - 86400e3);
    if (n.n >= 6) throw bad("You've opened a lot of chats today. Please continue in an existing one.", 429);
    const t = { id: rid(9), key: rid(24), uid: me ? me.uid : null, name, email, subject: subject || text.slice(0, 60).replace(/\s+/g, " ") };
    await db.batch([
      db.prepare("INSERT INTO tickets (id, key, uid, name, email, subject, status, created, updated, last_from, unread_admin, unread_user, ip) VALUES (?,?,?,?,?,?,'open',?,?,'user',1,0,?)").bind(t.id, t.key, t.uid, name, email, t.subject, now, now, ip),
      db.prepare("INSERT INTO messages (ticket, sender, text, created) VALUES (?, 'user', ?, ?)").bind(t.id, text, now),
    ]);
    const today = await one("SELECT COUNT(*) AS n FROM tickets WHERE created > ?", now - 86400e3);
    if (env.SUPPORT_TO && today.n <= ALERTS_PER_DAY) { try { await resend(env, env.SUPPORT_TO, `💬 New support chat: ${t.subject}`, layout({ tag: "SUPPORT", title: "New support chat", intro: `${esc(name)} (${esc(email)}) wrote:`, rows: [["Subject", esc(t.subject)], ["Message", esc(text.slice(0, 600))]], cta: { text: "Open the admin panel", href: SITE + "/admin.html#support" } })); } catch (e) {} }
    return { ticket: pub(await one("SELECT * FROM tickets WHERE id = ?", t.id), true) };
  }

  /* ---- a visitor's own chats: signed-in members by account, guests by the keys their browser kept ---- */
  if (path === "mine") {
    const out = new Map();
    if (me) for (const t of await all("SELECT * FROM tickets WHERE uid = ? ORDER BY updated DESC LIMIT 50", me.uid)) out.set(t.id, pub(t, true));
    for (const k of (Array.isArray(body.tickets) ? body.tickets : []).slice(0, 30)) {
      const t = await one("SELECT * FROM tickets WHERE id = ?", String(k && k.id || ""));
      if (t && t.key === (k && k.key)) out.set(t.id, pub(t, true));
    }
    return { tickets: [...out.values()].sort((a, b) => b.updated - a.updated) };
  }

  /* ---- read one chat ---- */
  if (path === "thread") {
    const admin = !!body.admin && await isAdmin();
    const t = await ticketFor(body.id, body.key, admin);
    if (admin ? t.unread_admin : t.unread_user) await run(`UPDATE tickets SET ${admin ? "unread_admin" : "unread_user"} = 0 WHERE id = ?`, t.id);
    return { ticket: pub(t, !admin), messages: await msgs(t.id, body.since) };
  }

  /* ---- send a message (text and/or one uploaded file) ---- */
  if (path === "send") {
    const admin = !!body.admin && await isAdmin();
    const t = await ticketFor(body.id, body.key, admin);
    const text = clip(body.text, 4000), fid = clip(body.file, 40);
    if (!text && !fid) throw bad("Write a message or attach a file.");
    if (fid) { const f = await one("SELECT * FROM files WHERE id = ? AND ticket = ? AND used = 0", fid, t.id); if (!f) throw bad("That file couldn't be attached. Upload it again."); }
    if (!admin) { const n = await one("SELECT COUNT(*) AS n FROM messages WHERE ticket = ? AND sender = 'user' AND created > ?", t.id, now - 600e3); if (n.n >= 30) throw bad("You're sending messages very fast. Wait a few minutes.", 429); }
    const from = admin ? "admin" : "user";
    await db.batch([
      db.prepare("INSERT INTO messages (ticket, sender, text, file, created) VALUES (?,?,?,?,?)").bind(t.id, from, text, fid || null, now),
      ...(fid ? [db.prepare("UPDATE files SET used = 1 WHERE id = ?").bind(fid)] : []),
      db.prepare(`UPDATE tickets SET updated = ?, last_from = ?, status = 'open', ${admin ? "unread_user = unread_user + 1" : "unread_admin = unread_admin + 1"} WHERE id = ?`).bind(now, from, t.id),
    ]);
    if (admin && t.email) { try { await resend(env, t.email, `AJFX support replied: ${t.subject}`, layout({ tag: "SUPPORT", title: "You have a reply", intro: `Hi ${esc(t.name || "there")}, we replied to your support chat.`, rows: [["Chat", esc(t.subject)], ["Reply", esc(text ? text.slice(0, 600) : "Sent you a file")]], cta: { text: "Open the chat", href: `${SITE}/#support=${t.id}.${t.key}` } })); } catch (e) {} }
    else if (!admin && env.SUPPORT_TO && t.last_from === "admin") { try { await resend(env, env.SUPPORT_TO, `💬 ${t.name} replied: ${t.subject}`, layout({ tag: "SUPPORT", title: "New reply in a support chat", intro: `${esc(t.name)} (${esc(t.email)}) wrote:`, rows: [["Message", esc(text ? text.slice(0, 600) : "Sent a file")]], cta: { text: "Open the admin panel", href: SITE + "/admin.html#support" } })); } catch (e) {} }
    return { messages: await msgs(t.id, body.since) };
  }

  /* ---- admin: list and close/reopen chats ---- */
  if (path === "list") {
    if (!(await isAdmin())) throw bad("admins only", 403);
    return { tickets: (await all("SELECT * FROM tickets ORDER BY updated DESC LIMIT 300")).map(t => pub(t, false)) };
  }
  if (path === "status") {
    if (!(await isAdmin())) throw bad("admins only", 403);
    const st = body.status === "closed" ? "closed" : "open";
    await run("UPDATE tickets SET status = ? WHERE id = ?", st, String(body.id || ""));
    return { ok: true };
  }
  throw bad("not found", 404);
}

/* Serve a chat file. Unguessable id; never as a page or script (nosniff + sandbox), PDFs download. */
async function supportFile(req, url, env) {
  const id = url.pathname.slice("/support/f/".length);
  if (!env.FILES || !/^[\w-]{20,40}$/.test(id)) return new Response("Not found", { status: 404 });
  const rh = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
  let range;
  if (rh) { const size = (await env.FILES.head(id) || {}).size || 0; let s0 = rh[1] === "" ? Math.max(0, size - +rh[2]) : +rh[1], e0 = rh[1] !== "" && rh[2] !== "" ? Math.min(+rh[2], size - 1) : size - 1; if (s0 <= e0) range = { offset: s0, length: e0 - s0 + 1, size }; }
  const o = await env.FILES.get(id, range ? { range: { offset: range.offset, length: range.length } } : {});
  if (!o) return new Response("Not found", { status: 404 });
  const type = o.httpMetadata && o.httpMetadata.contentType || "application/octet-stream";
  const safe = /^(image\/(jpeg|png|gif|webp)|audio\/(mpeg|ogg|wav|mp4|webm)|video\/(mp4|webm|quicktime)|application\/pdf)$/.test(type) ? type : "application/octet-stream";
  return new Response(o.body, { status: range ? 206 : 200, headers: {
    "content-type": safe, "content-length": String(range ? range.length : o.size), "accept-ranges": "bytes",
    ...(range ? { "content-range": `bytes ${range.offset}-${range.offset + range.length - 1}/${range.size}` } : {}), "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'none'; img-src 'self'; media-src 'self'; sandbox",
    "content-disposition": safe === "application/pdf" || safe === "application/octet-stream" ? `attachment; filename="${id}.${safe === "application/pdf" ? "pdf" : "bin"}"` : "inline",
    "cache-control": "private, max-age=86400", "access-control-allow-origin": "*", "cross-origin-resource-policy": "cross-origin" } });
}
