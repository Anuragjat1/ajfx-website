/* Bio stats tab (admin page): turns the anonymous events from bio.anuragjat.com
   into visits, story views and clicks per link. Events: {e, k, s, v, m, at}
   e = view | story | slide | click, k = link or slide, s = where (chat/story/bar, top/tip),
   v = anonymous visitor id, m = phone?, at = time (ms). */
const BIO_LINKS = {
  NLF: "Next Level Funded", FTM: "Funded Trader Markets", BG: "Blue Guardian", FP: "Funding Pips", FN: "Funded Next", E2T: "Earn2Trade",
  YouTube: "YouTube", Instagram: "Instagram", Discord: "Discord", Telegram: "Telegram", X: "X (Twitter)",
};
const BIO_MEMES = ["Aaj tera bhi loss hua na saale?", "Aaj toh profit banaya hi hoga...", "Funded account blow nahi kiya na?", "Stop loss lagaya tha?", "Gold ne aaj phir dhoka diya kya?", "Mummy: beta kya karta hai?", "Revenge trade mat lena..."];
const bioDay = ms => new Date(ms + 5.5 * 3600e3).toISOString().slice(0, 10); // India date

function bioStatsHtml(ev, days) {
  // events come from anyone who opens the bio page: ignore any that aren't in the exact shape the page sends
  ev = ev.filter(x => /^[A-Za-z0-9 ._-]{0,24}$/.test(x.k) && ["", "chat", "story", "bar", "tip", "top"].includes(x.s));
  const E = (e, f = () => true) => ev.filter(x => x.e === e && f(x));
  const uniq = a => new Set(a.map(x => x.v)).size;
  const n = v => Number(v).toLocaleString("en-IN");
  const pct = (a, b) => b ? Math.round(a / b * 100) + "%" : "—";
  const views = E("view"), stories = E("story"), clicks = E("click");
  const vu = uniq(views), cu = uniq(clicks);
  if (!ev.length) return `<div class="empty"><b>No bio data yet</b><span>As soon as someone opens bio.anuragjat.com, their visit, story views and link clicks show up here.</span></div>`;

  // clicks per link, split by where on the page
  const per = Object.create(null);
  clicks.forEach(c => { const p = per[c.k] || (per[c.k] = { t: 0, chat: 0, story: 0, bar: 0, v: new Set() }); p.t++; p[c.s] = (p[c.s] || 0) + 1; p.v.add(c.v); });
  const rows = Object.entries(per).sort((a, b) => b[1].t - a[1].t), top = rows.length ? rows[0][1].t : 1;
  const firmKeys = ["NLF", "FTM", "BG", "FP", "FN", "E2T"];
  const firmClicks = clicks.filter(c => firmKeys.includes(c.k)).length;

  // story funnel
  const sl = k => uniq(E("slide", x => x.k === k)), memeViews = E("slide", x => /^meme/.test(x.k));
  const storyBtn = clicks.filter(c => c.s === "story").length;

  // per day (India time)
  const dayKeys = []; for (let i = days - 1; i >= 0; i--) dayKeys.push(bioDay(Date.now() - i * 864e5));
  const byDay = Object.fromEntries(dayKeys.map(d => [d, { v: new Set(), c: 0 }]));
  views.forEach(x => { const d = byDay[bioDay(x.at)]; if (d) d.v.add(x.v); });
  clicks.forEach(x => { const d = byDay[bioDay(x.at)]; if (d) d.c++; });
  const maxD = Math.max(1, ...dayKeys.map(d => Math.max(byDay[d].v.size, byDay[d].c)));
  const phone = uniq(views.filter(x => x.m));

  const what = x => x.e === "view" ? "Opened the page" : x.e === "story" ? `Watched your story <small>(tapped ${x.s === "tip" ? "“Watch my story”" : "your photo"})</small>`
    : x.e === "slide" ? (/^meme/.test(x.k) ? `Saw meme #${esc(x.k.slice(4))}` : `Saw story slide ${esc(x.k)}`)
    : `Clicked <b>${esc(BIO_LINKS[x.k] || x.k)}</b> <small>(${x.s === "story" ? "from the story" : x.s === "bar" ? "bottom bar" : "chat card"})</small>`;
  const recent = [...ev].sort((a, b) => b.at - a.at).slice(0, 40);
  const tm = ms => new Date(ms).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  return `
  <div class="bio-cards">
    <div class="stat-card"><span class="lbl">Page visits</span><strong>${n(views.length)}</strong><span class="worth">${n(vu)} different people</span></div>
    <div class="stat-card"><span class="lbl">Story views</span><strong>${n(stories.length)}</strong><span class="worth">${n(uniq(stories))} people · ${pct(uniq(stories), vu)} of visitors</span></div>
    <div class="stat-card"><span class="lbl">Link clicks</span><strong>${n(clicks.length)}</strong><span class="worth">${n(cu)} people · ${pct(cu, vu)} of visitors</span></div>
    <div class="stat-card"><span class="lbl">Prop firm clicks</span><strong>${n(firmClicks)}</strong><span class="worth">${n(clicks.length - firmClicks)} social clicks</span></div>
  </div>

  <div class="bio-grid">
    <div class="bio-box">
      <h4>Clicks per link</h4>
      ${rows.length ? `<div class="bio-links">${rows.map(([k, p]) => `
        <div class="bl"><div class="bl-top"><b>${esc(BIO_LINKS[k] || k)}</b><span><b>${n(p.t)}</b> clicks · ${n(p.v.size)} people</span></div>
        <div class="bl-bar"><i style="width:${Math.max(3, p.t / top * 100)}%"></i></div>
        <small>${[["chat", "chat card"], ["story", "story"], ["bar", "bottom bar"]].filter(([s]) => p[s]).map(([s, l]) => `${n(p[s])} from ${l}`).join(" · ")}</small></div>`).join("")}</div>` : `<p class="fine">No clicks yet.</p>`}
    </div>
    <div class="bio-box">
      <h4>Story</h4>
      <div class="bio-funnel">
        <div><span>Opened the story</span><b>${n(uniq(stories))}</b></div>
        <div><span>Slide 1 · $9 offer</span><b>${n(sl("1"))}</b></div>
        <div><span>Slide 2 · NLF website</span><b>${n(sl("2"))}</b></div>
        <div><span>Slide 3 · meme</span><b>${n(uniq(memeViews))}</b></div>
        <div class="hl"><span>Tapped “Get it for $9”</span><b>${n(storyBtn)}</b></div>
      </div>
      <h4 class="bio-h2">Meme views</h4>
      <div class="bio-memes">${BIO_MEMES.map((t, i) => `<div><span>#${i + 1} ${esc(t)}</span><b>${n(memeViews.filter(x => x.k === "meme" + (i + 1)).length)}</b></div>`).join("")}</div>
      <p class="fine">${n(phone)} of ${n(vu)} visitors were on a phone.</p>
    </div>
  </div>

  <div class="bio-box">
    <h4>Per day <small>· people who visited · link clicks</small></h4>
    <div class="bio-days" style="--n:${dayKeys.length}">${dayKeys.map(d => `<div class="bd" title="${d}: ${byDay[d].v.size} visitors, ${byDay[d].c} clicks">
      <div class="bd-bars"><i class="v" style="height:${byDay[d].v.size / maxD * 100}%"></i><i class="c" style="height:${byDay[d].c / maxD * 100}%"></i></div>
      ${days <= 31 ? `<small>${+d.slice(8)}</small>` : ""}</div>`).join("")}</div>
    <div class="bio-legend"><span><i class="v"></i>Visitors</span><span><i class="c"></i>Clicks</span></div>
  </div>

  <div class="bio-box">
    <h4>Latest activity</h4>
    <div class="bio-feed">${recent.map(x => `<div><span>${tm(x.at)}</span><span>${what(x)}</span><span class="who">${x.m ? "📱" : "💻"} visitor ${esc(String(x.v).slice(-4))}</span></div>`).join("")}</div>
  </div>`;
}
