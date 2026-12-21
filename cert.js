/* =====================================================================
   AJFX payout certificates, drawn on a <canvas> (1600 × 1000).
   The same drawing is used on the dashboard (download) and for the
   PNG attached to the "payout sent" email.

   drawCert(canvas, style, data)
     data = { name, amount, points, method, date, no }
   ===================================================================== */
const CERT_W = 1600, CERT_H = 1000;
let certFontsReady = null;
function certFonts() {
  if (certFontsReady) return certFontsReady;
  const base = (document.currentScript && document.currentScript.src) ? "" : "";
  const list = [["CInter", "fonts/Inter-Medium.ttf", "500"], ["CInter", "fonts/Inter-Bold.ttf", "700"], ["CInter", "fonts/Inter-Black.ttf", "900"], ["CSerif", "fonts/InstrumentSerif-Italic.ttf", "400"], ["CMono", "fonts/MonaSansMono.woff2", "400"]];
  certFontsReady = Promise.all(list.map(([f, u, w]) => new FontFace(f, `url(${base + u})`, { weight: w }).load().then(x => document.fonts.add(x)).catch(() => {})));
  return certFontsReady;
}

/* ₹2,500 → "Two Thousand Five Hundred Rupees Only" (Indian numbering) */
function certWords(n, cur) {
  n = Math.round(+n || 0);
  const a = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const t = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = x => x < 20 ? a[x] : t[Math.floor(x / 10)] + (x % 10 ? " " + a[x % 10] : "");
  const three = x => (x >= 100 ? a[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " : "") : "") + (x % 100 ? two(x % 100) : "");
  if (!n) return "Zero";
  const parts = [];
  const cr = Math.floor(n / 1e7), lk = Math.floor(n / 1e5) % 100, th = Math.floor(n / 1000) % 100, rest = n % 1000;
  if (cr) parts.push(two(cr) + " Crore"); if (lk) parts.push(two(lk) + " Lakh"); if (th) parts.push(two(th) + " Thousand"); if (rest) parts.push(three(rest));
  return parts.join(" ") + (cur === "usd" ? " US Dollars Only" : " Rupees Only");
}

function certDraw(c, style, d) {
  c.width = CERT_W; c.height = CERT_H;
  const x = c.getContext("2d");
  x.textBaseline = "alphabetic";
  const F = (w, s, fam = "CInter") => `${w} ${s}px ${fam}, Inter, system-ui, sans-serif`;
  const text = (t, X, Y, font, color, align = "left", ls = 0) => { x.font = font; x.fillStyle = color; x.textAlign = align; if ("letterSpacing" in x) x.letterSpacing = ls + "px"; x.fillText(t, X, Y); if ("letterSpacing" in x) x.letterSpacing = "0px"; };
  const rr = (X, Y, W, H, r) => { x.beginPath(); x.roundRect(X, Y, W, H, r); };
  const fit = (t, max, w, size, fam) => { let s = size; x.font = F(w, s, fam); while (x.measureText(t).width > max && s > 20) { s -= 2; x.font = F(w, s, fam); } return s; };
  const pts = (+d.points || 0).toLocaleString("en-IN");

  if (style === "violet") {
    x.fillStyle = "#07060c"; x.fillRect(0, 0, CERT_W, CERT_H);
    [[260, 180, 620, "rgba(124,77,255,.38)"], [1380, 860, 700, "rgba(183,156,255,.22)"], [1250, 120, 420, "rgba(90,60,200,.25)"]].forEach(([X, Y, R, col]) => {
      const g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, CERT_W, CERT_H); });
    rr(60, 60, CERT_W - 120, CERT_H - 120, 40); x.fillStyle = "rgba(255,255,255,.045)"; x.fill(); x.strokeStyle = "rgba(255,255,255,.16)"; x.lineWidth = 2; x.stroke();
    text("AJ", 130, 170, F(900, 54), "#fff"); x.font = F(900, 54); const aw = x.measureText("AJ").width; text("FX", 130 + aw, 170, F(900, 54), "#b79cff");
    rr(CERT_W - 470, 122, 340, 56, 28); x.strokeStyle = "rgba(255,255,255,.22)"; x.stroke();
    text("PAYOUT CERTIFICATE", CERT_W - 300, 159, F(400, 20, "CMono"), "#d9ccff", "center", 3);
    text("This certifies that", 800, 330, F(400, 44, "CSerif"), "rgba(255,255,255,.7)", "center");
    text(d.name, 800, 430, F(900, fit(d.name, 1200, 900, 92)), "#fff", "center", -1);
    text("has been paid", 800, 505, F(400, 44, "CSerif"), "rgba(255,255,255,.7)", "center");
    const s = fit(d.amount, 1100, 900, 150); x.font = F(900, s);
    const g = x.createLinearGradient(500, 0, 1100, 0); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#b79cff");
    text(d.amount, 800, 655, F(900, s), g, "center", -3);
    text(`for ${pts} AJFX reward points`, 800, 712, F(500, 28), "rgba(255,255,255,.6)", "center");
    x.fillStyle = "rgba(255,255,255,.12)"; x.fillRect(130, 790, CERT_W - 260, 2);
    [["DATE", d.date, 130], ["PAID VIA", d.method, 470], ["CERTIFICATE NO.", d.no, 810]].forEach(([k, v, X]) => { text(k, X, 845, F(400, 17, "CMono"), "rgba(255,255,255,.45)", "left", 2); text(v, X, 885, F(700, 28), "#fff"); });
    text("Anurag Jat", CERT_W - 130, 868, F(400, 58, "CSerif"), "#fff", "right");
    text("FOUNDER, AJFX", CERT_W - 130, 900, F(400, 16, "CMono"), "rgba(255,255,255,.45)", "right", 2);
  }

  else if (style === "classic") {
    x.fillStyle = "#f7f1e3"; x.fillRect(0, 0, CERT_W, CERT_H);
    const pg = x.createRadialGradient(800, 500, 200, 800, 500, 1000); pg.addColorStop(0, "rgba(255,255,255,.5)"); pg.addColorStop(1, "rgba(170,140,80,.14)"); x.fillStyle = pg; x.fillRect(0, 0, CERT_W, CERT_H);
    x.strokeStyle = "#a8823c"; x.lineWidth = 6; x.strokeRect(40, 40, CERT_W - 80, CERT_H - 80);
    x.lineWidth = 2; x.strokeRect(62, 62, CERT_W - 124, CERT_H - 124);
    [[62, 62], [CERT_W - 62, 62], [62, CERT_H - 62], [CERT_W - 62, CERT_H - 62]].forEach(([X, Y]) => { x.save(); x.translate(X, Y); x.rotate(Math.PI / 4); x.fillStyle = "#a8823c"; x.fillRect(-14, -14, 28, 28); x.fillStyle = "#f7f1e3"; x.fillRect(-7, -7, 14, 14); x.restore(); });
    text("AJFX REWARDS", 800, 170, F(700, 24), "#a8823c", "center", 8);
    text("Certificate of Payout", 800, 270, F(400, 104, "CSerif"), "#2a1f10", "center");
    x.fillStyle = "#a8823c"; x.fillRect(640, 305, 320, 2);
    text("Proudly presented to", 800, 375, F(500, 26), "#6b5634", "center", 1);
    text(d.name, 800, 480, F(400, fit(d.name, 1100, 400, 110, "CSerif"), "CSerif"), "#2a1f10", "center");
    x.fillStyle = "rgba(42,31,16,.35)"; x.fillRect(420, 510, 760, 2);
    text(`for receiving a reward payout of ${d.amount}`, 800, 580, F(700, 36), "#2a1f10", "center");
    text(`(${pts} AJFX points, paid via ${d.method})`, 800, 630, F(500, 26), "#6b5634", "center");
    // seal
    x.save(); x.translate(800, 790);
    for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.fillStyle = "#8f6a28"; x.beginPath(); x.moveTo(0, -96); x.lineTo(14, -78); x.lineTo(-14, -78); x.fill(); }
    x.beginPath(); x.arc(0, 0, 82, 0, 7); x.fillStyle = "#a8823c"; x.fill(); x.beginPath(); x.arc(0, 0, 66, 0, 7); x.strokeStyle = "#f3e1b6"; x.lineWidth = 2; x.stroke();
    text("AJFX", 0, 12, F(900, 38), "#fff8e6", "center", 2); text("VERIFIED", 0, 42, F(700, 14), "#fff8e6", "center", 3);
    x.restore();
    [["Date", d.date, 340], ["Certificate No.", d.no, 1260]].forEach(([k, v, X]) => { text(v, X, 800, F(700, 30), "#2a1f10", "center"); x.fillStyle = "rgba(42,31,16,.4)"; x.fillRect(X - 150, 818, 300, 2); text(k, X, 850, F(500, 20), "#6b5634", "center", 1); });
    text("Anurag Jat", 1260, 905, F(400, 44, "CSerif"), "#2a1f10", "center");
  }

  else if (style === "cheque") {
    x.fillStyle = "#ece8f8"; x.fillRect(0, 0, CERT_W, CERT_H);
    x.strokeStyle = "rgba(124,77,255,.10)"; x.lineWidth = 1.5;
    for (let k = 0; k < 46; k++) { x.beginPath(); for (let X = 0; X <= CERT_W; X += 8) { const Y = k * 24 + Math.sin(X / 70 + k * .6) * 10; X ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
    rr(70, 70, CERT_W - 140, CERT_H - 140, 22); x.strokeStyle = "#5b3fd6"; x.lineWidth = 3; x.stroke();
    x.fillStyle = "#2b1d6e"; rr(70, 70, CERT_W - 140, 120, [22, 22, 0, 0]); x.fill();
    text("AJ", 120, 150, F(900, 50), "#fff"); x.font = F(900, 50); text("FX", 120 + x.measureText("AJ").width, 150, F(900, 50), "#b79cff");
    text("REWARDS PAYOUT", 300, 145, F(400, 22, "CMono"), "rgba(255,255,255,.75)", "left", 4);
    text("No. " + d.no, CERT_W - 120, 145, F(400, 24, "CMono"), "#fff", "right", 2);
    text("DATE", CERT_W - 470, 270, F(400, 18, "CMono"), "#5b5287", "left", 3);
    rr(CERT_W - 470, 285, 350, 64, 10); x.fillStyle = "#fff"; x.fill(); x.strokeStyle = "#b9addf"; x.lineWidth = 2; x.stroke();
    text(d.date, CERT_W - 295, 329, F(700, 30), "#1d1446", "center", 1);
    text("PAY", 120, 440, F(900, 30), "#5b3fd6", "left", 3);
    text(d.name, 230, 440, F(700, fit(d.name, 900, 700, 52)), "#1d1446");
    x.fillStyle = "#8a7fc0"; x.fillRect(230, 458, 920, 2);
    const words = certWords(String(d.amount).replace(/[^\d.]/g, ""), String(d.amount).startsWith("$") ? "usd" : "inr");
    text(words, 120, 545, F(400, fit(words, 1000, 400, 46, "CSerif"), "CSerif"), "#1d1446");
    x.fillStyle = "#8a7fc0"; x.fillRect(120, 565, 1030, 2);
    rr(CERT_W - 470, 400, 350, 150, 14); x.fillStyle = "#fff"; x.fill(); x.strokeStyle = "#5b3fd6"; x.lineWidth = 3; x.stroke();
    text(d.amount, CERT_W - 295, 500, F(900, fit(d.amount, 310, 900, 72)), "#1d1446", "center", -1);
    text(`For ${pts} AJFX reward points · paid via ${d.method}`, 120, 650, F(500, 26), "#5b5287");
    text("Anurag Jat", CERT_W - 295, 770, F(400, 60, "CSerif"), "#1d1446", "center");
    x.fillStyle = "#8a7fc0"; x.fillRect(CERT_W - 470, 790, 350, 2);
    text("AUTHORISED SIGNATORY", CERT_W - 295, 822, F(400, 16, "CMono"), "#5b5287", "center", 2);
    text(`⑆ ${d.no} ⑆  AJFX ⑈ ${String(d.points).padStart(6, "0")} ⑈`, 120, 870, F(400, 30, "CMono"), "#1d1446", "left", 4);
    rr(120, 712, 300, 50, 25); x.fillStyle = "#5cf0a8"; x.fill(); text("✓ PAID", 270, 746, F(900, 24), "#063d26", "center", 3);
  }

  else if (style === "holo") { // collectible trading card
    x.fillStyle = "#0a0a12"; x.fillRect(0, 0, CERT_W, CERT_H);
    const cg = x.createConicGradient ? x.createConicGradient(0.6, 800, 500) : x.createLinearGradient(0, 0, CERT_W, CERT_H);
    ["#ff6ad5", "#c774e8", "#ad8cff", "#8795e8", "#94d0ff", "#7cf5c8", "#fdf28a", "#ff9a8b", "#ff6ad5"].forEach((c2, i, a) => cg.addColorStop(i / (a.length - 1), c2));
    rr(50, 50, CERT_W - 100, CERT_H - 100, 46); x.fillStyle = cg; x.fill();
    rr(64, 64, CERT_W - 128, CERT_H - 128, 36); x.fillStyle = "#0d0c17"; x.fill();
    x.save(); rr(64, 64, CERT_W - 128, CERT_H - 128, 36); x.clip();
    const sh = x.createLinearGradient(200, 0, 1400, 1000); sh.addColorStop(0, "rgba(255,106,213,.10)"); sh.addColorStop(.5, "rgba(148,208,255,.07)"); sh.addColorStop(1, "rgba(124,245,200,.10)"); x.fillStyle = sh; x.fillRect(0, 0, CERT_W, CERT_H);
    x.strokeStyle = "rgba(255,255,255,.04)"; x.lineWidth = 2; for (let i = -1000; i < 1600; i += 34) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 1000, 1000); x.stroke(); }
    x.restore();
    text("AJ", 130, 165, F(900, 48), "#fff"); x.font = F(900, 48); text("FX", 130 + x.measureText("AJ").width, 165, F(900, 48), "#ad8cff");
    rr(CERT_W - 390, 118, 260, 58, 29); x.fillStyle = cg; x.fill(); text("★ PAID OUT", CERT_W - 260, 157, F(900, 24), "#0d0c17", "center", 2);
    text("LEGENDARY PAYOUT", 130, 300, F(400, 24, "CMono"), "#c9b8ff", "left", 6);
    const s5 = fit(d.amount, 1300, 900, 220); x.font = F(900, s5); const hg = x.createLinearGradient(130, 0, 130 + x.measureText(d.amount).width, 0);
    ["#ff9ad9", "#c9b0ff", "#9fd8ff", "#8ff5cf"].forEach((c2, i, a) => hg.addColorStop(i / (a.length - 1), c2));
    text(d.amount, 122, 510, F(900, s5), hg, "left", -6);
    text(d.name, 130, 610, F(900, fit(d.name, 1000, 900, 64)), "#fff", "left", -1);
    text(`${pts} AJFX points cashed out`, 130, 665, F(500, 28), "rgba(255,255,255,.6)");
    [["DATE", d.date], ["VIA", d.method], ["CARD NO.", d.no]].forEach(([k, v], i) => { const X = 130 + i * 330; rr(X, 740, 300, 110, 20); x.fillStyle = "rgba(255,255,255,.05)"; x.fill(); x.strokeStyle = "rgba(255,255,255,.14)"; x.lineWidth = 2; x.stroke(); text(k, X + 24, 782, F(400, 16, "CMono"), "rgba(255,255,255,.5)", "left", 3); text(v, X + 24, 824, F(700, 28), "#fff"); });
    text("Anurag Jat", CERT_W - 130, 815, F(400, 60, "CSerif"), "#fff", "right");
    text("#" + String(d.points).padStart(5, "0") + " / AJFX SERIES", CERT_W - 130, 860, F(400, 16, "CMono"), "rgba(255,255,255,.45)", "right", 2);
  }

  else if (style === "chart") { // trading terminal, green candles going up
    x.fillStyle = "#05090a"; x.fillRect(0, 0, CERT_W, CERT_H);
    x.strokeStyle = "rgba(255,255,255,.05)"; x.lineWidth = 1; for (let X = 0; X < CERT_W; X += 80) { x.beginPath(); x.moveTo(X, 0); x.lineTo(X, CERT_H); x.stroke(); } for (let Y = 0; Y < CERT_H; Y += 80) { x.beginPath(); x.moveTo(0, Y); x.lineTo(CERT_W, Y); x.stroke(); }
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    let p = 900; for (let i = 0; i < 38; i++) { const X = 40 + i * 42, o = p, c2 = p - 12 - rnd() * 34 + (rnd() < .3 ? 40 : 0), hi = Math.min(o, c2) - rnd() * 22, lo = Math.max(o, c2) + rnd() * 22, up = c2 < o;
      x.globalAlpha = .55; x.strokeStyle = x.fillStyle = up ? "#1fd18b" : "#ff5d6c"; x.beginPath(); x.moveTo(X + 11, hi); x.lineTo(X + 11, lo); x.stroke(); x.fillRect(X, Math.min(o, c2), 22, Math.max(4, Math.abs(c2 - o))); p = c2; }
    x.globalAlpha = 1;
    const fade = x.createLinearGradient(0, 0, CERT_W, 0); fade.addColorStop(0, "rgba(5,9,10,.97)"); fade.addColorStop(.62, "rgba(5,9,10,.88)"); fade.addColorStop(1, "rgba(5,9,10,.2)"); x.fillStyle = fade; x.fillRect(0, 0, CERT_W, CERT_H);
    text("AJ", 110, 150, F(900, 44), "#fff"); x.font = F(900, 44); text("FX", 110 + x.measureText("AJ").width, 150, F(900, 44), "#1fd18b");
    text("● ORDER FILLED", 330, 146, F(400, 20, "CMono"), "#1fd18b", "left", 3);
    text("PAYOUT EXECUTED", 110, 290, F(400, 26, "CMono"), "rgba(255,255,255,.55)", "left", 5);
    text("+" + d.amount, 104, 480, F(900, fit("+" + d.amount, 1000, 900, 190)), "#1fd18b", "left", -5);
    text(d.name, 110, 575, F(900, fit(d.name, 900, 900, 60)), "#fff");
    const rows = [["SYMBOL", "AJFX/" + (String(d.amount).startsWith("$") ? "USDT" : "INR")], ["SIZE", pts + " PTS"], ["ROUTE", d.method.toUpperCase()], ["TIME", d.date.toUpperCase()], ["TICKET", d.no]];
    rows.forEach(([k, v], i) => { const Y = 660 + i * 50; text(k, 110, Y, F(400, 22, "CMono"), "rgba(255,255,255,.45)", "left", 3); text(v, 420, Y, F(400, 22, "CMono"), "#e8fff4", "left", 2); });
    rr(CERT_W - 430, CERT_H - 230, 320, 130, 18); x.strokeStyle = "rgba(31,209,139,.5)"; x.lineWidth = 2; x.stroke();
    text("Anurag Jat", CERT_W - 270, CERT_H - 155, F(400, 52, "CSerif"), "#fff", "center"); text("APPROVED BY", CERT_W - 270, CERT_H - 122, F(400, 15, "CMono"), "rgba(255,255,255,.45)", "center", 3);
  }

  else if (style === "boarding") { // boarding pass: challenge → funded → paid
    x.fillStyle = "#16112b"; x.fillRect(0, 0, CERT_W, CERT_H);
    const main = 1130;
    rr(70, 120, CERT_W - 140, CERT_H - 240, 34); x.fillStyle = "#fbfaff"; x.fill();
    x.fillStyle = "#16112b"; [[main, 120], [main, CERT_H - 120]].forEach(([X, Y]) => { x.beginPath(); x.arc(X, Y, 30, 0, 7); x.fill(); });
    x.strokeStyle = "#c9c2e6"; x.lineWidth = 3; x.setLineDash([12, 12]); x.beginPath(); x.moveTo(main, 160); x.lineTo(main, CERT_H - 160); x.stroke(); x.setLineDash([]);
    x.save(); rr(70, 120, main - 70, 120, [34, 0, 0, 0]); x.fillStyle = "#7c4dff"; x.fill(); x.restore();
    text("AJ", 120, 198, F(900, 46), "#fff"); x.font = F(900, 46); text("FX", 120 + x.measureText("AJ").width, 198, F(900, 46), "#e3d8ff");
    text("PAYOUT PASS", main - 50, 192, F(400, 24, "CMono"), "#fff", "right", 6);
    text("EVAL", 130, 400, F(900, 120), "#16112b", "left", -2); text("Challenge", 134, 440, F(500, 24), "#7a7396");
    x.strokeStyle = "#7c4dff"; x.lineWidth = 4; x.setLineDash([4, 14]); x.lineCap = "round"; x.beginPath(); x.moveTo(470, 360); x.lineTo(760, 360); x.stroke(); x.setLineDash([]);
    text("✈", 615, 378, F(700, 54), "#7c4dff", "center");
    text("PAID", 1050, 400, F(900, 120), "#7c4dff", "right", -2); text("Funded & paid", 1046, 440, F(500, 24), "#7a7396", "right");
    [["PASSENGER", d.name, 130], ["AMOUNT", d.amount, 130 + 0]].slice(0, 1).forEach(([k, v, X]) => { text(k, X, 540, F(400, 18, "CMono"), "#7a7396", "left", 3); text(v, X, 590, F(900, fit(v, 900, 900, 48)), "#16112b"); });
    [["AMOUNT", d.amount], ["POINTS", pts], ["DATE", d.date], ["VIA", d.method]].forEach(([k, v], i) => { const X = 130 + i * 240; text(k, X, 680, F(400, 18, "CMono"), "#7a7396", "left", 3); text(v, X, 722, F(900, i ? 30 : 40), i ? "#16112b" : "#7c4dff"); });
    text("Anurag Jat", 130, 820, F(400, 50, "CSerif"), "#16112b");
    for (let i = 0, X = 600; X < 1060; i++) { const w = [3, 6, 2, 4, 8, 3][(i * 7 + d.no.length) % 6]; x.fillStyle = "#16112b"; x.fillRect(X, 770, w, 70); X += w + [4, 3, 6][i % 3]; }
    text("SEAT", main + 60, 260, F(400, 18, "CMono"), "#7a7396", "left", 3); text("1A", main + 60, 330, F(900, 70), "#16112b");
    text("GATE", main + 60, 410, F(400, 18, "CMono"), "#7a7396", "left", 3); text("AJFX", main + 60, 470, F(900, 54), "#16112b");
    text("NO.", main + 60, 550, F(400, 18, "CMono"), "#7a7396", "left", 3); text(d.no, main + 60, 590, F(700, fit(d.no, 300, 700, 30)), "#16112b");
    rr(main + 60, 680, 300, 76, 38); x.fillStyle = "#1fd18b"; x.fill(); text("BOARDED ✓", main + 210, 728, F(900, 26), "#05301e", "center", 2);
  }

  else if (style === "receipt") { // thermal receipt on violet
    const bg = x.createLinearGradient(0, 0, CERT_W, CERT_H); bg.addColorStop(0, "#7c4dff"); bg.addColorStop(1, "#3b1fa8"); x.fillStyle = bg; x.fillRect(0, 0, CERT_W, CERT_H);
    text("PAID.", 90, 560, F(900, 300), "rgba(255,255,255,.13)", "left", -12);
    text("AJ", 90, 150, F(900, 50), "#fff"); x.font = F(900, 50); text("FX", 90 + x.measureText("AJ").width, 150, F(900, 50), "#d6c8ff");
    text("Another trader", 90, 760, F(400, 60, "CSerif"), "#fff"); text("got paid.", 90, 830, F(400, 60, "CSerif"), "#fff");
    const RX = 900, RW = 560, RY = 60, RH = 880;
    x.save(); x.translate(RX + RW / 2, RY + RH / 2); x.rotate(0.035); x.translate(-RW / 2, -RH / 2);
    x.beginPath(); x.moveTo(0, 0); for (let X = 0; X <= RW; X += 20) x.lineTo(X, (X / 20) % 2 ? 12 : 0); x.lineTo(RW, RH); for (let X = RW; X >= 0; X -= 20) x.lineTo(X, RH - ((X / 20) % 2 ? 12 : 0)); x.closePath(); x.fillStyle = "#fbfaf6"; x.fill();
    const L = 44, R = RW - 44, M = (k, v, Y, b) => { text(k, L, Y, F(400, 24, "CMono"), "#333"); text(v, R, Y, F(b ? 700 : 400, 24, b ? "CInter" : "CMono"), "#111", "right"); };
    const dash = Y => { x.fillStyle = "#999"; for (let X = L; X < R; X += 16) x.fillRect(X, Y, 8, 2); };
    text("AJFX REWARDS", RW / 2, 90, F(900, 34), "#111", "center", 3); text("PAYOUT RECEIPT", RW / 2, 128, F(400, 20, "CMono"), "#555", "center", 4);
    dash(160); M("DATE", d.date, 210); M("RCPT NO", d.no, 250); M("PAID VIA", d.method, 290); dash(320);
    text("PAID TO", L, 370, F(400, 22, "CMono"), "#555", "left", 2); text(d.name, L, 415, F(700, fit(d.name, R - L, 700, 36)), "#111");
    dash(450); M("POINTS USED", pts, 500); M("RATE", "1 PT = ₹1", 540); dash(570);
    text("TOTAL", L, 640, F(900, 34), "#111"); text(d.amount, R, 645, F(900, fit(d.amount, 300, 900, 56)), "#111", "right");
    dash(680); text("*** THANK YOU FOR TRADING ***", RW / 2, 730, F(400, 20, "CMono"), "#333", "center", 1);
    for (let i = 0, X = 70; X < RW - 70; i++) { const w = [2, 5, 3, 1, 4][(i * 3) % 5]; x.fillStyle = "#111"; x.fillRect(X, 760, w, 70); X += w + [3, 2, 4][i % 3]; }
    x.restore();
  }

  else if (style === "news") { // front page headline
    x.fillStyle = "#f3efe6"; x.fillRect(0, 0, CERT_W, CERT_H);
    text("THE AJFX TIMES", 800, 150, F(400, 104, "CSerif"), "#111", "center");
    x.fillStyle = "#111"; x.fillRect(80, 180, CERT_W - 160, 6); x.fillRect(80, 236, CERT_W - 160, 2);
    text(`${d.date.toUpperCase()}   ·   PAYOUT EDITION   ·   NO. ${d.no}`, 800, 220, F(400, 20, "CMono"), "#111", "center", 3);
    const hl = `${d.name.split(" ")[0].toUpperCase()} GETS PAID ${d.amount}`;
    text(hl, 800, 400, F(900, fit(hl, 1440, 900, 140)), "#111", "center", -4);
    text(`AJFX member cashes out ${pts} reward points via ${d.method}`, 800, 470, F(400, 46, "CSerif"), "#333", "center");
    x.fillStyle = "#111"; x.fillRect(80, 520, CERT_W - 160, 2);
    const col = (X, lines) => lines.forEach((l, i) => text(l, X, 580 + i * 40, F(500, 24), "#222"));
    col(80, [`${d.name} has been paid ${d.amount}`, "after earning AJFX reward points on", "prop firm challenges bought with", "code AJFX. The payout was checked", "and sent by hand."]);
    col(580, ["Every challenge bought with the", "AJFX code earns points, and every", "point is worth ₹1. Points can be", "cashed out by UPI, bank transfer", "or USDT from the dashboard."]);
    x.fillStyle = "#111"; x.fillRect(540, 550, 2, 200); x.fillRect(1060, 550, 2, 200);
    rr(1100, 556, 420, 190, 6); x.strokeStyle = "#111"; x.lineWidth = 3; x.stroke();
    text("AMOUNT PAID", 1310, 600, F(400, 18, "CMono"), "#111", "center", 3); text(d.amount, 1310, 690, F(900, fit(d.amount, 380, 900, 80)), "#111", "center", -2);
    x.fillStyle = "#111"; x.fillRect(80, 800, CERT_W - 160, 2);
    text("Signed,", 80, 870, F(400, 36, "CSerif"), "#555"); text("Anurag Jat", 200, 870, F(400, 56, "CSerif"), "#111");
    text("ajfx.anuragjat.com", CERT_W - 80, 870, F(700, 24), "#111", "right");
  }

  else if (style === "poster") { // bold swiss poster
    x.fillStyle = "#c6ff3d"; x.fillRect(0, 0, CERT_W, CERT_H);
    x.fillStyle = "#0b0b10"; x.fillRect(0, 0, 560, CERT_H);
    text("AJ", 70, 140, F(900, 56), "#fff"); x.font = F(900, 56); text("FX", 70 + x.measureText("AJ").width, 140, F(900, 56), "#c6ff3d");
    x.save(); x.translate(340, CERT_H - 60); x.rotate(-Math.PI / 2); text("PAYOUT", 0, 0, F(900, fit("PAYOUT", 700, 900, 230)), "#c6ff3d", "left", -8); x.restore();
    text("CERTIFIED", 640, 150, F(400, 24, "CMono"), "#0b0b10", "left", 8);
    text(d.amount, 630, 400, F(900, fit(d.amount, 880, 900, 240)), "#0b0b10", "left", -10);
    text("paid to", 640, 490, F(400, 54, "CSerif"), "#0b0b10");
    text(d.name, 640, 580, F(900, fit(d.name, 860, 900, 80)), "#0b0b10", "left", -2);
    x.fillStyle = "#0b0b10"; x.fillRect(640, 640, 880, 4);
    [["POINTS", pts], ["VIA", d.method], ["DATE", d.date], ["NO.", d.no]].forEach(([k, v], i) => { const X = 640 + (i % 2) * 440, Y = 710 + Math.floor(i / 2) * 90; text(k, X, Y, F(400, 18, "CMono"), "#0b0b10", "left", 3); text(v, X, Y + 40, F(900, 32), "#0b0b10"); });
    text("Anurag Jat", CERT_W - 80, 950, F(400, 46, "CSerif"), "#0b0b10", "right");
  }

  else if (style === "metal") { // black metal card on a dark desk
    const bg = x.createRadialGradient(800, 420, 100, 800, 500, 1000); bg.addColorStop(0, "#26232f"); bg.addColorStop(1, "#08070b"); x.fillStyle = bg; x.fillRect(0, 0, CERT_W, CERT_H);
    const CX = 330, CY = 150, CW = 940, CH = 590;
    x.save(); x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = 60; x.shadowOffsetY = 30; rr(CX, CY, CW, CH, 40); x.fillStyle = "#111"; x.fill(); x.restore();
    x.save(); rr(CX, CY, CW, CH, 40); x.clip();
    const mg = x.createLinearGradient(CX, CY, CX + CW, CY + CH); mg.addColorStop(0, "#2c2b31"); mg.addColorStop(.45, "#131217"); mg.addColorStop(.55, "#1b1a20"); mg.addColorStop(1, "#0b0b0e"); x.fillStyle = mg; x.fillRect(CX, CY, CW, CH);
    for (let Y = CY; Y < CY + CH; Y += 3) { x.fillStyle = `rgba(255,255,255,${(Math.sin(Y * 12.9898) * 43758.5453 % 1 + 1) % 1 * .025})`; x.fillRect(CX, Y, CW, 1); }
    x.restore(); rr(CX, CY, CW, CH, 40); x.strokeStyle = "rgba(255,255,255,.18)"; x.lineWidth = 2; x.stroke();
    text("AJ", CX + 60, CY + 100, F(900, 52), "#e9e6f2"); x.font = F(900, 52); text("FX", CX + 60 + x.measureText("AJ").width, CY + 100, F(900, 52), "#a58bff");
    text("PAYOUT", CX + CW - 60, CY + 96, F(400, 22, "CMono"), "rgba(255,255,255,.55)", "right", 6);
    const cg2 = x.createLinearGradient(CX + 60, CY + 170, CX + 190, CY + 270); cg2.addColorStop(0, "#e8d28f"); cg2.addColorStop(.5, "#b8954a"); cg2.addColorStop(1, "#f0dfa6");
    rr(CX + 60, CY + 170, 130, 100, 16); x.fillStyle = cg2; x.fill(); x.strokeStyle = "rgba(60,40,0,.45)"; x.lineWidth = 2;
    [[CX + 60, CY + 205, CX + 190, CY + 205], [CX + 60, CY + 235, CX + 190, CY + 235], [CX + 125, CY + 170, CX + 125, CY + 205], [CX + 125, CY + 235, CX + 125, CY + 270]].forEach(([a, b, c3, e]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c3, e); x.stroke(); });
    x.strokeStyle = "rgba(255,255,255,.5)"; x.lineWidth = 4; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(CX + 230, CY + 220, 18 + i * 14, -0.7, 0.7); x.stroke(); }
    const emb = (t, X, Y, f, al = "left") => { text(t, X + 2, Y + 2, f, "rgba(0,0,0,.7)", al, 4); const eg = x.createLinearGradient(0, Y - 60, 0, Y); eg.addColorStop(0, "#ffffff"); eg.addColorStop(1, "#9c98a8"); text(t, X, Y, f, eg, al, 4); };
    emb(d.amount, CX + 60, CY + 400, F(900, fit(d.amount, 800, 900, 110)));
    emb(d.name.toUpperCase(), CX + 60, CY + 520, F(700, fit(d.name.toUpperCase(), 560, 700, 36)));
    text("PAID " + d.date.toUpperCase(), CX + CW - 60, CY + 470, F(400, 20, "CMono"), "rgba(255,255,255,.55)", "right", 3);
    text(d.no, CX + CW - 60, CY + 520, F(700, 26), "#e9e6f2", "right", 3);
    text(`${pts} points cashed out via ${d.method}`, 800, 850, F(500, 30), "rgba(255,255,255,.7)", "center");
    text("Anurag Jat", 800, 925, F(400, 48, "CSerif"), "#fff", "center");
  }

  else if (style === "deco") { // art deco, gold foil on black
    x.fillStyle = "#0b0a08"; x.fillRect(0, 0, CERT_W, CERT_H);
    const gold = (X0, Y0, X1, Y1) => { const g = x.createLinearGradient(X0, Y0, X1, Y1); g.addColorStop(0, "#f6e2a6"); g.addColorStop(.35, "#c79a45"); g.addColorStop(.6, "#fff0c2"); g.addColorStop(1, "#a97b2c"); return g; };
    const G = gold(0, 0, CERT_W, CERT_H);
    x.strokeStyle = G; x.lineWidth = 3; x.strokeRect(50, 50, CERT_W - 100, CERT_H - 100); x.lineWidth = 1.5; x.strokeRect(68, 68, CERT_W - 136, CERT_H - 136);
    // sunburst fan at top
    x.save(); x.beginPath(); x.rect(68, 68, CERT_W - 136, 330); x.clip(); x.strokeStyle = "rgba(214,173,92,.35)"; x.lineWidth = 2;
    for (let a = 0; a <= 36; a++) { const ang = Math.PI + a * Math.PI / 36; x.beginPath(); x.moveTo(800, 330); x.lineTo(800 + Math.cos(ang) * 900, 330 + Math.sin(ang) * 900); x.stroke(); }
    x.restore();
    for (let r = 60; r <= 180; r += 40) { x.beginPath(); x.arc(800, 330, r, Math.PI, 0); x.strokeStyle = G; x.lineWidth = 2; x.stroke(); }
    x.fillStyle = "#0b0a08"; x.beginPath(); x.arc(800, 330, 50, 0, 7); x.fill(); x.strokeStyle = G; x.lineWidth = 3; x.stroke();
    text("AJ", 800, 346, F(900, 40), G, "center");
    // stepped corners
    [[68, 68, 1, 1], [CERT_W - 68, 68, -1, 1], [68, CERT_H - 68, 1, -1], [CERT_W - 68, CERT_H - 68, -1, -1]].forEach(([X, Y, sx, sy]) => { x.strokeStyle = G; x.lineWidth = 2; for (let i = 1; i <= 3; i++) { x.beginPath(); x.moveTo(X + sx * i * 22, Y); x.lineTo(X + sx * i * 22, Y + sy * i * 22); x.lineTo(X, Y + sy * i * 22); x.stroke(); } });
    text("AJFX  ·  PAYOUT  ·  CERTIFICATE", 800, 440, F(400, 22, "CMono"), G, "center", 8);
    text(d.name, 800, 540, F(400, fit(d.name, 1100, 400, 96, "CSerif"), "CSerif"), "#f8ecd0", "center");
    x.fillStyle = G; x.fillRect(560, 575, 480, 2); x.save(); x.translate(800, 576); x.rotate(Math.PI / 4); x.fillRect(-8, -8, 16, 16); x.restore();
    text(d.amount, 800, 720, F(900, fit(d.amount, 900, 900, 130)), gold(500, 600, 1100, 720), "center", 2);
    text(`${pts} reward points  ·  paid via ${d.method}`, 800, 780, F(500, 26), "#bfa77a", "center", 2);
    [["DATE", d.date, 300], ["NO.", d.no, 1300]].forEach(([k, v, X]) => { text(k, X, 860, F(400, 18, "CMono"), "#bfa77a", "center", 5); text(v, X, 900, F(700, 28), "#f8ecd0", "center", 1); });
    text("Anurag Jat", 800, 900, F(400, 52, "CSerif"), G, "center");
  }

  else if (style === "success") { // payment success screen on a phone + headline
    const bg = x.createLinearGradient(0, 0, CERT_W, CERT_H); bg.addColorStop(0, "#efeaff"); bg.addColorStop(1, "#dcd2ff"); x.fillStyle = bg; x.fillRect(0, 0, CERT_W, CERT_H);
    x.fillStyle = "rgba(124,77,255,.10)"; x.beginPath(); x.arc(1150, 500, 430, 0, 7); x.fill();
    text("AJ", 110, 160, F(900, 50), "#14102a"); x.font = F(900, 50); text("FX", 110 + x.measureText("AJ").width, 160, F(900, 50), "#7c4dff");
    text("Payout", 110, 360, F(900, 120), "#14102a", "left", -4); text("received.", 110, 480, F(400, 124, "CSerif"), "#7c4dff", "left", -2);
    text(`${d.name} cashed out ${pts}`, 110, 580, F(500, 32), "#4b4470"); text("AJFX reward points.", 110, 625, F(500, 32), "#4b4470");
    text("Anurag Jat", 110, 830, F(400, 56, "CSerif"), "#14102a"); text("FOUNDER, AJFX", 110, 868, F(400, 16, "CMono"), "#7b74a0", "left", 3);
    const PX = 900, PY = 70, PW = 470, PH = 860;
    x.save(); x.shadowColor = "rgba(40,20,120,.35)"; x.shadowBlur = 70; x.shadowOffsetY = 30; rr(PX, PY, PW, PH, 64); x.fillStyle = "#0f0d18"; x.fill(); x.restore();
    rr(PX + 14, PY + 14, PW - 28, PH - 28, 52); x.fillStyle = "#ffffff"; x.fill();
    rr(PX + PW / 2 - 70, PY + 30, 140, 34, 17); x.fillStyle = "#0f0d18"; x.fill();
    const cx2 = PX + PW / 2;
    x.fillStyle = "#e7fbf1"; x.beginPath(); x.arc(cx2, PY + 210, 86, 0, 7); x.fill(); x.fillStyle = "#1fc47d"; x.beginPath(); x.arc(cx2, PY + 210, 62, 0, 7); x.fill();
    x.strokeStyle = "#fff"; x.lineWidth = 12; x.lineCap = "round"; x.lineJoin = "round"; x.beginPath(); x.moveTo(cx2 - 26, PY + 212); x.lineTo(cx2 - 6, PY + 232); x.lineTo(cx2 + 30, PY + 192); x.stroke();
    text("Payment successful", cx2, PY + 355, F(700, 30), "#14102a", "center");
    text(d.amount, cx2, PY + 450, F(900, fit(d.amount, PW - 80, 900, 84)), "#14102a", "center", -2);
    text("to " + d.name, cx2, PY + 500, F(500, fit("to " + d.name, PW - 80, 500, 24)), "#6b6588", "center");
    [["From", "AJFX Rewards"], ["Method", d.method], ["Points", pts], ["Date", d.date], ["Ref no.", d.no]].forEach(([k, v], i) => { const Y = PY + 590 + i * 46; text(k, PX + 50, Y, F(500, 22), "#8a84a6"); text(v, PX + PW - 50, Y, F(700, 22), "#14102a", "right"); if (i) { x.fillStyle = "#f0eef6"; x.fillRect(PX + 50, Y - 32, PW - 100, 1); } });
  }

  else if (style === "note") { // banknote
    x.fillStyle = "#101018"; x.fillRect(0, 0, CERT_W, CERT_H);
    const NX = 90, NY = 170, NW = 1420, NH = 660;
    x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 40; x.shadowOffsetY = 20; rr(NX, NY, NW, NH, 18); x.fillStyle = "#e6f0e4"; x.fill(); x.restore();
    x.save(); rr(NX, NY, NW, NH, 18); x.clip();
    const ng = x.createLinearGradient(NX, 0, NX + NW, 0); ng.addColorStop(0, "#d9c9ff"); ng.addColorStop(.5, "#efe9ff"); ng.addColorStop(1, "#cbb8ff"); x.fillStyle = ng; x.fillRect(NX, NY, NW, NH);
    x.strokeStyle = "rgba(91,63,214,.18)"; x.lineWidth = 1.2;
    for (let k = 0; k < 60; k++) { x.beginPath(); for (let t = 0; t <= 6.3; t += .05) { const r = 120 + k * 3 + Math.sin(t * 7 + k * .3) * 14; const X = NX + 1150 + Math.cos(t) * r, Y = NY + 330 + Math.sin(t) * r * .8; t ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
    for (let k = 0; k < 30; k++) { x.beginPath(); for (let X = NX; X <= NX + 700; X += 6) { const Y = NY + 40 + k * 20 + Math.sin(X / 40 + k) * 6; X === NX ? x.moveTo(X, Y) : x.lineTo(X, Y); } x.stroke(); }
    x.restore();
    rr(NX + 24, NY + 24, NW - 48, NH - 48, 10); x.strokeStyle = "#4a2fb8"; x.lineWidth = 3; x.stroke();
    x.fillStyle = "#4a2fb8"; x.beginPath(); x.arc(NX + 1150, NY + 330, 140, 0, 7); x.fill();
    x.fillStyle = "#efe9ff"; x.beginPath(); x.arc(NX + 1150, NY + 330, 122, 0, 7); x.fill();
    text("AJ", NX + 1150, NY + 360, F(900, 90), "#4a2fb8", "center"); text("FX", NX + 1150, NY + 420, F(900, 40), "#4a2fb8", "center", 10);
    text("AJFX RESERVE", NX + 80, NY + 120, F(900, 54), "#2a1b73", "left", 6);
    text("PAYOUT NOTE", NX + 80, NY + 160, F(400, 22, "CMono"), "#4a2fb8", "left", 6);
    text(d.no, NX + NW - 80, NY + 110, F(400, 28, "CMono"), "#c0263b", "right", 4);
    text("Pay to the bearer", NX + 80, NY + 260, F(400, 40, "CSerif"), "#2a1b73");
    text(d.name, NX + 80, NY + 330, F(900, fit(d.name, 760, 900, 64)), "#1a1050");
    text(d.amount, NX + 80, NY + 480, F(900, fit(d.amount, 800, 900, 140)), "#2a1b73", "left", -3);
    text(certWords(String(d.amount).replace(/[^\d.]/g, ""), String(d.amount).startsWith("$") ? "usd" : "inr"), NX + 80, NY + 530, F(400, 28, "CSerif"), "#4a2fb8");
    text(`${pts} PTS · ${d.method.toUpperCase()} · ${d.date.toUpperCase()}`, NX + 80, NY + 600, F(400, 20, "CMono"), "#2a1b73", "left", 3);
    text("Anurag Jat", NX + NW - 100, NY + 600, F(400, 46, "CSerif"), "#1a1050", "right");
    text(d.no, NX + 80, NY + NH - 40, F(400, 18, "CMono"), "rgba(192,38,59,.0)");
    text("Certified payout · ajfx.anuragjat.com", 800, 920, F(500, 24), "rgba(255,255,255,.5)", "center", 1);
  }

  else if (style === "aurora") { // big type over a soft colour field, white plate
    const bg = x.createLinearGradient(0, 0, CERT_W, CERT_H); bg.addColorStop(0, "#1b0f4a"); bg.addColorStop(1, "#05040c"); x.fillStyle = bg; x.fillRect(0, 0, CERT_W, CERT_H);
    [[300, 900, 700, "rgba(255,92,170,.55)"], [1300, 150, 650, "rgba(90,170,255,.45)"], [900, 600, 500, "rgba(124,77,255,.6)"]].forEach(([X, Y, R, col]) => { const g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, CERT_W, CERT_H); });
    for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .05})`; x.fillRect(Math.random() * CERT_W, Math.random() * CERT_H, 2, 2); }
    text("PAID", 60, 330, F(900, 330), "rgba(255,255,255,.95)", "left", -18);
    text("AJ", CERT_W - 220, 120, F(900, 44), "#fff"); x.font = F(900, 44); text("FX", CERT_W - 220 + x.measureText("AJ").width, 120, F(900, 44), "#c9b8ff");
    rr(70, 430, 860, 470, 30); x.fillStyle = "#ffffff"; x.fill();
    text("PAYOUT CERTIFICATE", 120, 500, F(400, 20, "CMono"), "#7c4dff", "left", 5);
    text(d.name, 120, 580, F(900, fit(d.name, 760, 900, 58)), "#0b0b10", "left", -1);
    text(d.amount, 116, 720, F(900, fit(d.amount, 760, 900, 120)), "#0b0b10", "left", -4);
    text(`for ${pts} AJFX reward points`, 120, 770, F(400, 34, "CSerif"), "#6d6a7c");
    text(`${d.date}  ·  ${d.method}  ·  ${d.no}`, 120, 850, F(500, 22), "#6d6a7c");
    text("Anurag Jat", CERT_W - 90, 860, F(400, 64, "CSerif"), "#fff", "right");
    text("FOUNDER, AJFX", CERT_W - 90, 896, F(400, 16, "CMono"), "rgba(255,255,255,.6)", "right", 3);
  }

  else { // "minimal"
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, CERT_W, CERT_H);
    x.fillStyle = "#7c4dff"; x.fillRect(0, 0, 22, CERT_H);
    text("AJ", 110, 150, F(900, 44), "#0b0b10"); x.font = F(900, 44); text("FX", 110 + x.measureText("AJ").width, 150, F(900, 44), "#7c4dff");
    text("PAYOUT CERTIFICATE", CERT_W - 110, 146, F(400, 20, "CMono"), "#6d6a7c", "right", 4);
    x.fillStyle = "#ececf3"; x.fillRect(110, 190, CERT_W - 220, 2);
    text("paid to", 110, 300, F(400, 54, "CSerif"), "#6d6a7c");
    text(d.name, 110, 395, F(900, fit(d.name, 1300, 900, 86)), "#0b0b10", "left", -2);
    text(d.amount, 104, 600, F(900, fit(d.amount, 1350, 900, 230)), "#0b0b10", "left", -8);
    text(`for ${pts} reward points.`, 110, 715, F(400, 52, "CSerif"), "#7c4dff");
    let X = 110; [["Date", d.date], ["Paid via", d.method], ["No.", d.no]].forEach(([k, v]) => {
      const t = `${k}  ${v}`; x.font = F(700, 24); const w = x.measureText(t).width + 48;
      rr(X, 790, w, 60, 30); x.fillStyle = "#f3f0ff"; x.fill(); text(k, X + 24, 829, F(500, 24), "#6d6a7c"); x.font = F(500, 24); text(v, X + 24 + x.measureText(k + "  ").width, 829, F(700, 24), "#0b0b10"); X += w + 14; });
    text("Anurag Jat", CERT_W - 110, 835, F(400, 56, "CSerif"), "#0b0b10", "right");
    text("ajfx.anuragjat.com", CERT_W - 110, 905, F(500, 20), "#9a97a8", "right");
  }
}
async function drawCert(c, style, d) { await certFonts(); certDraw(c, style, d); return c; }

/* The design used for real certificates (chosen: black metal card). */
const CERT_STYLE = "metal";
const certNo = r => "AJFX-" + String(r.id || "").slice(0, 6).toUpperCase();
function certFor(r) {
  return { name: String(r.name || "AJFX member").trim(), amount: payoutInr(r.method) ? fmtINR(r.inr) : fmtUSD(r.usd), points: r.points,
    method: payoutName(r.method), date: fmtDate(r.reviewed || r.created), no: certNo(r) };
}
/* → JPEG data URL (small enough to attach to an email) */
async function certImage(r, q = 0.9) { const c = document.createElement("canvas"); await drawCert(c, CERT_STYLE, certFor(r)); return c.toDataURL("image/jpeg", q); }
async function downloadCert(r) {
  const a = document.createElement("a"); a.href = await certImage(r, 0.95); a.download = certNo(r) + "-payout-certificate.jpg";
  document.body.appendChild(a); a.click(); a.remove();
}

/* =====================================================================
   All-time verified payouts certificate (sum of a member's approved
   prop firm payouts). d = { name, total, count, firms:[{name, amount}], since, until, no, link }
   ===================================================================== */
/* ---------- tiny QR code maker (byte mode, error level M, versions 1–10) ----------
   Returns a square array of rows (true = dark module), without the quiet zone. */
function qrMatrix(text) {
  const data = [...new TextEncoder().encode(text)];
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const rawMods = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const cap = v => Math.floor(rawMods(v) / 8) - ECC[v] * BLK[v];
  let ver = 1; while (ver <= 10 && 4 + (ver < 10 ? 8 : 16) + 8 * data.length > cap(ver) * 8) ver++;
  if (ver > 10) throw new Error("QR text too long");
  // bit stream
  const bits = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(4, 4); put(data.length, ver < 10 ? 8 : 16); data.forEach(b => put(b, 8));
  const capBits = cap(ver) * 8; put(0, Math.min(4, capBits - bits.length)); while (bits.length % 8) bits.push(0);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let p = 0xEC; cw.length < cap(ver); p ^= 0xEC ^ 0x11) cw.push(p);
  // Reed–Solomon error correction, blocks interleaved
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 255; };
  const ecLen = ECC[ver], nb = BLK[ver], raw = Math.floor(rawMods(ver) / 8);
  const div = new Array(ecLen).fill(0); div[ecLen - 1] = 1; for (let i = 0, root = 1; i < ecLen; i++) { for (let j = 0; j < ecLen; j++) { div[j] = mul(div[j], root); if (j + 1 < ecLen) div[j] ^= div[j + 1]; } root = mul(root, 2); }
  const rem = d => { const r = new Array(ecLen).fill(0); d.forEach(b => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); }); return r; };
  const nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), blocks = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = cw.slice(k, k += shortLen - ecLen + (i < nShort ? 0 : 1)), e = rem(d); if (i < nShort) d.push(0); blocks.push(d.concat(e)); }
  const out = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - ecLen || j >= nShort) out.push(b[i]); });
  // modules
  const n = ver * 4 + 17, M = Array.from({ length: n }, () => new Array(n).fill(false)), F = Array.from({ length: n }, () => new Array(n).fill(false));
  const set = (x, y, v) => { M[y][x] = !!v; F[y][x] = true; };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
  if (ver > 1) { const na = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2, pos = [6]; for (let p = n - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
    pos.forEach((a, i) => pos.forEach((b, j) => { if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); })); }
  const fmt = mask => { const d = mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412, g = i => (b >>> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, g(i)); set(8, n - 8, 1); };
  fmt(0);
  if (ver >= 7) { let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = (ver << 12) | r;
    for (let i = 0; i < 18; i++) { const v = (b >>> i) & 1, a = n - 11 + i % 3, c = Math.floor(i / 3); set(a, c, v); set(c, a, v); } }
  for (let right = n - 1, i = 0; right >= 1; right -= 2) { if (right === 6) right = 5;
    for (let v = 0; v < n; v++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - v : v;
      if (!F[y][x] && i < out.length * 8) { M[y][x] = ((out[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; } } }
  // pick the mask with the lowest penalty
  const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
  const apply = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && MASKS[k](x, y)) M[y][x] = !M[y][x]; };
  const score = () => { let s = 0, dark = 0;
    for (let a = 0; a < n; a++) for (const row of [M[a], M.map(r => r[a])]) { let run = 1; for (let i = 1; i <= n; i++) { if (i < n && row[i] === row[i - 1]) run++; else { if (run >= 5) s += run - 2; run = 1; } }
      const str = row.map(v => (v ? 1 : 0)).join(""); s += 40 * ((str.match(/(?=10111010000|00001011101)/g) || []).length); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (M[y][x]) dark++; if (x < n - 1 && y < n - 1 && M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) s += 3; }
    return s + 10 * Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)); };
  let best = 0, bestS = Infinity; for (let k = 0; k < 8; k++) { apply(k); fmt(k); const s = score(); if (s < bestS) { bestS = s; best = k; } apply(k); }
  apply(best); fmt(best);
  return M;
}

function allTimeDraw(c, style, d) {
  c.width = CERT_W; c.height = CERT_H;
  const x = c.getContext("2d"); x.textBaseline = "alphabetic";
  const F = (w, s, fam = "CInter") => `${w} ${s}px ${fam}, Inter, system-ui, sans-serif`;
  const text = (t, X, Y, font, color, align = "left", ls = 0) => { x.font = font; x.fillStyle = color; x.textAlign = align; if ("letterSpacing" in x) x.letterSpacing = ls + "px"; x.fillText(t, X, Y); if ("letterSpacing" in x) x.letterSpacing = "0px"; };
  const rr = (X, Y, W, H, r) => { x.beginPath(); x.roundRect(X, Y, W, H, r); };
  const fit = (t, max, w, size, fam) => { let s = size; x.font = F(w, s, fam); while (x.measureText(t).width > max && s > 18) { s -= 2; x.font = F(w, s, fam); } return s; };
  const firms = [...d.firms].sort((a, b) => b.amount - a.amount), top = firms.slice(0, 4), more = firms.length - top.length;
  const usd = n => "$" + Math.round(n).toLocaleString("en-US");
  const logo = (X, Y, s, c2 = "#a58bff") => { text("AJ", X, Y, F(900, s), "#ece9f5"); x.font = F(900, s); text("FX", X + x.measureText("AJ").width, Y, F(900, s), c2); };
  const seal = (X, Y, R, ink, ring) => {
    x.save(); x.translate(X, Y);
    x.beginPath(); x.arc(0, 0, R, 0, Math.PI * 2); x.fillStyle = ring; x.fill();
    x.beginPath(); x.arc(0, 0, R - 10, 0, Math.PI * 2); x.strokeStyle = ink; x.lineWidth = 2; x.stroke();
    const word = R < 80 ? "VERIFIED • AJFX • VERIFIED • AJFX • " : "VERIFIED BY AJFX • VERIFIED BY AJFX • "; x.font = F(700, R < 80 ? 12 : 15, "CMono"); x.fillStyle = ink; x.textAlign = "center";
    [...word].forEach((ch, i) => { x.save(); x.rotate(i * (Math.PI * 2 / word.length)); x.fillText(ch, 0, -R + (R < 80 ? 24 : 30)); x.restore(); });
    x.strokeStyle = ink; x.lineWidth = 7; x.lineCap = "round"; x.lineJoin = "round"; x.beginPath(); x.moveTo(-24, 2); x.lineTo(-6, 20); x.lineTo(26, -16); x.stroke();
    x.restore();
  };
  const metalBg = () => { const bg = x.createRadialGradient(800, 420, 100, 800, 500, 1000); bg.addColorStop(0, "#26232f"); bg.addColorStop(1, "#08070b"); x.fillStyle = bg; x.fillRect(0, 0, CERT_W, CERT_H); };
  const gold = (X0, Y0, X1, Y1) => { const g = x.createLinearGradient(X0, Y0, X1, Y1); g.addColorStop(0, "#f6e2a6"); g.addColorStop(.35, "#c79a45"); g.addColorStop(.6, "#fff0c2"); g.addColorStop(1, "#a97b2c"); return g; };

  if (style === "metal") { // A: full-frame black metal card
    const W = CERT_W, H = CERT_H, P = 90;
    const mg = x.createLinearGradient(0, 0, W, H); mg.addColorStop(0, "#2e2d34"); mg.addColorStop(.42, "#131217"); mg.addColorStop(.58, "#1c1b21"); mg.addColorStop(1, "#09090c"); x.fillStyle = mg; x.fillRect(0, 0, W, H);
    for (let Y = 0; Y < H; Y += 3) { x.fillStyle = `rgba(255,255,255,${(Math.sin(Y * 12.9898) * 43758.5453 % 1 + 1) % 1 * .028})`; x.fillRect(0, Y, W, 1); }
    const sheen = x.createLinearGradient(0, 0, W, H); sheen.addColorStop(.25, "rgba(255,255,255,0)"); sheen.addColorStop(.4, "rgba(255,255,255,.06)"); sheen.addColorStop(.55, "rgba(255,255,255,0)"); x.fillStyle = sheen; x.fillRect(0, 0, W, H);
    rr(26, 26, W - 52, H - 52, 46); x.strokeStyle = gold(0, 0, W, H); x.lineWidth = 3; x.stroke();
    logo(P, 150, 64);
    text("ALL-TIME VERIFIED PAYOUTS", W - P, 140, F(400, 24, "CMono"), "#e6cf8e", "right", 6);
    // chip + contactless
    const cg = x.createLinearGradient(P, 210, P + 140, 320); cg.addColorStop(0, "#e8d28f"); cg.addColorStop(.5, "#b8954a"); cg.addColorStop(1, "#f0dfa6");
    rr(P, 210, 140, 106, 18); x.fillStyle = cg; x.fill(); x.strokeStyle = "rgba(60,40,0,.45)"; x.lineWidth = 2;
    [[P, 247, P + 140, 247], [P, 280, P + 140, 280], [P + 70, 210, P + 70, 247], [P + 70, 280, P + 70, 316]].forEach(([a1, b1, c1, e1]) => { x.beginPath(); x.moveTo(a1, b1); x.lineTo(c1, e1); x.stroke(); });
    x.strokeStyle = "rgba(255,255,255,.5)"; x.lineWidth = 4; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(P + 182, 263, 18 + i * 14, -0.7, 0.7); x.stroke(); }
    const emb = (t, X, Y, f, al = "left", ls = 3) => { text(t, X + 2, Y + 3, f, "rgba(0,0,0,.75)", al, ls); const eg = x.createLinearGradient(0, Y - 140, 0, Y); eg.addColorStop(0, "#ffffff"); eg.addColorStop(1, "#9c98a8"); text(t, X, Y, f, eg, al, ls); };
    text("TOTAL PAID BY PROP FIRMS", P, 400, F(400, 22, "CMono"), "rgba(255,255,255,.5)", "left", 5);
    emb(d.total, P, 560, F(900, fit(d.total, 1000, 900, 180)), "left", 1);
    emb(d.name.toUpperCase(), P, 650, F(700, fit(d.name.toUpperCase(), 900, 700, 48)), "left", 5);
    text(`${d.count} VERIFIED PAYOUT${d.count === 1 ? "" : "S"} · ${firms.length} PROP FIRM${firms.length === 1 ? "" : "S"}${d.since ? ` · ${d.since.toUpperCase()}${d.until !== d.since ? " – " + d.until.toUpperCase() : ""}` : ""}`, P, 702, F(400, 21, "CMono"), "rgba(255,255,255,.55)", "left", 2);
    seal(W - P - 100, 318, 100, "#3d2a00", gold(W - P - 200, 218, W - P, 418));
    // QR code: scan it to open this member's public verified payouts page
    if (d.link) { const q = qrMatrix("https://" + d.link), QS = 172, PAD = 16, X0 = W - P - QS - 2 * PAD, Y0 = 452, m = QS / q.length;
      rr(X0, Y0, QS + 2 * PAD, QS + 2 * PAD, 16); x.fillStyle = gold(X0, Y0, X0 + QS, Y0 + QS); x.fill();
      rr(X0 + 4, Y0 + 4, QS + 2 * PAD - 8, QS + 2 * PAD - 8, 12); x.fillStyle = "#f6ecd2"; x.fill();
      x.fillStyle = "#14121a"; q.forEach((row, yy) => row.forEach((on, xx) => { if (on) x.fillRect(X0 + PAD + xx * m, Y0 + PAD + yy * m, m + .4, m + .4); }));
      text("SCAN TO VERIFY", X0 + QS / 2 + PAD, Y0 + QS + 2 * PAD + 32, F(400, 17, "CMono"), "#e6cf8e", "center", 4); }
    x.fillStyle = "rgba(255,255,255,.12)"; x.fillRect(P, 752, W - 2 * P, 2);
    const cols = top.concat(more ? [{ name: `+${more} more`, amount: firms.slice(4).reduce((a2, f) => a2 + f.amount, 0) }] : []), colW = 1040 / Math.max(cols.length, 1);
    const label = (t, max) => { // shrink, then shorten with "…", so a long firm name never runs into the next column
      let sz = 17, ls = 2; const m = (u, z, l) => { x.font = F(400, z, "CMono"); if ("letterSpacing" in x) x.letterSpacing = l + "px"; const w = x.measureText(u).width; if ("letterSpacing" in x) x.letterSpacing = "0px"; return w; };
      while (m(t, sz, ls) > max && sz > 15) { sz--; ls = sz < 16 ? 1 : 2; }
      if (m(t, sz, ls) > max) { while (t.length > 1 && m(t + "…", sz, ls) > max) t = t.slice(0, -1).trimEnd(); t += "…"; }
      return { t, sz, ls }; };
    cols.forEach((f, i) => { const X = P + i * colW, L = label(f.name.toUpperCase(), colW - 28); text(L.t, X, 810, F(400, L.sz, "CMono"), "rgba(255,255,255,.5)", "left", L.ls); text(usd(f.amount), X, 856, F(800, fit(usd(f.amount), colW - 24, 800, 36)), "#f1edf9"); });
    text("Anurag Jat", W - P, 862, F(400, 66, "CSerif"), "#ffffff", "right");
    x.fillStyle = "rgba(230,207,142,.55)"; x.fillRect(W - P - 330, 884, 330, 1.5);
    text("FOUNDER & CEO, AJFX", W - P, 920, F(400, 18, "CMono"), "#e6cf8e", "right", 4);
  }

  else if (style === "plaque") { // B: hall-of-fame plaque, gold on black
    x.fillStyle = "#0a0908"; x.fillRect(0, 0, CERT_W, CERT_H);
    const glow = x.createRadialGradient(800, 380, 50, 800, 380, 800); glow.addColorStop(0, "rgba(199,154,69,.18)"); glow.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = glow; x.fillRect(0, 0, CERT_W, CERT_H);
    const G = gold(0, 0, CERT_W, CERT_H);
    x.strokeStyle = G; x.lineWidth = 4; x.strokeRect(46, 46, CERT_W - 92, CERT_H - 92); x.lineWidth = 1.5; x.strokeRect(64, 64, CERT_W - 128, CERT_H - 128);
    logo(110, 150, 46, "#d9b765");
    text("HALL OF FAME", CERT_W - 110, 146, F(400, 22, "CMono"), "#e6cf8e", "right", 8);
    text("Certificate of Verified Payouts", 800, 250, F(400, 62, "CSerif"), "#f3e6c4", "center");
    text("This certifies that", 800, 320, F(500, 26), "rgba(243,230,196,.6)", "center");
    text(d.name, 800, 410, F(900, fit(d.name, 1100, 900, 84)), "#fff", "center", -1);
    text("has been paid a verified total of", 800, 470, F(500, 26), "rgba(243,230,196,.6)", "center");
    const s = fit(d.total, 1000, 900, 140); text(d.total, 800, 620, F(900, s), gold(500, 500, 1100, 640), "center", -2);
    text(`by ${firms.length} prop firm${firms.length === 1 ? "" : "s"} across ${d.count} payout${d.count === 1 ? "" : "s"}, ${d.since} – ${d.until}`, 800, 675, F(500, 26), "rgba(243,230,196,.7)", "center");
    const rows = top.concat(more ? [{ name: `+${more} more`, amount: firms.slice(4).reduce((a, f) => a + f.amount, 0) }] : []);
    const W = 1100, X0 = 800 - W / 2, cw = W / rows.length;
    x.fillStyle = "rgba(230,207,142,.25)"; x.fillRect(X0, 720, W, 1.5);
    rows.forEach((f, i) => { const X = X0 + cw * i + cw / 2; text(f.name.toUpperCase(), X, 765, F(400, 16, "CMono"), "rgba(243,230,196,.55)", "center", 2); text(usd(f.amount), X, 800, F(800, fit(usd(f.amount), cw - 24, 800, 28)), "#f3e6c4", "center"); });
    x.fillStyle = "rgba(230,207,142,.25)"; x.fillRect(X0, 828, W, 1.5);
    seal(205, 852, 66, "#3d2a00", gold(139, 786, 271, 918));
    text("Anurag Jat", CERT_W - 230, 872, F(400, 50, "CSerif"), "#f3e6c4", "center");
    x.fillStyle = "rgba(230,207,142,.5)"; x.fillRect(CERT_W - 360, 886, 260, 1.5);
    text("FOUNDER, AJFX", CERT_W - 230, 912, F(400, 14, "CMono"), "rgba(243,230,196,.55)", "center", 3);
    text(d.link, 800, 885, F(400, 19, "CMono"), "rgba(243,230,196,.55)", "center", 1);
    text(d.no, 800, 914, F(400, 14, "CMono"), "rgba(243,230,196,.35)", "center", 3);
  }

  else if (style === "stats") { // C: violet stat sheet with a bar per firm
    x.fillStyle = "#07060c"; x.fillRect(0, 0, CERT_W, CERT_H);
    [[220, 160, 640, "rgba(124,77,255,.40)"], [1420, 880, 720, "rgba(183,156,255,.20)"]].forEach(([X, Y, R, col]) => { const g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, CERT_W, CERT_H); });
    rr(60, 60, CERT_W - 120, CERT_H - 120, 40); x.fillStyle = "rgba(255,255,255,.045)"; x.fill(); x.strokeStyle = "rgba(255,255,255,.16)"; x.lineWidth = 2; x.stroke();
    logo(130, 165, 52);
    rr(CERT_W - 520, 118, 390, 58, 29); x.fillStyle = "rgba(74,222,128,.12)"; x.fill(); x.strokeStyle = "rgba(74,222,128,.5)"; x.stroke();
    text("✓  VERIFIED PAYOUTS", CERT_W - 325, 156, F(700, 20, "CMono"), "#86efac", "center", 3);
    text("ALL-TIME TOTAL", 130, 290, F(400, 20, "CMono"), "rgba(255,255,255,.5)", "left", 4);
    const s = fit(d.total, 720, 900, 150); const tg = x.createLinearGradient(130, 0, 850, 0); tg.addColorStop(0, "#ffffff"); tg.addColorStop(1, "#b79cff");
    text(d.total, 130, 430, F(900, s), tg, "left", -3);
    text(d.name, 130, 510, F(800, fit(d.name, 680, 800, 52)), "#fff");
    text(`${d.count} payouts · ${firms.length} prop firm${firms.length === 1 ? "" : "s"} · ${d.since} – ${d.until}`, 130, 560, F(500, 26), "rgba(255,255,255,.6)");
    const max = Math.max(...firms.map(f => f.amount), 1), BX = 900, BW = 560;
    text("BY PROP FIRM", BX, 290, F(400, 20, "CMono"), "rgba(255,255,255,.5)", "left", 4);
    const rows = top.concat(more ? [{ name: `+${more} more`, amount: firms.slice(4).reduce((a, f) => a + f.amount, 0) }] : []);
    rows.forEach((f, i) => { const Y = 340 + i * 58; text(f.name, BX, Y, F(700, 22), "#fff"); text(usd(f.amount), BX + BW, Y, F(800, 22), "#d9ccff", "right");
      rr(BX, Y + 12, BW, 10, 5); x.fillStyle = "rgba(255,255,255,.08)"; x.fill(); rr(BX, Y + 12, Math.max(12, BW * f.amount / max), 10, 5); const bg2 = x.createLinearGradient(BX, 0, BX + BW, 0); bg2.addColorStop(0, "#7c4dff"); bg2.addColorStop(1, "#b79cff"); x.fillStyle = bg2; x.fill(); });
    x.fillStyle = "rgba(255,255,255,.12)"; x.fillRect(130, 680, CERT_W - 260, 2);
    [["CERTIFICATE NO.", d.no, 130], ["VERIFY AT", d.link, 520]].forEach(([k, v, X]) => { text(k, X, 740, F(400, 17, "CMono"), "rgba(255,255,255,.45)", "left", 2); text(v, X, 782, F(700, fit(v, 620, 700, 26)), "#fff"); });
    text("Anurag Jat", CERT_W - 130, 770, F(400, 58, "CSerif"), "#fff", "right");
    text("Every payout above was checked by hand by AJFX.", 800, 880, F(500, 22), "rgba(255,255,255,.45)", "center");
  }
}
async function drawAllTime(c, style, d) { await certFonts(); allTimeDraw(c, style, d); return c; }

/* The all-time certificate design (change after the owner picks one). */
const ALLTIME_STYLE = "metal"; // chosen: full-frame black metal card
const verifiedLink = uid => location.origin.replace(/^https?:\/\//, "") + "/verified.html?u=" + uid;
function allTimeFor(name, uid, list) {
  // one entry per firm, even when members typed its name differently ("QT FUNDED" / "Qt funded")
  const by = {}; list.forEach(p => {
    const lf = typeof firmOfPayout === "function" ? firmOfPayout(p) : null, key = lf ? "id:" + lf.id : String(p.firmName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const nm = lf ? (lf.short || lf.name) : (typeof FIRM_LOGOS === "object" && FIRM_LOGOS[key] && FIRM_LOGOS[key].name) || String(p.firmName || "").trim();
    (by[key] ||= { name: nm, amount: 0 }).amount += +p.amount || 0; });
  const days = list.map(p => p.paidOn).filter(Boolean).sort();
  const mon = s => new Date(s + "T12:00:00").toLocaleString("en-US", { month: "short", year: "numeric" });
  const total = list.reduce((a, p) => a + (+p.amount || 0), 0);
  return { name: String(name || "AJFX member").trim(), total: "$" + Math.round(total).toLocaleString("en-US"), count: list.length,
    firms: Object.values(by), since: days.length ? mon(days[0]) : "", until: days.length ? mon(days[days.length - 1]) : "",
    no: "AJFX-ALL-" + String(uid).slice(0, 6).toUpperCase(), link: verifiedLink(uid) };
}
async function allTimeImage(d, q = 0.92) { const c = document.createElement("canvas"); await drawAllTime(c, ALLTIME_STYLE, d); return c.toDataURL("image/jpeg", q); }
async function downloadAllTime(d) { const a = document.createElement("a"); a.href = await allTimeImage(d, 0.95); a.download = d.no + "-all-time-payouts.jpg"; document.body.appendChild(a); a.click(); a.remove(); }
