/* =====================================================================
   AJFX mailer: a tiny Cloudflare Worker that sends account emails
   through Resend.

   The website calls  POST /notify  { type, id }  with the member's
   Firebase login token. The Worker:
     1. checks the token is a real, current AJFX login,
     2. reads the record from Firestore *with that same login*, so the
        database rules decide what it may see (a member can only trigger
        emails about their own payout; only admins can trigger the
        "approved / paid / rejected / won / bonus" emails),
     3. sends one email to the member it belongs to.

   Secrets (set with `wrangler secret put`, never in this file):
     RESEND_API_KEY
   ===================================================================== */

const PROJECT = "ajfx-rewards";
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const FROM = "AJFX Rewards <rewards@anuragjat.com>";
const SITE = "https://ajfx.anuragjat.com";
const DISCORD = "https://discord.gg/mJKdh3bvYn";
const ORIGINS = ["https://ajfx.anuragjat.com", "http://localhost:5517", "http://127.0.0.1:5517"];
const POINT_INR = 1, POINT_USD = 0.01;

export default {
  async fetch(req, env) {
    const origin = req.headers.get("origin") || "";
    const cors = { "access-control-allow-origin": ORIGINS.includes(origin) ? origin : ORIGINS[0], "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "POST, OPTIONS", vary: "origin" };
    const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    if (req.method === "GET" && url.pathname === "/") return reply(200, { ok: true, service: "ajfx-mailer" });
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
      } catch (e) { return reply(e.status || 500, { error: e.message || "failed" }); }
    }
    if (url.pathname === "/firmlogo") {
      try {
        const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
        const me = await verifyFirebaseToken(token);
        if (!(await fsGet(`admins/${me.uid}`, token))) return reply(403, { error: "admins only" });
        const b = await req.json().catch(() => ({}));
        return reply(200, await findFirm(String(b.name || "").slice(0, 40), String(b.domain || "").slice(0, 80)));
      } catch (e) { return reply(e.status || 500, { error: e.message || "failed" }); }
    }
    if (url.pathname.startsWith("/spin")) {
      try { return reply(200, await spinRoute(url.pathname, req, env)); }
      catch (e) { return reply(e.status || 500, { error: e.message || "failed" }); }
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
        await send(r.email, `Payout requested: ${money(r)}`, payoutRequested(r));
        return reply(200, { sent: 1 });
      }

      if (type === "welcome") {
        const u = await get(`users/${me.uid}`);
        if (id !== me.uid || !u || !u.email || !u.joined || ago(u.joined) > 15 * 60e3) return reply(409, { error: "not sendable" });
        await send(u.email, "Welcome to AJFX 👋", welcome(u));
        return reply(200, { sent: 1 });
      }

      if (!(await isAdmin())) return reply(403, { error: "admins only" });

      if (type === "payout_paid" || type === "payout_rejected") {
        const r = await get(`redemptions/${id}`);
        const want = type === "payout_paid" ? "paid" : "rejected";
        if (!r || r.status !== want) return reply(409, { error: "status mismatch" });
        const m = want === "paid" && typeof cert === "string" && cert.length < 4e6 && /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(cert);
        const files = m ? [{ filename: `AJFX-${id.slice(0, 6).toUpperCase()}-payout-certificate.${m[1] === "png" ? "png" : "jpg"}`, content: m[2] }] : null;
        await send(r.email, want === "paid" ? `Payout sent ✅ ${money(r)}` : "Your payout request was declined", want === "paid" ? payoutPaid(r, !!files) : payoutRejected(r), files);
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
      return reply(e.status || 500, { error: e.message || "failed" });
    }
  },
};

/* ---------- Spin & Win ----------
   One free spin for every account a member bought (every approved receipt).
   The prize is drawn here with crypto randomness, never in the browser.
   1. Spin number n is locked in Firestore as spinLocks/{uid}_{n} with "must not exist yet",
      so the same spin can't be used twice, even if it is sent many times at once.
   2. Results are kept in KV (only this worker can write it), so nobody can fake a prize. */
const JACKPOTS = [[1 / 60000, "acct100k", "FREE $100K account"], [1 / 30000, "acct50k", "FREE $50K account"], [1 / 20000, "acct10k", "FREE $10K account"], [1 / 5000, "acct5k", "FREE $5K account"]];
const OFFER_FIRMS = ["fundednext", "fundingpips", "ftm", "blueguardian", "nextlevelfunded", "earn2trade"];
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
function drawPrize() {
  let r = rand(), acc = 0;
  for (const [p, kind, label] of JACKPOTS) { acc += p; if (r < acc) return { kind, label, points: 0 }; }
  const r2 = rand();
  if (r2 < 0.98) return { kind: "offer", firm: OFFER_FIRMS[Math.floor(rand() * OFFER_FIRMS.length)], points: 0, label: "Exclusive deal" };
  if (r2 < 0.998) return { kind: "pts50", points: 50, label: "+50 points" };
  return { kind: "pts100", points: 100, label: "+100 points" };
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
    const spin = { key: `spin:${me.uid}:${n}`, n, uid: me.uid, email: me.email || u.email || "", name: u.name || "", ...drawPrize(), at: Date.now(), credited: false };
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
  const head = JSON.parse(new TextDecoder().decode(b64u(parts[0]))), body = JSON.parse(new TextDecoder().decode(b64u(parts[1])));
  const jwk = (await googleKeys()).find(k => k.kid === head.kid);
  if (!jwk || head.alg !== "RS256") throw fail();
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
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

/* ---------- Resend ---------- */
async function resend(env, to, subject, html, files) {
  if (!env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is not set");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject, html, ...(files ? { attachments: files } : {}) }),
  });
  if (!r.ok) throw new Error("email failed: " + (await r.text()).slice(0, 200));
}

/* ---------- email designs ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = n => "₹" + Math.round(+n).toLocaleString("en-IN");
const usd = n => "$" + (+n).toFixed(2);
const METHODS = { upi: "UPI", bank: "Bank transfer", bep20: "USDT (BEP20)", usdt: "USDT (TRC20)", paypal: "PayPal" };
const isInr = m => m === "upi" || m === "bank";
const money = r => isInr(r.method) ? inr(r.inr) : usd(r.usd);
const mask = a => { a = String(a || ""); return a.length > 16 ? a.slice(0, 8) + "…" + a.slice(-4) : a; };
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
  rows: [["Your code", "AJFX"], ["Earn", "100 points for every $15 spent"], ["1 point", "₹1 by UPI or bank"], ["Cash out from", "1,000 points"]],
  note: "Your points update live on your dashboard. We'll email you when you request a payout and when it's sent.", cta: { text: "Pick a prop firm", href: SITE + "/#firms" } });
const payoutRequested = r => layout({ tag: "Payout requested", title: `We got your payout request for ${money(r)}`,
  intro: `Hi ${esc(first(r.name))}, your request is in. We check and send payouts by hand, usually within 3 working days.`,
  rows: [["Amount", money(r)], ["Points used", r.points], ["Paid to", esc(METHODS[r.method] || r.method)], ["Details", esc(mask(r.address))], ["Status", "Under review"]],
  note: "If any of these details are wrong, message us on Discord before it's paid: payments to a wrong account can't be reversed." });
const payoutPaid = (r, cert) => layout({ tag: "Paid", color: "#5cf0a8", title: `${money(r)} is on its way ✅`,
  intro: `Hi ${esc(first(r.name))}, your payout has been sent.`,
  rows: [["Amount", money(r)], ["Points", r.points], ["Paid to", esc(METHODS[r.method] || r.method)], ["Details", esc(mask(r.address))]],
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
