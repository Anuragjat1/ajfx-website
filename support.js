/* =====================================================================
   AJFX support chat: a round button (bottom right) on every page.
   Anyone can open a chat; guests' chats are remembered by this browser
   (a secret key per chat), signed-in members see theirs on any device.
   Messages, photos, PDFs, voice notes and videos (max 30 MB) go through
   the AJFX worker, which checks every file's real type.
   The admin panel uses AJSupport.thread() for the inbox.
   ===================================================================== */
(() => {
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname); // local testing only
  const API = () => (LOCAL && localStorage.getItem("ajfx_support_api") || window.AJ_MAILER || "").replace(/\/$/, "");
  const MAX = 30 * 1024 * 1024;
  const OK_TYPES = /^(image\/(jpeg|png|webp|gif)|application\/pdf|video\/(mp4|quicktime|webm)|audio\/(mpeg|mp4|x-m4a|ogg|wav|webm|aac))$/;
  const OK_EXT = /\.(jpe?g|png|webp|gif|pdf|mp4|mov|webm|mp3|m4a|ogg|wav)$/i;
  const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,application/pdf,video/mp4,video/quicktime,video/webm,audio/mpeg,audio/mp4,audio/ogg,audio/wav,.m4a";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const linkify = t => esc(t).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener nofollow">$1</a>').replace(/\n/g, "<br>");
  const size = n => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
  const when = t => { const d = new Date(t), now = new Date(); return d.toDateString() === now.toDateString() ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString([], { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
  const devAdmin = () => LOCAL && localStorage.getItem("ajfx_support_dev_admin") || "";

  async function token() { try { return typeof AJ !== "undefined" && AJ.idToken ? await AJ.idToken() : null; } catch (e) { return null; } }
  async function call(path, body, admin) {
    const t = await token(), h = { "content-type": "application/json" };
    if (t) h.authorization = "Bearer " + t;
    if (admin && devAdmin()) h["x-dev-admin"] = devAdmin();
    const r = await fetch(API() + "/support/" + path, { method: "POST", headers: h, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Something went wrong. Try again.");
    return j;
  }
  /* upload with progress; returns { file } */
  function upload(blob, q, admin, onProg) {
    return token().then(t => new Promise((res, rej) => {
      const x = new XMLHttpRequest(), p = new URLSearchParams(q);
      x.open("POST", API() + "/support/upload?" + p);
      if (t) x.setRequestHeader("authorization", "Bearer " + t);
      if (admin && devAdmin()) x.setRequestHeader("x-dev-admin", devAdmin());
      x.setRequestHeader("content-type", "application/octet-stream");
      x.upload.onprogress = e => e.lengthComputable && onProg && onProg(e.loaded / e.total);
      x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch (e) {} x.status < 300 ? res(j) : rej(new Error(j.error || "Upload failed.")); };
      x.onerror = () => rej(new Error("Upload failed. Check your connection."));
      x.send(blob);
    }));
  }
  const fileUrl = id => API() + "/support/f/" + encodeURIComponent(id);
  function fileHtml(f) {
    if (f.expired) return `<span class="sp-gone">${esc(f.name || "File")} · removed after 90 days</span>`;
    const u = fileUrl(f.id);
    if (f.kind === "image") return `<a class="sp-media" href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="${esc(f.name)}" loading="lazy"></a>`;
    if (f.kind === "video") return `<video class="sp-media" src="${u}" controls preload="metadata" playsinline></video>`;
    if (f.kind === "audio") return `<audio class="sp-audio" src="${u}" controls preload="metadata"></audio>`;
    return `<a class="sp-doc" href="${u}" target="_blank" rel="noopener"><i>PDF</i><span><b>${esc(f.name)}</b><small>${size(f.size)} · download</small></span></a>`;
  }
  function msgHtml(m, mine) {
    return `<div class="sp-msg ${mine ? "me" : "them"}"><div class="sp-bub">${m.file ? fileHtml(m.file) : ""}${m.text ? `<p>${linkify(m.text)}</p>` : ""}</div><small>${when(m.at)}</small></div>`;
  }
  function checkFile(f) {
    if (!f) return "No file.";
    if (f.size > MAX) return `That file is ${size(f.size)}. Files can be up to 30 MB.`;
    if (!OK_TYPES.test(f.type) && !OK_EXT.test(f.name || "")) return "This file type isn't allowed. Send a photo, a PDF, a voice note or a video (MP4, MOV, WebM).";
    return "";
  }

  /* A chat thread inside any element: used by the widget (as the visitor) and the admin inbox. */
  function thread(el, opts) {
    const { id, key, admin, onChange } = opts;
    let last = 0, msgs = [], timer = null, dead = false, rec = null, busy = false;
    el.innerHTML = `
      <div class="sp-msgs" aria-live="polite"><div class="sp-load">Loading…</div></div>
      <div class="sp-err" hidden></div>
      <div class="sp-prog" hidden><i></i><span></span></div>
      <form class="sp-comp">
        <label class="sp-ico" title="Attach a photo, PDF, video or audio (max 30 MB)"><input type="file" accept="${ACCEPT}" hidden>
          <svg viewBox="0 0 24 24" width="20" height="20"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M20.5 11.5 12 20a5.5 5.5 0 0 1-7.8-7.8l8.9-8.9a3.7 3.7 0 0 1 5.2 5.2l-8.9 8.9a1.8 1.8 0 0 1-2.6-2.6l8.2-8.2"/></svg></label>
        <textarea rows="1" maxlength="4000" placeholder="Write a message…"></textarea>
        <button type="button" class="sp-ico sp-mic" title="Record a voice note"><svg viewBox="0 0 24 24" width="20" height="20"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
        <button type="submit" class="sp-send" title="Send"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 12 20 4l-6 16-2.5-6.5z" fill="currentColor"/></svg></button>
      </form>`;
    const $ = s => el.querySelector(s), box = $(".sp-msgs"), ta = $("textarea"), err = $(".sp-err"), prog = $(".sp-prog");
    const showErr = t => { err.textContent = t; err.hidden = !t; };
    const paint = () => {
      box.innerHTML = msgs.length ? msgs.map(m => msgHtml(m, admin ? m.from === "admin" : m.from === "user")).join("") : `<div class="sp-load">No messages yet.</div>`;
      box.scrollTop = box.scrollHeight;
    };
    const add = list => { const n = list.filter(m => m.id > last); if (!n.length) return false; msgs = msgs.concat(n); last = msgs[msgs.length - 1].id; return true; };
    async function load(first) {
      try {
        const r = await call("thread", { id, key, since: last, admin: !!admin }, admin);
        if (dead) return;
        if (add(r.messages) || first) paint();
        onChange && onChange(r.ticket);
      } catch (e) { if (first) box.innerHTML = `<div class="sp-load">${esc(e.message)}</div>`; }
    }
    const tick = () => { if (dead) return; timer = setTimeout(async () => { if (!document.hidden) await load(); tick(); }, 5000); };
    load(true).then(tick);

    async function send(text, file) {
      if (busy) return; busy = true; showErr("");
      try {
        let fid = null;
        if (file) {
          const bad = checkFile(file); if (bad) throw new Error(bad);
          prog.hidden = false; prog.querySelector("span").textContent = "Uploading " + (file.name || "voice note") + "…";
          const r = await upload(file, { id, key: key || "", name: file.name || "voice-note", kind: file.voice ? "audio" : "", admin: admin ? "1" : "" }, admin, p => prog.querySelector("i").style.width = Math.round(p * 100) + "%");
          fid = r.file.id;
        }
        const r = await call("send", { id, key, text, file: fid, since: last, admin: !!admin }, admin);
        if (add(r.messages)) paint();
        ta.value = ""; ta.style.height = "";
      } catch (e) { showErr(e.message); }
      prog.hidden = true; prog.querySelector("i").style.width = "0"; busy = false;
    }
    $(".sp-comp").addEventListener("submit", e => { e.preventDefault(); const t = ta.value.trim(); if (t) send(t); });
    ta.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !matchMedia("(pointer:coarse)").matches) { e.preventDefault(); $(".sp-comp").requestSubmit(); } });
    ta.addEventListener("input", () => { ta.style.height = ""; ta.style.height = Math.min(ta.scrollHeight, 120) + "px"; });
    $("input[type=file]").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; const bad = checkFile(f); if (bad) return showErr(bad); send(ta.value.trim(), f); });

    /* voice notes: tap to record, tap again to send (max 3 minutes) */
    const mic = $(".sp-mic");
    mic.addEventListener("click", async () => {
      if (rec) { rec.stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) return showErr("Voice notes don't work in this browser.");
      let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return showErr("Allow the microphone to record a voice note."); }
      const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find(t => MediaRecorder.isTypeSupported(t)) || "";
      const chunks = [], r = new MediaRecorder(stream, type ? { mimeType: type } : {}), t0 = Date.now();
      rec = r; mic.classList.add("rec"); showErr("");
      const lbl = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); mic.dataset.t = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); if (s >= 180) r.stop(); }, 250);
      r.ondataavailable = e => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        clearInterval(lbl); stream.getTracks().forEach(t => t.stop()); rec = null; mic.classList.remove("rec"); delete mic.dataset.t;
        if (Date.now() - t0 < 800) return showErr("Hold on a little longer to record.");
        const mt = (r.mimeType || type || "audio/webm").split(";")[0];
        const b = new Blob(chunks, { type: mt }); b.voice = true;
        const f = new File([b], "voice-note." + (mt.includes("mp4") ? "m4a" : mt.includes("ogg") ? "ogg" : "webm"), { type: mt }); f.voice = true;
        send("", f);
      };
      r.start(250);
    });
    return { stop() { dead = true; clearTimeout(timer); if (rec) rec.stop(); } };
  }

  /* ---------------- the floating widget (not on the admin page) ---------------- */
  const store = { get() { try { return JSON.parse(localStorage.getItem("ajfx_support") || "[]"); } catch (e) { return []; } },
    add(t) { const l = store.get().filter(x => x.id !== t.id); l.unshift({ id: t.id, key: t.key }); localStorage.setItem("ajfx_support", JSON.stringify(l.slice(0, 30))); } };

  function widget() {
    if (document.getElementById("spBtn") || /admin\.html$/.test(location.pathname)) return;
    document.body.insertAdjacentHTML("beforeend", `
      <button id="spBtn" class="sp-btn" type="button" aria-label="Open support chat"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9" cy="9.5" r="1.1" fill="currentColor"/><circle cx="12" cy="9.5" r="1.1" fill="currentColor"/><circle cx="15" cy="9.5" r="1.1" fill="currentColor"/></svg><em id="spDot" hidden></em></button>
      <section id="spBox" class="sp-box" hidden role="dialog" aria-label="AJFX support">
        <header class="sp-head"><button class="sp-back" type="button" hidden aria-label="Back">&#8249;</button><div><b id="spTitle">AJFX Support</b><small id="spSub">Ask anything. We usually reply within a few hours.</small></div><button class="sp-x" type="button" aria-label="Close">&times;</button></header>
        <div class="sp-body" id="spBody"></div>
      </section>`);
    const btn = document.getElementById("spBtn"), box = document.getElementById("spBox"), body = document.getElementById("spBody"), back = box.querySelector(".sp-back");
    let view = null, cur = null, list = [];
    const title = (t, s) => { document.getElementById("spTitle").textContent = t; document.getElementById("spSub").textContent = s; };
    const setDot = () => { const n = list.reduce((a, t) => a + (t.unread_user || 0), 0); const d = document.getElementById("spDot"); d.hidden = !n; d.textContent = n > 9 ? "9+" : n; };
    async function refresh() {
      if (!API()) return;
      const u = typeof AJ !== "undefined" && AJ.user;
      if (!store.get().length && !u) { list = []; setDot(); return; }
      try { list = (await call("mine", { tickets: store.get() })).tickets; list.forEach(t => store.add(t)); setDot(); } catch (e) {}
    }
    function home() {
      cur && cur.stop(); cur = null; back.hidden = true; title("AJFX Support", "Ask anything. We usually reply within a few hours.");
      body.innerHTML = `<div class="sp-home">
        <button class="btn sp-new" type="button">Start a new chat</button>
        ${list.length ? `<h4>Your chats</h4><div class="sp-list">${list.map(t => `<button type="button" class="sp-row" data-id="${esc(t.id)}"><span><b>${esc(t.subject)}</b><small>${t.status === "closed" ? "Closed · " : ""}${when(t.updated)}</small></span>${t.unread_user ? `<em>${t.unread_user}</em>` : ""}</button>`).join("")}</div>` : `<p class="sp-hint">Send photos, PDFs, voice notes or videos (up to 30 MB) in the chat.</p>`}
        <p class="sp-alt">Faster for quick questions: <a href="https://discord.gg/mJKdh3bvYn" target="_blank" rel="noopener">our Discord</a></p></div>`;
      body.querySelector(".sp-new").onclick = newForm;
      body.querySelectorAll(".sp-row").forEach(b => b.onclick = () => open(list.find(t => t.id === b.dataset.id)));
    }
    function newForm() {
      back.hidden = false; title("New chat", "Tell us what you need help with.");
      const u = typeof AJ !== "undefined" && AJ.user;
      body.innerHTML = `<form class="sp-form">
        <label>Your name<input name="name" maxlength="60" required value="${esc(u && (u.name || u.displayName) || "")}"></label>
        <label>Email (for replies)<input name="email" type="email" maxlength="120" required value="${esc(u && u.email || "")}" ${u && u.email ? "readonly" : ""}></label>
        <label>Topic<select name="subject"><option>Using code AJFX / discounts</option><option>Reward points or payout</option><option>Spin & Win</option><option>Prop firm question</option><option>Verified payouts / certificates</option><option>Something else</option></select></label>
        <label>Message<textarea name="text" rows="4" maxlength="4000" required placeholder="Write your question. You can add files in the chat next."></textarea></label>
        <p class="sp-err" hidden></p>
        <button class="btn" type="submit">Start chat</button></form>`;
      const f = body.querySelector("form");
      f.onsubmit = async e => {
        e.preventDefault(); const d = Object.fromEntries(new FormData(f)), b = f.querySelector("button"), er = f.querySelector(".sp-err");
        b.disabled = true; b.textContent = "Starting…"; er.hidden = true;
        try { const r = await call("open", d); store.add(r.ticket); list.unshift(r.ticket); open(r.ticket); }
        catch (x) { er.textContent = x.message; er.hidden = false; b.disabled = false; b.textContent = "Start chat"; }
      };
    }
    function open(t) {
      if (!t) return home();
      cur && cur.stop(); back.hidden = false; title(t.subject, t.status === "closed" ? "This chat was closed. Write to reopen it." : "AJFX support · replies here and by email");
      body.innerHTML = `<div class="sp-thread"></div>`;
      cur = thread(body.firstChild, { id: t.id, key: t.key, onChange: n => { const i = list.findIndex(x => x.id === n.id); if (i >= 0) list[i] = { ...list[i], ...n, unread_user: 0 }; setDot(); } });
    }
    const show = on => { box.hidden = !on; btn.classList.toggle("on", on); if (on && !view) { view = 1; home(); refresh().then(() => !cur && home()); } if (!on && cur) { cur.stop(); cur = null; view = null; } };
    btn.onclick = () => show(box.hidden);
    box.querySelector(".sp-x").onclick = () => show(false);
    back.onclick = () => { refresh(); home(); };
    addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) show(false); });
    /* a reply email links to  /#support=ID.KEY  */
    const m = /#support=([\w-]+)\.([\w-]+)/.exec(location.hash);
    if (m) { store.add({ id: m[1], key: m[2] }); history.replaceState(null, "", location.pathname + location.search); show(true); refresh().then(() => open(list.find(t => t.id === m[1]) || { id: m[1], key: m[2], subject: "Support chat" })); }
    else setTimeout(refresh, 1500);
    setInterval(() => { if (box.hidden && !document.hidden) refresh(); }, 60000);
  }

  window.AJSupport = { call, thread, when, esc };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", widget); else widget();
})();
