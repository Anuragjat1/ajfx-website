/* =====================================================================
   AJFX accounts: login, reward points, receipts and redemptions.

   - With a Firebase config in firebase-config.js → real accounts,
     shared database, live (real-time) updates.
   - Without it → DEMO MODE: same screens, but data is kept only in
     this browser (for testing the look and the flow).
   ===================================================================== */

// Account pages never run inside another site's frame (stops "clickjacking": tricking you into clicking a hidden page).
if (window.top !== window.self && /\/(admin|dashboard|login)(\.html)?$/.test(location.pathname)) { document.documentElement.style.display = "none"; throw new Error("This page can't be shown inside another site."); }

const POINT_USD = 0.01;    // 1 point = $0.01 (100 points = $1)
const POINT_INR = 1;       // 1 point = ₹1
const REF_RATE = 0.10;     // referrers earn 10% of the points their friends earn
const REF_DAYS = 15;       // a referral link counts for this many days after it was opened
const MAX_CODES = 3;       // coupon codes one member can have in total (firestore.rules has the same number)

// min = smallest redemption in points for that method. firestore.rules has the same numbers: change both together.
const PAYOUTS = [
  { id: "upi",   name: "UPI",           label: "UPI ID",                    ph: "yourname@okaxis",   cur: "inr", min: 50 },
  { id: "bank",  name: "Bank transfer", label: "Bank account",              ph: "",                  cur: "inr", min: 1000 },
  { id: "bep20", name: "USDT (BEP20)",  label: "USDT BEP20 wallet address", ph: "0x… (BNB Smart Chain)", cur: "usd", min: 1000 },
];
const minRedeem = id => (PAYOUTS.find(p => p.id === id) || PAYOUTS[0]).min;
// names for payout methods used before (old requests still show properly)
const PAYOUT_NAMES = { usdt: "USDT (TRC20)", paypal: "PayPal" };
const payoutName = id => (PAYOUTS.find(p => p.id === id) || {}).name || PAYOUT_NAMES[id] || id;
const payoutInr = id => (PAYOUTS.find(p => p.id === id) || {}).cur === "inr";
const refPointsFor = pts => { const p = Math.max(0, +pts || 0); return p ? Math.max(1, Math.round(p * REF_RATE)) : 0; }; // at least 1 point when the friend earns any
const refCodeOf = uid => String(uid || "").slice(0, 8);

/* Who gets the 10% for a receipt:
     1. the member whose coupon code is typed on the receipt,
     2. else the member whose link was opened last, if that was in the past 15 days,
     3. else the member who invited them under the old rules (referredBy, no longer saved for new accounts).
   ?ref=CODE on any page is remembered on this device, and on the account once they log in. */
(() => {
  try {
    const r = new URLSearchParams(location.search).get("ref");
    if (r && /^[A-Za-z0-9]{3,15}$/.test(r)) localStorage.setItem("ajfx_ref", JSON.stringify({ code: r, t: Date.now() }));
  } catch {}
})();
const freshRef = r => !!(r && /^[A-Za-z0-9]{3,15}$/.test(r.code || "") && r.t > 0 && Date.now() - r.t <= REF_DAYS * 864e5);
function pendingRef(uid) {
  try { const r = JSON.parse(localStorage.getItem("ajfx_ref") || "null"); return freshRef(r) && r.code !== refCodeOf(uid) ? r : null; } catch { return null; }
}
const linkFields = uid => { const r = pendingRef(uid); return r ? { link: r.code, linkAt: Math.floor(r.t) } : {}; };

/* Optional phone number: "" when empty, else the full number with its country code (+919876543210). 10-digit Indian numbers get +91. */
function cleanPhone(v) {
  let p = String(v || "").replace(/[\s().\-]/g, ""); if (!p) return "";
  if (p.startsWith("00")) p = "+" + p.slice(2);
  if (/^0?[6-9]\d{9}$/.test(p)) p = "+91" + p.slice(-10); else if (/^91[6-9]\d{9}$/.test(p)) p = "+" + p;
  if (!/^\+[1-9]\d{7,14}$/.test(p) || (p.startsWith("+91") && !/^\+91[6-9]\d{9}$/.test(p))) throw new Error("That phone number doesn't look right. Outside India, start with your country code (like +44), or leave it empty.");
  return p;
}

/* Members' own coupon codes. The same checks are in firestore.rules (codeOk). */
/* The same order number written differently (#89809, 89809 ) counts as the same order. */
const orderKey = c => String((c && c.order) || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const sameOrderAs = (c, list) => orderKey(c).length > 2 ? list.filter(x => x.id !== c.id && x.status !== "rejected" && x.firm === c.firm && orderKey(x) === orderKey(c)) : [];
const cleanCode = c => String(c || "").replace(/\s+/g, "").toUpperCase();
const RESERVED_CODES = ["ADMIN", "SUPPORT", "OFFICIAL", "OWNER", "ANURAG", "ANURAGJAT", "ANURAGLIVE", "ANURAGXLIVE", "FUNDEDNEXT", "FUNDINGPIPS", "FTM", "FTMPERPS", "BLUEGUARDIAN", "NEXTLEVELFUNDED", "NEXTLEVEL", "EARN2TRADE"];
function checkCode(c, isAdmin) {
  c = cleanCode(c);
  if (c.length < 3 || c.length > 15) throw new Error("Use 3 to 15 letters or numbers.");
  if (!/^[A-Z0-9]+$/.test(c)) throw new Error("Use only letters (A to Z) and numbers.");
  if (c.includes("AJFX")) throw new Error("Your code can't contain AJFX, so nobody mixes it up with the discount code.");
  if (!isAdmin && RESERVED_CODES.includes(c)) throw new Error("That code is reserved. Try another one.");
  return c;
}

const fmtUSD = n => "$" + (+n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtINR = n => "₹" + Math.round(+n).toLocaleString("en-IN");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* Pictures and receipts are text written by the member's browser, so they are never trusted: only a complete,
   clean picture (or PDF) is shown, and always as an element, never pasted into the page as HTML. */
const cleanData = (v, kinds) => { if (typeof v !== "string") return ""; const m = new RegExp("^data:(" + kinds + ");base64,").exec(v); return m && v.length > m[0].length && !/[^A-Za-z0-9+/=]/.test(v.slice(m[0].length)) ? v : ""; };
const safeImg = v => cleanData(v, "image/(?:jpeg|png|webp)");
const safePdf = v => cleanData(v, "application/pdf");
/* Profile: what a member can change. The limits are also in firestore.rules (profileOk). */
const AV_COLORS = ["violet", "ocean", "emerald", "sunset", "rose", "graphite"], AV_FRAMES = ["none", "white", "violet", "gold", "emerald", "ice", "rose"];
const PROFILE_KEYS = ["name", "phone", "photo", "avColor", "avFrame", "address", "city", "state", "pin", "country", "instagram", "telegram", "about"];
const PHOTO_MAX = 40000; // characters, about 30 KB
/* Round profile picture, or the first letter of the name on the member's colour. */
function avatarHtml(u, cls = "", tag = "span") {
  u = u || {}; const img = safeImg(u.photo), c = AV_COLORS.includes(u.avColor) ? " avc-" + u.avColor : "", f = AV_FRAMES.includes(u.avFrame) && u.avFrame !== "none" ? " avf-" + u.avFrame : "";
  return `<${tag} class="avt ${cls}${c}${f}">${img ? `<img src="${img}" alt="">` : esc([...String(u.name || "?")][0].toUpperCase())}</${tag}>`;
}
function cleanProfile(d) {
  const t = (k, max, label) => { const v = String(d[k] || "").replace(/\s+/g, " ").trim(); if (v.length > max) throw new Error(`${label} is too long (${max} characters at most).`); if (/[<>]/.test(v)) throw new Error(`${label} can't contain < or >.`); return v; };
  const o = { name: t("name", 60, "Your name"), phone: cleanPhone(d.phone), address: t("address", 160, "Your address"), city: t("city", 60, "City"), state: t("state", 60, "State"), pin: t("pin", 12, "PIN code"),
    country: t("country", 60, "Country"), about: t("about", 200, "About you"),
    instagram: t("instagram", 120, "Instagram").replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, ""),
    telegram: t("telegram", 120, "Telegram").replace(/^(https?:\/\/)?(www\.)?(t\.me|telegram\.me)\//i, "").replace(/^@/, "").replace(/[/?].*$/, ""),
    avColor: AV_COLORS.includes(d.avColor) ? d.avColor : "violet", avFrame: AV_FRAMES.includes(d.avFrame) ? d.avFrame : "none", photo: d.photo ? safeImg(d.photo) : "" };
  if (o.name.length < 2) throw new Error("Please enter your name.");
  if (o.pin && !/^[A-Za-z0-9 \-]{3,12}$/.test(o.pin)) throw new Error("That PIN code doesn't look right.");
  if (o.instagram && !/^[A-Za-z0-9._]{1,30}$/.test(o.instagram)) throw new Error("That Instagram username doesn't look right (example: anuragxlive_).");
  if (o.telegram && !/^[A-Za-z0-9_]{4,32}$/.test(o.telegram)) throw new Error("That Telegram username doesn't look right.");
  if ((d.photo && !o.photo) || o.photo.length > PHOTO_MAX) throw new Error("That picture couldn't be used. Please choose it again.");
  return o;
}
function openImage(src, title) {
  const w = window.open(""); if (!w) return;
  const d = w.document, im = d.createElement("img"), ok = safeImg(src);
  d.title = title || "Picture"; d.body.style.cssText = "margin:0;background:#000;color:#fff;font-family:sans-serif;display:grid;place-items:center;min-height:100vh";
  if (!ok) { d.body.textContent = "This file isn't a real picture, so it was blocked."; return; }
  im.src = ok; im.style.cssText = "max-width:100%;max-height:100vh"; d.body.replaceChildren(im);
}

const AJ = (() => {
  const LIVE = !!window.AJ_FIREBASE;
  const FB_VER = "10.12.2";
  let user = null, known = false, admin = false;
  const userCbs = [];
  let auth, db, FV;

  /* The member's picture is remembered on this device, so the menu can show it on every page without loading the profile each time. */
  const FACE = "ajfx_face";
  function applyFace(p) { if (!user) return; const f = { photo: safeImg(p.photo), avColor: p.avColor || "", avFrame: p.avFrame || "" }; Object.assign(user, f); try { localStorage.setItem(FACE, JSON.stringify({ uid: user.uid, t: Date.now(), ...f })); } catch {} paintNav(); }
  function setUser(u) {
    user = u; known = true;
    let f = null; try { f = JSON.parse(localStorage.getItem(FACE) || "null"); } catch {}
    if (!u) localStorage.removeItem(FACE); else if (f && f.uid === u.uid) Object.assign(u, { photo: f.photo, avColor: f.avColor, avFrame: f.avFrame }); else f = null;
    userCbs.forEach(cb => cb(u));
    paintNav();
    if (u && !(f && Date.now() - f.t < 864e5)) impl.profile().then(p => { if (user === u) applyFace(p); }).catch(() => {});
  }
  function onUser(cb) { userCbs.push(cb); if (known) cb(user); }
  const whenUser = () => new Promise(r => onUser(function f(u) { r(u); }));

  /* ---------- nav: "Log in" ↔ "Dashboard" ---------- */
  function paintNav() {
    const nr = document.querySelector(".nav-r");
    if (!nr) return;
    let a = nr.querySelector(".nav-acct");
    if (!a) {
      a = document.createElement("a");
      a.className = "nav-link nav-acct";
      nr.insertBefore(a, nr.querySelector(".btn"));
    }
    a.href = user ? "dashboard.html" : "login.html";
    a.innerHTML = user
      ? `${avatarHtml(user, "acct-dot")}Dashboard`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>Log in`;
  }

  /* ---------- totals from a user's receipts + redemptions ---------- */
  function totals(claims, reds, refs = [], adjs = []) {
    const own     = claims.filter(c => c.status === "approved").reduce((a, c) => a + (+c.points || 0), 0);
    const ref     = refs.reduce((a, r) => a + (+r.points || 0), 0);
    const bonus   = adjs.reduce((a, r) => a + (+r.points || 0), 0);
    const earned  = own + ref + bonus;
    const pending = claims.filter(c => c.status === "pending").reduce((a, c) => a + (+c.estPoints || 0), 0);
    const spent   = reds.filter(r => r.status !== "rejected").reduce((a, r) => a + (+r.points || 0), 0);
    const paid    = reds.filter(r => r.status === "paid").reduce((a, r) => a + (+r.points || 0), 0);
    return { earned, own, ref, bonus, pending, spent, paid, available: Math.max(0, earned - spent) };
  }

  /* ---------- receipt file → small data URL (no paid storage needed) ---------- */
  async function packReceipt(file) {
    if (!file) throw new Error("Please add your receipt.");
    if (file.type === "application/pdf") {
      if (file.size > 650 * 1024) throw new Error("PDF is too big (max 650 KB). Please upload a screenshot instead.");
      return await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
    }
    if (!file.type.startsWith("image/")) throw new Error("Please upload an image or a PDF.");
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("Couldn't read that image.")); i.src = URL.createObjectURL(file); });
    const max = LIVE ? 1300 : 900, k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", LIVE ? 0.72 : 0.6);
  }

  /* ---------- giveaways: every approved purchase made during the giveaway = 1 entry ---------- */
  function gwState(g, now = Date.now()) { return g.winners && g.winners.length ? "ended" : now < g.start ? "upcoming" : now <= g.end ? "live" : "closed"; }
  function gwEntries(g, claims, statuses = ["approved"]) {
    const min = +g.minAmount || 0, map = {};
    claims.forEach(c => {
      if (!statuses.includes(c.status) || c.created < g.start || c.created > g.end || (+c.amount || 0) < min) return;
      (map[c.uid] ||= { uid: c.uid, name: c.name, email: c.email, n: 0 }).n++;
    });
    // entries the admin added by hand
    if (statuses.includes("approved")) (g.extra || []).forEach(x => { (map[x.uid] ||= { uid: x.uid, name: x.name, email: "", n: 0 }).n += 1; });
    return Object.values(map);
  }
  function checkGiveaway(d) {
    const g = { title: String(d.title || "").trim().slice(0, 80), prize: String(d.prize || "").trim().slice(0, 120), details: String(d.details || "").trim().slice(0, 600),
      start: +d.start, end: +d.end, winnersCount: Math.floor(+d.winnersCount || 1), minAmount: Math.max(0, +d.minAmount || 0) };
    if (g.title.length < 3) throw new Error("Give the giveaway a title.");
    if (g.prize.length < 2) throw new Error("Say what the prize is.");
    if (!g.start || !g.end || g.end <= g.start) throw new Error("The end date must be after the start date.");
    if (g.winnersCount < 1 || g.winnersCount > 50) throw new Error("Number of winners must be between 1 and 50.");
    return g;
  }
  const shortName = n => { const p = String(n || "Member").trim().split(/\s+/); return p[0] + (p[1] ? " " + p[1][0].toUpperCase() + "." : ""); };

  function checkRedeem(d, available) {
    const p = Math.floor(+d.points);
    const m = PAYOUTS.find(x => x.id === d.method);
    if (!m) throw new Error("Choose how you want to be paid.");
    if (!p || p < m.min) throw new Error(`The minimum for ${m.name} is ${m.min.toLocaleString("en-IN")} points.` + (m.id !== "upi" && p >= minRedeem("upi") ? ` You can redeem ${p.toLocaleString("en-IN")} points by UPI.` : ""));
    if (p > available) throw new Error(`You only have ${available} points available.`);
    let a = String(d.address || "").trim();
    if (m.id === "upi" && !/^[\w.\-]{2,}@[a-zA-Z][a-zA-Z0-9]{1,}$/.test(a)) throw new Error("That doesn't look like a UPI ID (example: name@okaxis).");
    if (m.id === "bep20" && !/^0x[a-fA-F0-9]{40}$/.test(a)) throw new Error("That doesn't look like a BEP20 address (starts with 0x, 42 characters).");
    if (m.id === "bank") {
      const b = d.bank || {}, holder = String(b.holder || "").trim().replace(/\s+/g, " "), acc = String(b.acc || "").replace(/\s/g, ""), ifsc = String(b.ifsc || "").trim().toUpperCase();
      if (holder.length < 3 || holder.length > 60 || !/^[A-Za-z .']+$/.test(holder)) throw new Error("Enter the account holder's name as it is on the bank account.");
      if (!/^\d{9,18}$/.test(acc)) throw new Error("That doesn't look like a bank account number (9 to 18 digits).");
      if (String(b.acc2 || "").replace(/\s/g, "") !== acc) throw new Error("The two account numbers don't match.");
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) throw new Error("That doesn't look like an IFSC code (example: HDFC0001234).");
      a = `${holder} · A/C ${acc} · IFSC ${ifsc}`;
    }
    return { points: p, method: m.id, address: a, usd: +(p * POINT_USD).toFixed(2), inr: p * POINT_INR };
  }

  function checkPropPayout(d) {
    const firmName = String(d.firmName || "").trim().slice(0, 40), amount = Math.round((+d.amount || 0) * 100) / 100, paidOn = String(d.paidOn || "").slice(0, 10);
    if (firmName.length < 2) throw new Error("Choose the prop firm that paid you.");
    if (!(amount > 0 && amount < 10000000)) throw new Error("Enter the payout amount in $.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn)) throw new Error("Pick the date you were paid.");
    if (!d.img) throw new Error("Add a screenshot or certificate of the payout.");
    return { firm: String(d.firm || "other").slice(0, 30), firmName, amount, paidOn, kind: d.kind === "lifetime" ? "lifetime" : "single", img: d.img };
  }
  /* =================================================================
     DEMO MODE (browser only)
     ================================================================= */
  const demo = (() => {
    const KEY = "ajfx_demo_v1";
    const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
    const S = () => { const s = load(); s.users ||= {}; s.claims ||= []; s.reds ||= []; s.rcpt ||= {}; s.refs ||= []; s.adjs ||= []; s.gives ||= []; s.pp ||= []; return s; };
    const save = s => { localStorage.setItem(KEY, JSON.stringify(s)); dispatchEvent(new Event("ajfx-demo")); };
    const id = () => Math.random().toString(36).slice(2, 11);
    const hash = async t => { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("ajfx:" + t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); };
    const pub = u => u && { uid: u.uid, email: u.email, name: u.name, referredBy: u.referredBy || null, codes: u.codes || [], joined: u.joined || null, ...Object.fromEntries(PROFILE_KEYS.slice(1).map(k => [k, u[k] || ""])) };
    const subs = fn => { const h = () => fn(); addEventListener("ajfx-demo", h); addEventListener("storage", h); h(); return () => { removeEventListener("ajfx-demo", h); removeEventListener("storage", h); }; };

    return {
      start() { const s = S(); setUser(pub(Object.values(s.users).find(u => u.uid === s.session))); addEventListener("storage", e => { if (e.key === KEY) { const t = S(); const u = pub(Object.values(t.users).find(x => x.uid === t.session)); if ((u && u.uid) !== (user && user.uid)) setUser(u); } }); },
      async signUp(name, email, pw, phone) {
        const s = S(); email = email.trim().toLowerCase();
        if (s.users[email]) throw new Error("An account with this email already exists. Log in instead.");
        const u = { uid: id(), name: name.trim(), email, pw: await hash(pw), joined: Date.now() };
        Object.assign(u, linkFields(u.uid), phone ? { phone } : {});
        s.users[email] = u; s.session = u.uid; save(s); setUser(pub(u));
      },
      async signIn(email, pw) {
        const s = S(); const u = s.users[email.trim().toLowerCase()];
        if (!u || u.pw !== await hash(pw)) throw new Error("Wrong email or password.");
        s.session = u.uid; save(s); setUser(pub(u));
      },
      async google() { throw new Error("Google sign-in works once Firebase is connected."); },
      async reset() { throw new Error("Password reset emails work once Firebase is connected."); },
      async signOut() { const s = S(); delete s.session; save(s); setUser(null); },
      async isAdmin() { return true; },
      watchMine(cb) { return subs(() => { const s = S(); cb(s.claims.filter(c => c.uid === user?.uid), s.reds.filter(r => r.uid === user?.uid), s.refs.filter(r => r.uid === user?.uid), s.adjs.filter(r => r.uid === user?.uid)); }); },
      watchAll(cb) { return subs(() => { const s = S(); cb(s.claims, s.reds, Object.values(s.users).map(pub), s.refs, s.adjs); }); },
      watchGiveaways(cb) { return subs(() => cb(S().gives)); },
      async adjust(uid, points, reason) { const s = S(); s.adjs.push({ id: id(), uid, points, reason, created: Date.now() }); save(s); },
      async saveGiveaway(d, gid) { const s = S(); if (gid) Object.assign(s.gives.find(g => g.id === gid), d); else s.gives.push({ ...d, id: id(), winners: [], created: Date.now() }); save(s); },
      async setGiveaway(gid, patch) { const s = S(); Object.assign(s.gives.find(g => g.id === gid), patch); save(s); },
      async deleteGiveaway(gid) { const s = S(); s.gives = s.gives.filter(g => g.id !== gid); save(s); },
      async myClaims() { return S().claims.filter(c => c.uid === user?.uid); },
      async submitClaim(d) {
        const s = S(), { receipt, ...rest } = d, cid = id();
        s.rcpt[cid] = receipt;
        s.claims.push({ ...rest, hasReceipt: true, id: cid, uid: user.uid, email: user.email, name: user.name, status: "pending", points: 0, created: Date.now() }); save(s);
      },
      async profile() { return Object.values(S().users).find(u => u.uid === user.uid) || {}; },
      async savePhone(phone) { const s = S(); Object.values(s.users).find(u => u.uid === user.uid).phone = phone; save(s); },
      async saveProfile(d) { const s = S(); Object.assign(Object.values(s.users).find(u => u.uid === user.uid), d); save(s); },
      async codeExists(code) { return Object.values(S().users).some(u => (u.codes || []).includes(code)); },
      async setCode(code) {
        const s = S(), u = Object.values(s.users).find(x => x.uid === user.uid), codes = u.codes || [];
        if (Object.values(s.users).some(x => (x.codes || []).includes(code))) throw new Error(codes.includes(code) ? "That's already your code." : "Someone already has that code. Try another one.");
        if (codes.length >= MAX_CODES) throw new Error("You can't change your code any more. Ask us in the support chat.");
        u.codes = [...codes, code]; save(s); return u.codes;
      },
      async getReceipt(cid) { return S().rcpt[cid] || null; },
      async bioEvents() { return []; },
      async allLeads() { return S().leads || []; },
      async spinCall(path, body) {   // local test only: always a plain deal, unless a test picks another prize
        const s = S(); s.spins ||= {};
        const earned = s.claims.filter(c => c.uid === user.uid && c.status === "approved").length;
        const used = Object.values(s.spins).filter(x => x.uid === user.uid).sort((a, b) => a.n - b.n);
        if (path === "/spin/me") return { earned, spins: used, left: Math.max(0, earned - used.length) };
        if (path === "/spin") {
          if (used.length >= earned) throw new Error(earned ? "You've used all your spins. Buy another account with code AJFX to get one more." : "Buy a challenge with code AJFX and send your receipt to get a free spin.");
          const n = used.length + 1, F = ["fundednext", "fundingpips", "ftm", "blueguardian", "nextlevelfunded", "earn2trade"], one = l => l[Math.floor(Math.random() * l.length)];
          const D = { offer: () => ({ kind: "offer", firm: one(F), label: "Exclusive deal", points: 0 }), boost: () => { const boost = 1 + Math.floor(Math.random() * 100); return { kind: "offer", firm: one(F), boost, label: `Exclusive deal + ${boost}% extra points`, points: 0 }; },
            pts50: () => ({ kind: "pts50", label: "+50 points", points: 50 }), pts100: () => ({ kind: "pts100", label: "+100 points", points: 100 }), acct5k: () => ({ kind: "acct5k", label: "FREE $5K account", points: 0 }) };
          const p = (D[localStorage.getItem("ajfx_demo_prize")] || D.offer)();
          const key = `spin:${user.uid}:${n}`;
          s.spins[key] = { key, n, uid: user.uid, email: user.email, name: user.name, ...p, at: Date.now(), credited: false }; save(s); return { spin: s.spins[key], earned, left: earned - n };
        }
        if (path === "/spin/list") return { spins: Object.values(s.spins) };
        if (path === "/spin/credit") { s.spins[body.key].credited = true; save(s); return { ok: true }; }
      },
      watchPropPayouts(cb) { return subs(() => cb(S().pp.filter(p => p.uid === user?.uid))); },
      async addPropPayout(d) { const s = S(); s.pp.push({ ...d, id: id(), uid: user.uid, name: user.name, email: user.email, status: "pending", created: Date.now() }); save(s); },
      async deletePropPayout(pid) { const s = S(); s.pp = s.pp.filter(p => p.id !== pid); s.ver ||= {}; delete s.ver[pid]; save(s); },
      async editPropPayout(p, d) { const s = S(); Object.assign(s.pp.find(x => x.id === p.id), d); if (s.ver?.[p.id]) Object.assign(s.ver[p.id], d); save(s); },
      async firmLogos() { return S().logos || {}; },
      async readPayout(img) { await new Promise(r => setTimeout(r, 1500)); // local test only: the live site reads the image with Cloudflare AI
        return { firm: "QT Funded", amount: 666.96, date: "2026-06-01", isPayout: true }; },
      async saveFirmLogo(slug, d) { const s = S(); s.logos ||= {}; if (d) s.logos[slug] = { ...d, updated: Date.now() }; else delete s.logos[slug]; save(s); },
      async findFirmLogo(name, domain) { // local test only: the live site searches the web from the server
        const w = String(name).toLowerCase().replace(/[^a-z0-9]/g, ""), d = String(domain || w + ".com").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
        return { found: true, domain: d, title: name + " (local test: not checked)", logo: `https://www.google.com/s2/favicons?domain=${d}&sz=128` }; },
      async reviewPropPayout(p, status) { const s = S(); const q = s.pp.find(x => x.id === p.id); Object.assign(q, { status, reviewed: Date.now() }); s.ver ||= {};
        if (status === "approved") s.ver[p.id] = { id: p.id, uid: q.uid, name: q.name, firm: q.firm, firmName: q.firmName, amount: q.amount, paidOn: q.paidOn, kind: q.kind || "single", img: q.img, approved: Date.now() }; else delete s.ver[p.id]; save(s); },
      async verifiedPayouts(uid) { return Object.values(S().ver || {}).filter(v => v.uid === uid); },
      async moveVerified() { return 0; },
      async allPropPayouts() { return S().pp; },
      async memberPropPayouts(uid) { return S().pp.filter(x => x.uid === uid); },
      async redeem(d) {
        const s = S(); const t = totals(s.claims.filter(c => c.uid === user.uid), s.reds.filter(r => r.uid === user.uid), s.refs.filter(r => r.uid === user.uid), s.adjs.filter(r => r.uid === user.uid));
        const r = checkRedeem(d, t.available);
        s.reds.push({ ...r, id: id(), uid: user.uid, email: user.email, name: user.name, status: "pending", created: Date.now() }); save(s);
      },
      async setClaim(cid, patch, credit) {
        const s = S(); const c = s.claims.find(x => x.id === cid); Object.assign(c, patch, { reviewed: Date.now() });
        s.refs = s.refs.filter(r => r.id !== cid);
        if (credit && patch.status === "approved") s.refs.push({ ...credit, id: cid, created: Date.now() });
        save(s);
      },
      async setRedeem(rid, patch, cert) { const s = S(); const r = s.reds.find(x => x.id === rid); Object.assign(r, patch, { reviewed: Date.now() }); save(s); },
    };
  })();

  /* =================================================================
     LIVE MODE (Firebase Auth + Firestore)
     ================================================================= */
  const live = (() => {
    const load = src => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Couldn't load " + src)); document.head.appendChild(s); });
    const ms = v => (v && v.toMillis ? v.toMillis() : (typeof v === "number" ? v : Date.now()));
    const rows = snap => snap.docs.map(d => { const x = d.data(); return { ...x, id: d.id, created: ms(x.created), reviewed: x.reviewed ? ms(x.reviewed) : null }; });
    const urows = snap => snap.docs.map(x => { const d = x.data(); return { uid: x.id, ...d, joined: d.joined ? ms(d.joined) : null }; });
    const nice = e => {
      const m = { "auth/invalid-credential": "Wrong email or password.", "auth/wrong-password": "Wrong email or password.", "auth/user-not-found": "No account with this email.",
        "auth/email-already-in-use": "An account with this email already exists. Log in instead.", "auth/weak-password": "Password must be at least 6 characters.",
        "auth/invalid-email": "That email address doesn't look right.", "auth/popup-closed-by-user": "Google sign-in was closed.", "auth/too-many-requests": "Too many tries. Please wait a minute and try again.",
        "permission-denied": "You don't have permission to do that." };
      return new Error(m[e && e.code] || (e && e.message) || "Something went wrong.");
    };
    const vdoc = (uid, id) => db.collection("verifiedBy").doc(uid).collection("items").doc(id);
    const wrap = fn => async (...a) => { try { return await fn(...a); } catch (e) { throw nice(e); } };
    // Emails (see mailer/): fire-and-forget, a failed email never blocks the action itself.
    const notify = (type, id, extra) => {
      const url = window.AJ_MAILER; if (!url || !auth.currentUser) return;
      auth.currentUser.getIdToken().then(t => fetch(url.replace(/\/$/, "") + "/notify", { method: "POST", headers: { authorization: "Bearer " + t, "content-type": "application/json" }, body: JSON.stringify({ type, id, ...(extra || {}) }) }))
        .then(r => r && !r.ok && r.text().then(x => console.warn("email not sent:", x))).catch(e => console.warn("email not sent:", e));
    };
    const saveProfile = (u, isNew, phone) => {
      const d = { name: u.displayName || u.email.split("@")[0], email: u.email };
      if (isNew) Object.assign(d, linkFields(u.uid), { joined: FV.serverTimestamp() });
      if (phone) d.phone = phone;
      return db.collection("users").doc(u.uid).set(d, { merge: true });
    };

    // A link opened on this device also counts on the member's other devices: the newest one is kept on the account.
    const saveLink = async uid => {
      const l = linkFields(uid), k = "ajfx_ref_saved", tag = uid + l.linkAt; if (!l.link || localStorage.getItem(k) === tag) return;
      const ref = db.collection("users").doc(uid), d = await ref.get(); if (!d.exists) return;
      if (!((+d.data().linkAt || 0) >= l.linkAt)) await ref.update(l);
      localStorage.setItem(k, tag);
    };

    return {
      async start() {
        const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
        await load(base + "firebase-app-compat.js");
        await Promise.all([load(base + "firebase-auth-compat.js"), load(base + "firebase-firestore-compat.js")]);
        firebase.initializeApp(window.AJ_FIREBASE);
        auth = firebase.auth(); db = firebase.firestore(); FV = firebase.firestore.FieldValue;
        auth.onAuthStateChanged(async u => {
          admin = false;
          if (u) { try { admin = (await db.collection("admins").doc(u.uid).get()).exists; } catch {} }
          setUser(u ? { uid: u.uid, email: u.email, name: u.displayName || u.email.split("@")[0] } : null);
          if (u) saveLink(u.uid).catch(e => console.warn("link not saved:", e.message));
        });
      },
      signUp: wrap(async (name, email, pw, phone) => {
        const c = await auth.createUserWithEmailAndPassword(email.trim(), pw);
        await c.user.updateProfile({ displayName: name.trim() });
        await saveProfile(c.user, true, phone);
        setUser({ uid: c.user.uid, email: c.user.email, name: name.trim() });
        notify("welcome", c.user.uid);
      }),
      signIn: wrap(async (email, pw) => { await auth.signInWithEmailAndPassword(email.trim(), pw); }),
      google: wrap(async () => { const c = await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()), isNew = !!(c.additionalUserInfo && c.additionalUserInfo.isNewUser);
        // an existing member keeps the name they chose in their profile
        if (isNew || !(await db.collection("users").doc(c.user.uid).get()).exists) await saveProfile(c.user, isNew); if (isNew) notify("welcome", c.user.uid); }),
      reset: wrap(async email => { await auth.sendPasswordResetEmail(email.trim()); }),
      signOut: wrap(async () => { await auth.signOut(); }),
      async isAdmin() { await whenUser(); return admin; },
      watchMine(cb) {
        let c = [], r = [], f = [], j = [];
        const go = () => cb(c, r, f, j);
        const k = db.collection("adjustments").where("uid", "==", user.uid).onSnapshot(s => { j = rows(s); go(); }, e => console.warn(e));
        const a = db.collection("claims").where("uid", "==", user.uid).onSnapshot(s => { c = rows(s); go(); }, e => console.warn(e));
        const b = db.collection("redemptions").where("uid", "==", user.uid).onSnapshot(s => { r = rows(s); go(); }, e => console.warn(e));
        const d = db.collection("refcredits").where("uid", "==", user.uid).onSnapshot(s => { f = rows(s); go(); }, e => console.warn(e));
        return () => { a(); b(); d(); k(); };
      },
      watchAll(cb) {
        let c = [], r = [], u = [], f = [], j = [];
        const go = () => cb(c, r, u, f, j);
        const k = db.collection("adjustments").onSnapshot(s => { j = rows(s); go(); }, e => console.warn(e));
        const x = db.collection("refcredits").onSnapshot(s => { f = rows(s); go(); }, e => console.warn(e));
        const a = db.collection("claims").onSnapshot(s => { c = rows(s); go(); }, e => console.warn(e));
        const b = db.collection("redemptions").onSnapshot(s => { r = rows(s); go(); }, e => console.warn(e));
        const d = db.collection("users").onSnapshot(s => { u = urows(s); go(); }, e => console.warn(e));
        return () => { a(); b(); d(); x(); k(); };
      },
      watchGiveaways(cb) { return db.collection("giveaways").onSnapshot(s => cb(rows(s)), e => { console.warn(e); cb([]); }); },
      adjust: wrap(async (uid, points, reason) => { await db.collection("adjustments").add({ uid, points, reason, by: user.email, created: FV.serverTimestamp() }); }),
      saveGiveaway: wrap(async (d, gid) => { if (gid) await db.collection("giveaways").doc(gid).update(d); else await db.collection("giveaways").add({ ...d, winners: [], created: FV.serverTimestamp() }); }),
      setGiveaway: wrap(async (gid, patch) => { await db.collection("giveaways").doc(gid).update(patch); if (patch.winners && patch.winners.length) notify("giveaway_won", gid); }),
      deleteGiveaway: wrap(async gid => { await db.collection("giveaways").doc(gid).delete(); }),
      profile: wrap(async () => { const d = await db.collection("users").doc(user.uid).get(); return d.exists ? d.data() : {}; }),
      savePhone: wrap(async phone => { const r = db.collection("users").doc(user.uid); if ((await r.get()).exists) await r.update({ phone }); else if (phone) await saveProfile(auth.currentUser, false, phone); }),
      saveProfile: wrap(async d => {
        const u = auth.currentUser, r = db.collection("users").doc(u.uid);
        if (!(await r.get()).exists) await saveProfile(u, false);
        await r.update({ ...d, email: u.email });
        if (u.displayName !== d.name) await u.updateProfile({ displayName: d.name });
      }),
      codeExists: wrap(async code => (await db.collection("codes").doc(code).get()).exists),
      setCode: wrap(async code => {
        const mine = db.collection("users").doc(user.uid), doc = db.collection("codes").doc(code);
        if (!(await mine.get()).exists) await saveProfile(auth.currentUser, false);
        return db.runTransaction(async t => {
          const u = await t.get(mine), k = await t.get(doc), codes = u.data().codes || [];
          if (k.exists) throw new Error(codes.includes(code) ? "That's already your code." : "Someone already has that code. Try another one.");
          if (codes.length >= MAX_CODES) throw new Error("You can't change your code any more. Ask us in the support chat.");
          t.set(doc, { created: FV.serverTimestamp() }); t.update(mine, { codes: [...codes, code] });
          return [...codes, code];
        });
      }),
      myClaims: wrap(async () => rows(await db.collection("claims").where("uid", "==", user.uid).get())),
      submitClaim: wrap(async d => {
        const { receipt, ...rest } = d, ref = db.collection("claims").doc(), b = db.batch();
        b.set(ref, { ...rest, hasReceipt: true, uid: user.uid, email: user.email, name: user.name, status: "pending", points: 0, created: FV.serverTimestamp() });
        b.set(db.collection("receipts").doc(ref.id), { uid: user.uid, data: receipt });
        await b.commit();
      }),
      watchPropPayouts(cb) { return db.collection("propPayouts").where("uid", "==", user.uid).onSnapshot(s => cb(rows(s)), e => { console.warn(e); cb([]); }); },
      addPropPayout: wrap(async d => { await db.collection("propPayouts").add({ ...d, uid: user.uid, name: user.name, email: user.email, status: "pending", created: FV.serverTimestamp() }); }),
      deletePropPayout: wrap(async (pid, owner) => { const b = db.batch(); b.delete(db.collection("propPayouts").doc(pid)); if (owner) b.delete(vdoc(owner, pid)); await b.commit(); }),
      editPropPayout: wrap(async (p, d) => { const b = db.batch(); b.update(db.collection("propPayouts").doc(p.id), d); if (p.status === "approved") b.update(vdoc(p.uid, p.id), d); await b.commit(); }),
      // moves records from the old shared list to each member's own list (runs when the admin opens the panel; does nothing once empty)
      moveVerified: wrap(async () => { const old = (await db.collection("verified").limit(500).get()).docs;
        for (const x of old) { const b = db.batch(); b.set(vdoc(x.data().uid, x.id), x.data()); b.delete(x.ref); await b.commit(); } return old.length; }),
      firmLogos: wrap(async () => { const o = {}; (await db.collection("firmLogos").limit(500).get()).docs.forEach(d => { o[d.id] = d.data(); }); return o; }),
      saveFirmLogo: wrap(async (slug, d) => { const r = db.collection("firmLogos").doc(slug); if (d) await r.set({ ...d, updated: FV.serverTimestamp() }); else await r.delete(); }),
      findFirmLogo: wrap(async (name, domain) => live.spinCall("/firmlogo", { name, domain })),
      readPayout: wrap(async img => live.spinCall("/readpayout", { img })),
      reviewPropPayout: wrap(async (p, status) => {
        const b = db.batch();
        b.update(db.collection("propPayouts").doc(p.id), { status, reviewed: FV.serverTimestamp() });
        if (status === "approved") b.set(vdoc(p.uid, p.id), { uid: p.uid, name: p.name || "", firm: p.firm, firmName: p.firmName, amount: +p.amount, paidOn: p.paidOn, kind: p.kind || "single", img: p.img, approved: FV.serverTimestamp() });
        else b.delete(vdoc(p.uid, p.id));
        await b.commit();
      }),
      verifiedPayouts: wrap(async uid => {
        const got = await Promise.all([db.collection("verifiedBy").doc(uid).collection("items").limit(500).get(), db.collection("verified").where("uid", "==", uid).limit(500).get()].map(q => q.then(rows, e => e)));
        if (got.every(x => x instanceof Error)) throw got[0];
        const by = new Map(); got.reverse().forEach(l => Array.isArray(l) && l.forEach(v => by.set(v.id, { ...v, approved: ms(v.approved) }))); // the member's own list wins
        return [...by.values()];
      }),
      allPropPayouts: wrap(async () => rows(await db.collection("propPayouts").orderBy("created", "desc").limit(200).get())),
      memberPropPayouts: wrap(async uid => rows(await db.collection("propPayouts").where("uid", "==", uid).limit(500).get())),
      allLeads: wrap(async () => rows(await db.collection("leads").orderBy("at", "desc").limit(5000).get()).map(x => ({ ...x, at: ms(x.at) }))),
      idToken: async () => auth.currentUser ? auth.currentUser.getIdToken() : null,
      spinCall: wrap(async (path, body) => {
        const url = window.AJ_MAILER; if (!url) throw new Error("Spin isn't set up yet.");
        const t = await auth.currentUser.getIdToken();
        const r = await fetch(url.replace(/\/$/, "") + path, { method: "POST", headers: { authorization: "Bearer " + t, "content-type": "application/json" }, body: JSON.stringify(body || {}) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Something went wrong. Try again.");
        return j;
      }),
      bioEvents: wrap(async since => { const s = await db.collection("bioEvents").where("at", ">=", new Date(since)).get(); return s.docs.map(d => { const x = d.data(); return { ...x, at: ms(x.at) }; }); }),
      getReceipt: wrap(async cid => { const d = await db.collection("receipts").doc(cid).get(); return d.exists ? d.data().data : null; }),
      redeem: wrap(async d => {
        const [cs, rs, fs, js] = await Promise.all([db.collection("claims").where("uid", "==", user.uid).get(), db.collection("redemptions").where("uid", "==", user.uid).get(), db.collection("refcredits").where("uid", "==", user.uid).get(), db.collection("adjustments").where("uid", "==", user.uid).get()]);
        const r = checkRedeem(d, totals(rows(cs), rows(rs), rows(fs), rows(js)).available);
        const ref = await db.collection("redemptions").add({ ...r, uid: user.uid, email: user.email, name: user.name, status: "pending", created: FV.serverTimestamp() });
        notify("payout_requested", ref.id);
        return ref.id;
      }),
      setClaim: wrap(async (id, patch, credit) => {
        const b = db.batch(), rc = db.collection("refcredits").doc(id);
        b.update(db.collection("claims").doc(id), { ...patch, reviewed: FV.serverTimestamp() });
        if (credit && patch.status === "approved") b.set(rc, { ...credit, created: FV.serverTimestamp() }); else b.delete(rc);
        await b.commit();
        if (patch.status === "approved" && patch.points > 0) notify("claim_approved", id);
      }),
      setRedeem: wrap(async (id, patch, cert) => { await db.collection("redemptions").doc(id).update({ ...patch, reviewed: FV.serverTimestamp() }); if (patch.status === "paid" || patch.status === "rejected") notify("payout_" + patch.status, id, cert ? { cert } : null); }),
    };
  })();

  const impl = LIVE ? live : demo;
  /* Who should be credited for this member's next receipt: { refCode, refVia } or {} (see "Who gets the 10%" at the top). */
  async function refFor(typed) {
    const p = await impl.profile(), t = cleanCode(typed), mine = c => c === refCodeOf(user.uid) || (p.codes || []).includes(c.toUpperCase());
    if (t && t !== "AJFX") {
      if (mine(t)) throw new Error("You can't use your own coupon code.");
      if (!/^[A-Z0-9]{3,15}$/.test(t) || !(await impl.codeExists(t))) throw new Error(`We can't find the coupon code "${t}". Check the spelling, or leave it empty.`);
      return { refCode: t, refVia: "code" };
    }
    const r = [pendingRef(user.uid), { code: p.link, t: +p.linkAt || 0 }].filter(x => freshRef(x) && !mine(x.code)).sort((a, b) => b.t - a.t)[0];
    return r ? { refCode: r.code, refVia: "link" } : {};
  }

  const ready = Promise.resolve().then(() => impl.start()).catch(e => { console.error(e); setUser(null); });

  return {
    LIVE, ready, onUser, whenUser, totals, packReceipt, paintNav, gwState, gwEntries, checkGiveaway, shortName,
    get user() { return user; },
    signUp: async (name, email, pw, phone) => impl.signUp(name, email, pw, cleanPhone(phone)), myPhone: async () => (await impl.profile()).phone || "", savePhone: async v => impl.savePhone(cleanPhone(v)),
    myProfile: async () => { const p = await impl.profile(); applyFace(p); return p; },
    saveProfile: async d => { const p = cleanProfile(d); await impl.saveProfile(p); user.name = p.name; applyFace(p); return p; }, signIn: (...a) => impl.signIn(...a), google: () => impl.google(),
    reset: e => impl.reset(e), signOut: () => impl.signOut(), isAdmin: () => impl.isAdmin(),
    watchMine: cb => impl.watchMine(cb), watchAll: cb => impl.watchAll(cb),
    refFor, myCodes: async () => (await impl.profile()).codes || [], setCode: async c => impl.setCode(checkCode(c, await impl.isAdmin())),
    submitClaim: async d => { // one receipt per order: a rejected one can be sent again
      const old = sameOrderAs(d, await impl.myClaims())[0];
      if (old) throw new Error(`You already sent order #${String(d.order).trim().replace(/^#+/, "")}. ${old.status === "approved" ? "It's approved, so there's nothing more to do." : "We're checking it now, so there's no need to send it again."} Bought more than one account in this order, or made a mistake? Tell us in the support chat.`);
      return impl.submitClaim(d);
    }, getReceipt: i => impl.getReceipt(i), bioEvents: since => impl.bioEvents(since), redeem: d => impl.redeem(d),
    setClaim: (i, p, c) => impl.setClaim(i, p, c),
    watchGiveaways: cb => { let stop = null, dead = false; ready.then(() => { if (!dead) try { stop = impl.watchGiveaways(cb); } catch (e) { cb([]); } }); return () => { dead = true; stop && stop(); }; },
    adjust: (uid, pts, why) => { const p = Math.trunc(+pts); if (!p || Math.abs(p) > 10000000) return Promise.reject(new Error("Enter a number of points (use minus to remove).")); if (String(why || "").trim().length < 2) return Promise.reject(new Error("Add a short reason. The member sees it.")); return impl.adjust(uid, p, String(why).trim().slice(0, 140)); },
    saveGiveaway: (d, gid) => { try { return impl.saveGiveaway(checkGiveaway(d), gid); } catch (e) { return Promise.reject(e); } },
    setGiveaway: (gid, p) => impl.setGiveaway(gid, p), deleteGiveaway: gid => impl.deleteGiveaway(gid), setRedeem: (i, p, cert) => impl.setRedeem(i, p, cert),
    idToken: () => impl.idToken ? impl.idToken() : Promise.resolve(null),
    allLeads: () => impl.allLeads(), spin: () => impl.spinCall("/spin"), mySpin: () => impl.spinCall("/spin/me"), allSpins: () => impl.spinCall("/spin/list"), creditSpin: key => impl.spinCall("/spin/credit", { key }),
    watchPropPayouts: cb => impl.watchPropPayouts(cb), deletePropPayout: (i, owner) => impl.deletePropPayout(i, owner), moveVerified: () => impl.moveVerified(),
    editPropPayout: (p, d) => { try { const c = checkPropPayout({ ...d, img: "x" }); delete c.img; return impl.editPropPayout(p, c); } catch (e) { return Promise.reject(e); } },
    firmLogos: () => impl.firmLogos(), saveFirmLogo: (slug, d) => impl.saveFirmLogo(slug, d), findFirmLogo: (n, d) => impl.findFirmLogo(n, d), readPayout: img => impl.readPayout(img), allPropPayouts: () => impl.allPropPayouts(), memberPropPayouts: u => impl.memberPropPayouts(u), reviewPropPayout: (p, st) => impl.reviewPropPayout(p, st), verifiedPayouts: u => impl.verifiedPayouts(u),
    addPropPayout: d => { try { return impl.addPropPayout(checkPropPayout(d)); } catch (e) { return Promise.reject(e); } },
  };
})();

/* Pages that need a logged-in user: send to login and come back after. */
function requireLogin() {
  return AJ.whenUser().then(u => {
    if (!u) { location.replace("login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search)); return new Promise(() => {}); }
    return u;
  });
}
function statusChip(s) {
  const t = { pending: "Under review", approved: "Approved", rejected: "Rejected", paid: "Paid" }[s] || s;
  return `<span class="chip st-${esc(s)}">${esc(t)}</span>`;
}
function fmtDate(ms) { return ms ? new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"; }
function demoBanner() {
  if (AJ.LIVE) return "";
  return `<div class="demo-note"><b>Demo mode</b> Accounts and points are saved only in this browser until Firebase is connected (see SETUP-LOGIN.md).</div>`;
}
