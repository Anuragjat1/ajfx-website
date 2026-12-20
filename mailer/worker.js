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
const POINT_INR = 68, POINT_USD = 0.8;

export default {
  async fetch(req, env) {
    const origin = req.headers.get("origin") || "";
    const cors = { "access-control-allow-origin": ORIGINS.includes(origin) ? origin : ORIGINS[0], "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "POST, OPTIONS", vary: "origin" };
    const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    if (req.method === "GET" && url.pathname === "/") return reply(200, { ok: true, service: "ajfx-mailer" });
    if (req.method !== "POST" || url.pathname !== "/notify") return reply(404, { error: "not found" });
    if (!ORIGINS.includes(origin)) return reply(403, { error: "origin not allowed" });

    try {
      const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const me = await verifyFirebaseToken(token);
      const { type, id } = await req.json();
      if (!/^[A-Za-z0-9_-]{4,64}$/.test(String(id || ""))) return reply(400, { error: "bad id" });
      const get = path => fsGet(path, token);
      const isAdmin = async () => !!(await get(`admins/${me.uid}`));
      const send = (to, subject, html) => resend(env, to, subject, html);
      const ago = ms => Date.now() - ms;

      if (type === "payout_requested") {
        const r = await get(`redemptions/${id}`);
        if (!r || r.uid !== me.uid || r.status !== "pending" || ago(r.created) > 15 * 60e3) return reply(409, { error: "not sendable" });
        await send(r.email, `Payout requested: ${money(r)}`, payoutRequested(r));
        return reply(200, { sent: 1 });
      }

      if (!(await isAdmin())) return reply(403, { error: "admins only" });

      if (type === "payout_paid" || type === "payout_rejected") {
        const r = await get(`redemptions/${id}`);
        const want = type === "payout_paid" ? "paid" : "rejected";
        if (!r || r.status !== want) return reply(409, { error: "status mismatch" });
        await send(r.email, want === "paid" ? `Payout sent ✅ ${money(r)}` : "Your payout request was declined", want === "paid" ? payoutPaid(r) : payoutRejected(r));
        return reply(200, { sent: 1 });
      }
      if (type === "receipt_approved" || type === "receipt_rejected") {
        const c = await get(`claims/${id}`);
        const want = type === "receipt_approved" ? "approved" : "rejected";
        if (!c || c.status !== want) return reply(409, { error: "status mismatch" });
        await send(c.email, want === "approved" ? `+${c.points} points added ✅ ${c.firmName || c.firm}` : "We couldn't approve your receipt", want === "approved" ? receiptApproved(c) : receiptRejected(c));
        return reply(200, { sent: 1 });
      }
      if (type === "bonus") {
        const a = await get(`adjustments/${id}`), u = a && await get(`users/${a.uid}`);
        if (!a || !u || !u.email) return reply(409, { error: "not found" });
        await send(u.email, a.points > 0 ? `You got ${a.points} bonus points 🎁` : "Your AJFX points were updated", bonus(a, u));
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
async function resend(env, to, subject, html) {
  if (!env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is not set");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject, html }),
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

const payoutRequested = r => layout({ tag: "Payout requested", title: `We got your payout request for ${money(r)}`,
  intro: `Hi ${esc(first(r.name))}, your request is in. We check and send payouts by hand, usually within 3 working days.`,
  rows: [["Amount", money(r)], ["Points used", r.points], ["Paid to", esc(METHODS[r.method] || r.method)], ["Details", esc(mask(r.address))], ["Status", "Under review"]],
  note: "If any of these details are wrong, message us on Discord before it's paid: payments to a wrong account can't be reversed." });
const payoutPaid = r => layout({ tag: "Paid", color: "#5cf0a8", title: `${money(r)} is on its way ✅`,
  intro: `Hi ${esc(first(r.name))}, your payout has been sent.`,
  rows: [["Amount", money(r)], ["Points", r.points], ["Paid to", esc(METHODS[r.method] || r.method)], ["Details", esc(mask(r.address))]],
  note: isInr(r.method) ? "UPI arrives in minutes; bank transfers can take up to a working day." : "USDT is sent on BNB Smart Chain (BEP20). It can take a few minutes to show in your wallet." });
const payoutRejected = r => layout({ tag: "Payout declined", color: "#ff8a8a", title: "Your payout request was declined",
  intro: `Hi ${esc(first(r.name))}, we couldn't send this payout. <b style="color:#fff">Your ${r.points} points are back in your balance</b>, so you can request again.`,
  rows: [["Amount", money(r)], ["Reason", esc(r.note || "Not given")]] });
const receiptApproved = c => layout({ tag: "Receipt approved", color: "#5cf0a8", title: `+${c.points} points added ✅`,
  intro: `Hi ${esc(first(c.name))}, your receipt is approved and the points are in your account.`,
  rows: [["Firm", esc(c.firmName || c.firm)], ["Challenge", esc(c.challenge)], ["Order", "#" + esc(c.order)], ["Points added", "+" + c.points], ["Worth", `${inr(c.points * POINT_INR)} · ${usd(c.points * POINT_USD)}`]],
  note: "Good luck with the challenge! You can cash out points by UPI, bank transfer or USDT once you have 10 or more." });
const receiptRejected = c => layout({ tag: "Receipt not approved", color: "#ff8a8a", title: "We couldn't approve your receipt",
  intro: `Hi ${esc(first(c.name))}, we checked your receipt but couldn't add points for it.`,
  rows: [["Firm", esc(c.firmName || c.firm)], ["Order", "#" + esc(c.order)], ["Reason", esc(c.note || "Not given")]],
  note: "If you think this is a mistake, message us on Discord with your order number.", cta: { text: "Submit a new receipt", href: SITE + "/rewards.html#submit" } });
const bonus = (a, u) => a.points > 0
  ? layout({ tag: "Bonus points", color: "#5cf0a8", title: `You got ${a.points} bonus points 🎁`, intro: `Hi ${esc(first(u.name))}, we just added points to your account.`, rows: [["Points", "+" + a.points], ["Reason", esc(a.reason)], ["Worth", inr(a.points * POINT_INR)]] })
  : layout({ tag: "Points updated", color: "#ffd84d", title: "Your points were updated", intro: `Hi ${esc(first(u.name))}, we made a change to your points.`, rows: [["Points", String(a.points)], ["Reason", esc(a.reason)]] });
const giveawayWon = (g, u) => layout({ tag: "Giveaway winner", color: "#ff9ee0", title: `🎉 You won the ${esc(g.title)}!`,
  intro: `Congratulations ${esc(first(u.name))}! You were drawn as a winner.`,
  rows: [["Prize", esc(g.prize)]], note: "We'll contact you about your prize. You can also message us on Discord.", cta: { text: "See the giveaway", href: SITE + "/dashboard.html" } });
