/* The prize wheel on spin.html: drawing and movement only. Prizes are drawn on the server, never here. */
const AJWheel = (() => {
  const SEGS = [
    { k: "acct100k", top: "FREE", big: "$100K", sub: "ACCOUNT" }, { k: "pts50", big: "+50", sub: "POINTS" }, { k: "offer", big: "DEAL", sub: "EXCLUSIVE" },
    { k: "acct5k", top: "FREE", big: "$5K", sub: "ACCOUNT" }, { k: "pts100", big: "+100", sub: "POINTS" }, { k: "boost", top: "DEAL +", big: "1–100%", sub: "EXTRA POINTS" },
    { k: "acct50k", top: "FREE", big: "$50K", sub: "ACCOUNT" }, { k: "pts50", big: "+50", sub: "POINTS" }, { k: "offer", big: "DEAL", sub: "EXCLUSIVE" },
    { k: "acct10k", top: "FREE", big: "$10K", sub: "ACCOUNT" }, { k: "pts100", big: "+100", sub: "POINTS" }, { k: "boost", top: "DEAL +", big: "1–100%", sub: "EXTRA POINTS" },
  ];
  const N = SEGS.length, A = 360 / N, C = 500, rad = d => (d - 90) * Math.PI / 180;
  const pt = (r, d) => [(C + r * Math.cos(rad(d))).toFixed(2), (C + r * Math.sin(rad(d))).toFixed(2)];
  const type = g => g.k.startsWith("acct") ? "acct" : g.k.startsWith("pts") ? "pts" : g.k;
  const sector = (r0, r1, a0, a1) => `M${pt(r1, a0)}A${r1} ${r1} 0 0 1 ${pt(r1, a1)}L${pt(r0, a1)}A${r0} ${r0} 0 0 0 ${pt(r0, a0)}Z`;
  const ring = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i * 360 / n)).join("");
  const svg = (cls, body) => `<svg class="${cls}" viewBox="0 0 1000 1000" aria-hidden="true">${body}</svg>`;
  const label = (g, i, r) => { const y = v => C - v, long = g.big.length > 5 ? " long" : g.big.length > 4 ? " mid" : "";
    return `<g class="wl ${type(g)}" transform="rotate(${i * A} 500 500)">${g.top ? `<text class="wt" x="500" y="${y(r.top)}">${g.top}</text>` : ""}<text class="wb${long}" x="500" y="${y(r.big)}">${g.big}</text><text class="ws${g.sub.length > 9 ? " long" : g.sub.length > 8 ? " mid" : ""}" x="500" y="${y(r.sub)}">${g.sub}</text></g>`; };

  const STYLES = {
    /* black watch dial, champagne metal, engraved centre */
    noir() {
      const rose = ring(36, (i, a) => `<ellipse cx="500" cy="${500 - 84}" rx="34" ry="84" transform="rotate(${a} 500 500)"/>`);
      return {
        back: `<div class="wh-metal"></div>` + svg("wh-fix", `<circle cx="500" cy="500" r="456" class="n-well"/>${ring(120, (i, a) => `<path class="n-tick${i % 10 ? i % 2 ? " s" : "" : " l"}" d="M${pt(452, a)}L${pt(i % 10 ? i % 2 ? 445 : 440 : 432, a)}"/>`)}`),
        dial: SEGS.map((g, i) => `<path class="n-seg ${type(g)}" d="${sector(178, 426, i * A - A / 2, i * A + A / 2)}"/>`).join("") + ring(N, (i, a) => `<path class="n-line" d="M${pt(178, a + A / 2)}L${pt(426, a + A / 2)}"/>`)
          + `<circle class="n-hair" cx="500" cy="500" r="426"/><circle class="n-core" cx="500" cy="500" r="178"/><g class="n-rose">${rose}</g><circle class="n-hair b" cx="500" cy="500" r="178"/>`
          + SEGS.map((g, i) => label(g, i, { top: 378, big: 302, sub: 262 })).join(""),
        pin: `<svg viewBox="0 0 60 90"><path d="M30 88 9 20a22 22 0 0 1 42 0Z" class="n-pin"/><path d="M30 88V6a22 22 0 0 1 21 14Z" class="n-pin d"/></svg>`,
      };
    },
  };

  let dial, pin, rot = 0;
  function mount(el) {
    const s = STYLES.noir();
    document.documentElement.dataset.wheel = "noir";
    el.querySelectorAll(".wh").forEach(x => x.remove());
    el.insertAdjacentHTML("afterbegin", `<div class="wh" role="img" aria-label="Prize wheel">${s.back}${svg("wh-dial", s.dial)}<div class="wh-pin">${s.pin}</div></div>`);
    dial = el.querySelector(".wh-dial"); pin = el.querySelector(".wh-pin"); set(rot);
  }
  const set = d => { rot = d; dial.style.transform = `rotate(${d}deg)`; };
  const pick = kind => { const idx = SEGS.map((g, i) => g.k === kind ? i : -1).filter(i => i >= 0); return idx[Math.floor(Math.random() * idx.length)] || 0; };
  const rest = kind => set(-pick(kind) * A);
  /* turns to the prize; the pointer is knocked by every slice edge that passes it */
  function spin(kind) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, ms = calm ? 700 : 6200, from = ((rot % 360) + 360) % 360;
    const to = 360 * (calm ? 1 : 8) - pick(kind) * A + (Math.random() - .5) * A * .62, t0 = performance.now();
    const ease = t => 1 - Math.pow(1 - t, 3.6);
    return new Promise(done => {
      let over = false, last = from, kick = 0;
      const end = () => { if (over) return; over = true; set(to); pin.style.transform = ""; done(); };
      const step = now => {
        if (over) return; const t = Math.min(1, (now - t0) / ms), d = from + (to - from) * ease(t);
        if (Math.floor((d + A / 2) / A) !== Math.floor((last + A / 2) / A)) kick = Math.min(26, 9 + (d - last) * 2);
        kick *= .84; last = d; set(d); pin.style.transform = `rotate(${-kick}deg)`;
        t < 1 ? requestAnimationFrame(step) : setTimeout(end, 350);
      };
      requestAnimationFrame(step); setTimeout(end, ms + 900); // also ends when the tab is in the background
    });
  }
  return { mount, spin, rest };
})();
