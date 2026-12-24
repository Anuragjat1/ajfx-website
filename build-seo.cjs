/* Writes everything search engines need. Run after changing firms.js, firm.html or a page title:   node build-seo.cjs
   - one page per firm (blue-guardian-code.html ...) made from firm.html: edit firm.html, never those files
   - title, description, share picture and page data inside <!-- seo --> ... <!-- /seo --> of every page
   - text for search engines in the lists that scripts fill in, plus sitemap.xml and robots.txt */
const fs = require("fs"), vm = require("vm"), SITE = "https://ajfx.anuragjat.com/", TODAY = new Date().toISOString().slice(0, 10);
process.chdir(__dirname);
const ctx = { document: { addEventListener() {}, documentElement: { dataset: {} }, querySelector: () => null, getElementById: () => null }, window: {}, location: { search: "", pathname: "/", hostname: "" }, localStorage: { getItem: () => null, setItem() {} }, navigator: {}, matchMedia: () => ({ matches: true }), addEventListener() {}, setTimeout() {}, setInterval() {}, URLSearchParams, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("firms.js", "utf8") + ";globalThis.X={FIRMS,CODE,GENERAL_FAQ,SOCIALS,DISCORD,firmUrl,firmInfoHtml,maxOff,sameOff}", ctx);
const { FIRMS, CODE, GENERAL_FAQ, SOCIALS, DISCORD, firmUrl, firmInfoHtml, maxOff, sameOff } = ctx.X;
const read = p => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n"), att = s => String(s).replace(/&(?!\w+;)/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const NAMES = FIRMS.map(f => f.name), url = p => SITE + (p === "index.html" ? "" : p);

function head(html, p, title, desc, { index = true, data } = {}) {
  const b = ["<!-- seo -->", `<title>${att(title)}</title>`, `<meta name="description" content="${att(desc)}">`,
    ...(index ? [`<link rel="canonical" href="${url(p)}">`] : ['<meta name="robots" content="noindex">']),
    '<link rel="icon" href="/favicon.ico" sizes="48x48">', '<link rel="icon" type="image/png" sizes="192x192" href="/images/logo/icon-192.png">', '<link rel="apple-touch-icon" href="/images/logo/apple-180.png">', '<link rel="manifest" href="/site.webmanifest">',
    '<meta property="og:type" content="website">', '<meta property="og:site_name" content="AJFX">', `<meta property="og:title" content="${att(title)}">`, `<meta property="og:description" content="${att(desc)}">`,
    ...(index ? [`<meta property="og:url" content="${url(p)}">`] : []), `<meta property="og:image" content="${SITE}images/share.jpg">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta name="twitter:card" content="summary_large_image">',
    ...(data ? [`<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": data }).replace(/</g, "\\u003c")}</script>`] : []), "<!-- /seo -->"].join("\n");
  if (html.includes("<!-- seo -->")) return html.replace(/<!-- seo -->[\s\S]*?<!-- \/seo -->/, () => b);
  return html.replace(/<meta name="description"[^>]*>\n/, "").replace(/<meta name="robots"[^>]*>\n/, "").replace(/<title>[^<]*<\/title>/, () => b);
}
// text inside an element that a script fills in later (the script replaces it)
function fill(html, id, inner) {
  const re = new RegExp(`(<(\\w+)[^>]* id="${id}"[^>]*>)(?:<!-- pre -->[\\s\\S]*?<!-- /pre -->)?(</\\2>)`);
  if (!re.test(html)) throw new Error("no empty #" + id); return html.replace(re, (_, a, t, z) => a + "<!-- pre -->" + inner + "<!-- /pre -->" + z);
}
const crumbs = (name, p) => ({ "@type": "BreadcrumbList", itemListElement: [["AJFX", "index.html"], [name, p]].map(([n, u], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: url(u) })) });
const faqHtml = l => l.map(([q, a]) => `<details class="faq glass"><summary>${q}</summary><p>${a}</p></details>`).join("");

const PAGES = {
  "index.html": ["AJFX Prop Firm Discount Code: Up to 75% Off + Rewards", `Use code AJFX for up to 75% off prop firm challenges at ${NAMES.length} firms, including Blue Guardian, Funding Pips and Next Level Funded. Earn reward points on every purchase.`],
  "compare.html": ["Compare Prop Firms Side by Side: Prices, Rules, Payouts | AJFX", "Compare prop firm plans side by side: price with code AJFX, profit target, daily loss, max loss, consistency rule, profit split and payouts."],
  "tools.html": ["Free Prop Firm Calculators: Lot Size, Drawdown, Payout | AJFX", "Free prop firm calculators: lot size, futures contracts, consistency rule, drawdown, profit target, risk/reward, pass chance and payout."],
  "rewards.html": ["Prop Firm Cashback: Earn Points on Every Challenge | AJFX", "Buy a prop firm challenge with code AJFX, send your receipt and earn reward points. Cash out by UPI, bank transfer or USDT."],
  "faq.html": ["Prop Firm Rules and Code AJFX: Questions Answered", "Simple answers about code AJFX and the main rules of every prop firm: news trading, weekend holding, drawdown, consistency and payouts."],
  "guides.html": ["Free Prop Firm Payout Guides (PDF) | AJFX", "Free PDF guides on passing and getting paid at Funded Next, Funding Pips, Funded Trader Markets, Blue Guardian, Next Level Funded and Earn2Trade."],
  "spin.html": ["Spin & Win a Free Funded Account | AJFX", "Get a free spin on the AJFX wheel for every prop firm account you buy with code AJFX. Win a free account up to $100K, bonus points or deals."],
};
const PRIVATE = { "login.html": ["Log in | AJFX", "Log in to your AJFX account to see and redeem your reward points."], "dashboard.html": ["AJFX — My Dashboard", "Your AJFX reward points, receipts and payouts."], "verified.html": ["Verified Prop Firm Payouts · AJFX", "Prop firm payouts checked and verified by AJFX."] };
const home = [{ "@type": "WebSite", "@id": SITE + "#site", name: "AJFX", alternateName: ["AJFX Rewards", "ajfx.anuragjat.com"], url: SITE, publisher: { "@id": SITE + "#anurag" } },
  { "@type": "Person", "@id": SITE + "#anurag", name: "Anurag Jat", url: SITE, image: SITE + "images/profile.jpg", sameAs: SOCIALS.map(s => s.url) }];

for (const [p, [t, d]] of Object.entries(PAGES)) {
  let h = head(read(p), p, t, d, { data: p === "index.html" ? home : [crumbs(t.split(/[:|]/)[0].trim(), p)] });
  if (p === "index.html") h = fill(fill(h, "firmGrid", FIRMS.map(f => `<article class="firm"><h3><a href="${firmUrl(f)}">${f.name} code ${CODE}</a></h3><p>${f.blurb}</p></article>`).join("")), "homeFaq", faqHtml(GENERAL_FAQ));
  if (p === "faq.html") h = fill(h, "faqBody", `<h2>${CODE} code &amp; rewards</h2>${faqHtml(GENERAL_FAQ)}` + FIRMS.map(f => `<h2><a href="${firmUrl(f)}">${f.name}</a></h2>${faqHtml(f.faq)}`).join(""));
  fs.writeFileSync(p, h);
}
for (const [p, [t, d]] of Object.entries(PRIVATE)) fs.writeFileSync(p, head(read(p), p, t, d, { index: false }));
const tpl = head(read("firm.html"), "firm.html", "Prop Firm Challenges | AJFX", "Prop firm plans, prices and rules with code AJFX.", { index: false });
fs.writeFileSync("firm.html", tpl);
for (const f of FIRMS) {
  const p = firmUrl(f), o = maxOff(f), off = `${sameOff(f) ? "" : "Up to "}${o}% Off`;
  const title = o ? `${f.name} Discount Code AJFX: ${off}` : `${f.name} Code AJFX: Prices, Rules & Rewards`;
  const desc = (o ? `Use ${f.name} discount code AJFX for ${off.toLowerCase()}. ` : `Use code AJFX at ${f.name} and earn reward points. `) + `See prices for all ${f.challenges.length} account types, rules, profit split and payout answers.`;
  let h = head(tpl, p, title, desc, { data: [crumbs(f.name, p)] }).replace('window.FIRM_ID = ""', `window.FIRM_ID = "${f.id}"`);
  h = h.replace("<!DOCTYPE html>", "<!DOCTYPE html>\n<!-- Made by build-seo.cjs from firm.html. Don't edit this file. -->");
  fs.writeFileSync(p, fill(fill(h, "fhead", `<div><h1>${f.name}</h1><p>${f.blurb}</p></div>`), "firmInfo", firmInfoHtml(f)));
}
const list = [...Object.keys(PAGES).slice(0, 1), ...FIRMS.map(firmUrl), ...Object.keys(PAGES).slice(1), ...FIRMS.map(f => `guides/${f.id}-payout-guide.pdf`).filter(p => fs.existsSync(p))];
fs.writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list.map(p => `  <url><loc>${url(p)}</loc><lastmod>${TODAY}</lastmod></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log(`${FIRMS.length} firm pages, ${list.length} addresses in the sitemap`);
