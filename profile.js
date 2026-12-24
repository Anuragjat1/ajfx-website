/* Dashboard → Profile: picture (crop, zoom, rotate, frame, colour) and personal details.
   Saved by AJ.saveProfile in auth.js. Only the member and the AJFX admin can read these details. */
const ProfilePage = (() => {
  const el = id => document.getElementById(id), FIELDS = ["name", "phone", "address", "city", "state", "pin", "country", "instagram", "telegram", "about"];
  const NAMES = { violet: "Violet", ocean: "Ocean", emerald: "Emerald", sunset: "Sunset", rose: "Rose", graphite: "Graphite", none: "No frame", white: "White", gold: "Gold", ice: "Ice blue" };
  const SIZE = 280, OUT = 256;           // crop box on screen, saved picture (pixels)
  let cur = {}, saved = "", onSaved = null, img = null, view = null, dirty = false;

  const face = () => ({ name: el("pfName").value || "?", photo: cur.photo, avColor: cur.avColor, avFrame: cur.avFrame });
  const state = () => JSON.stringify([cur.photo, cur.avColor, cur.avFrame, ...FIELDS.map(k => el(idOf(k)).value.trim())]);
  const idOf = k => "pf" + k[0].toUpperCase() + k.slice(1);
  const say = (t, c = "") => { el("pfMsg").className = "formmsg " + c; el("pfMsg").textContent = t; };
  function paint() {
    el("pfFace").innerHTML = avatarHtml(face(), "pf-av");
    el("pfRemove").hidden = !cur.photo; el("pfColorBox").hidden = !!cur.photo;
    el("pfPick").textContent = cur.photo ? "Change picture" : "Add a picture";
    document.querySelectorAll("#pfColors button").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === cur.avColor));
    document.querySelectorAll("#pfFrames button").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === cur.avFrame));
    el("pfAboutN").textContent = `${el("pfAbout").value.length}/200`;
    dirty = !!saved && state() !== saved; el("pfSave").disabled = !dirty;
    if (dirty) say("You have changes that aren't saved yet."); else if (!el("pfMsg").classList.contains("ok")) say("");
  }
  function fill(p, name) {
    FIELDS.forEach(k => { el(idOf(k)).value = (k === "name" ? p.name || name : p[k]) || ""; });
    cur = { photo: safeImg(p.photo), avColor: AV_COLORS.includes(p.avColor) ? p.avColor : "violet", avFrame: AV_FRAMES.includes(p.avFrame) ? p.avFrame : "none" };
    saved = state(); paint();
  }

  /* ---------- crop window ---------- */
  function draw(cv, size) {
    const g = cv.getContext("2d"), k = size / SIZE; cv.width = cv.height = size; g.imageSmoothingQuality = "high"; g.fillStyle = "#15131f"; g.fillRect(0, 0, size, size);
    g.translate(size / 2 + view.x * k, size / 2 + view.y * k); g.rotate(view.r * Math.PI / 2); const z = view.base * view.z * k; g.drawImage(img, -img.width * z / 2, -img.height * z / 2, img.width * z, img.height * z);
  }
  function show() { // the picture always covers the whole circle
    const z = view.base * view.z, turned = view.r % 2, w = (turned ? img.height : img.width) * z, h = (turned ? img.width : img.height) * z, mx = Math.max(0, (w - SIZE) / 2), my = Math.max(0, (h - SIZE) / 2);
    view.x = Math.max(-mx, Math.min(mx, view.x)); view.y = Math.max(-my, Math.min(my, view.y)); draw(el("pfCanvas"), SIZE * 2);
  }
  function zoom(z) { const n = Math.max(1, Math.min(4, z)), k = n / view.z; view.z = n; view.x *= k; view.y *= k; el("pfZoom").value = n; show(); }
  async function open(file) {
    if (!file) return;
    if (!/^image\//.test(file.type) || /svg/.test(file.type)) return say("Please choose a photo (JPG, PNG or WebP).", "err");
    if (file.size > 20 * 1024 * 1024) return say("That photo is too big (20 MB at most).", "err");
    const url = URL.createObjectURL(file), i = new Image();
    try { await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = url; }); } catch { URL.revokeObjectURL(url); return say("Your browser can't open that photo. Try a JPG or PNG, or a screenshot of it.", "err"); }
    if (i.width < 60 || i.height < 60) return say("That photo is too small. Choose a bigger one.", "err");
    img = i; view = { x: 0, y: 0, z: 1, r: 0, base: SIZE / Math.min(i.width, i.height) };
    el("pfCrop").hidden = false; document.body.style.overflow = "hidden"; el("pfZoom").value = 1; show(); el("pfUse").focus();
  }
  function close() { el("pfCrop").hidden = true; document.body.style.overflow = ""; el("pfFile").value = ""; if (img) URL.revokeObjectURL(img.src); img = null; el("pfPick").focus(); }
  function use() {
    const c = document.createElement("canvas"); draw(c, OUT); let q = .86, d = c.toDataURL("image/jpeg", q);
    while (d.length > PHOTO_MAX - 2000 && q > .3) d = c.toDataURL("image/jpeg", q -= .08);
    cur.photo = d; close(); say(""); paint();
  }

  function start(user, cb) {
    onSaved = cb;
    const sw = (box, list, key) => { el(box).innerHTML = list.map(k => `<button type="button" data-k="${k}" class="${key === "avColor" ? "avc-" : "pf-f avfs-"}${k}" title="${NAMES[k]}" aria-label="${NAMES[k]}" aria-pressed="false"></button>`).join(""); el(box).onclick = e => { const b = e.target.closest("button"); if (b) { cur[key] = b.dataset.k; paint(); } }; };
    sw("pfColors", AV_COLORS, "avColor"); sw("pfFrames", AV_FRAMES, "avFrame");
    el("pfPick").onclick = () => el("pfFile").click(); el("pfFile").onchange = e => open(e.target.files[0]);
    el("pfRemove").onclick = () => { cur.photo = ""; paint(); };
    FIELDS.forEach(k => el(idOf(k)).addEventListener("input", paint));
    const cv = el("pfCanvas"), pts = new Map(); let gap = 0;
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; };
    cv.onpointermove = e => { const p = pts.get(e.pointerId); if (!p || !img) return; const k = SIZE / cv.clientWidth;
      if (pts.size === 1) { view.x += (e.clientX - p[0]) * k; view.y += (e.clientY - p[1]) * k; show(); }
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(view.z * d / gap); gap = d; } };
    cv.onpointerup = cv.onpointercancel = e => { pts.delete(e.pointerId); gap = 0; };
    cv.onwheel = e => { e.preventDefault(); zoom(view.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); };
    cv.onkeydown = e => { const m = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key]; if (m) { e.preventDefault(); view.x += m[0]; view.y += m[1]; show(); } };
    el("pfZoom").oninput = e => zoom(+e.target.value); el("pfTurn").onclick = () => { view.r = (view.r + 1) % 4; [view.x, view.y] = [-view.y, view.x]; show(); };
    el("pfUse").onclick = use; el("pfCancel").onclick = close; el("pfCrop").onclick = e => { if (e.target.id === "pfCrop") close(); };
    addEventListener("keydown", e => { if (e.key === "Escape" && !el("pfCrop").hidden) close(); });
    addEventListener("beforeunload", e => { if (dirty) e.preventDefault(); });
    el("pfForm").onsubmit = async e => {
      e.preventDefault(); if (!saved) return; const b = el("pfSave"); b.disabled = true; say("Saving…");
      const d = { ...cur }; FIELDS.forEach(k => { d[k] = el(idOf(k)).value; });
      try { const p = await AJ.saveProfile(d); fill(p, p.name); say("Saved ✓", "ok"); onSaved(p); } catch (err) { b.disabled = false; say(err.message, "err"); }
    };
    el("pfEmail").value = user.email;
    const load = () => AJ.myProfile().then(p => { el("pfForm").classList.remove("pf-wait"); fill(p, user.name); onSaved({ ...p, name: p.name || user.name }); })
      .catch(() => { say("Couldn't load your profile. Refresh the page to try again.", "err"); });
    say("Loading your profile…"); load();
  }
  return { start };
})();
