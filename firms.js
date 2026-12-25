/* ==================================================================
   AJFX — ALL PROP FIRM DATA LIVES HERE
   ------------------------------------------------------------------
   To change anything on the site, edit this file only.
   - link:    your affiliate link for that firm ("#" = not added yet → Buy opens the firm's official site)
   - home:    the firm's official website (fallback for Buy buttons)
   - sizes:   [accountSizeInK, listPriceUSD]   (null = "Price on site")
   - codeOff: % off with code AJFX for that firm. A challenge can
              override it with its own codeOff (e.g. FTM Instant = 50).
   - deal:    extra offer text shown as a badge (e.g. Buy 1 Get 1 Free)
   - perPoint: dollars needed for 100 reward points at that firm
              (default DOLLARS_PER_POINT = 15; Funding Pips and Earn2Trade = 30)
   - rules:   shown on the firm's challenge page
   - faq:     shown on the FAQ page under that firm
   - shown price = list price minus the AJFX discount

   Plans, prices and rules were read from each firm's official
   website on 17 Dec 2026. Firms change these often — re-check
   before big promos. Prices are list prices before code AJFX.
   ================================================================== */

const CODE = "AJFX";
const CHECKED = "17 Dec 2026";

// Reward rule: 100 points for every $15 paid (1 point = ₹1).
const DOLLARS_PER_POINT = 15;
const POINTS_PER_STEP = 100;
const perPoint = (f) => (f && f.perPoint) || DOLLARS_PER_POINT;
const pts = (usd, f) => Math.floor(usd / perPoint(f)) * POINTS_PER_STEP;

const FIRMS = [
  /* ============================ FUNDED NEXT ============================ */
  {
    id: "fundednext",
    name: "Funded Next",
    codeOff: 0,
    deal: "2nd account 10% off · 3rd account 15% off",
    // time-limited offer: shown instead of `deal` until `until`, then the site falls back to `deal` automatically
    promo: { text: "🎄 Today only: Buy 1 Get 1 Free with code AJFX", until: "2026-12-22T08:45:00Z" },
    short: "FundedNext",
    logo: "images/fundednext.png",
    icon: "images/fundednext_icon.png",
    link: "https://fundednext.com/?fpr=AJFX", // your affiliate link
    home: "https://fundednext.com",
    site: "https://help.fundednext.com",
    blurb: "One of the biggest prop firms. Stellar 1-Step, 2-Step, Lite and Instant accounts from $2K to $200K.",
    challenges: [
      { type: "Stellar 1-Step", note: "One phase",
        rules: [["Profit target","10%"],["Daily loss","3%"],["Max loss","6% static"],["Min days","2"],["Time limit","None"],["Profit split","80% (up to 95% with add-on)"],["Payouts","Every 5 business days"],["Fee refund","With 3rd reward"]],
        sizes: [[6,65.99],[15,129.99],[25,219.99],[50,329.99],[100,569.99],[200,1099.99]] },
      { type: "Stellar 2-Step", note: "Two phases",
        rules: [["Profit target","8% → 5%"],["Daily loss","5%"],["Max loss","10% static"],["Min days","5 per phase"],["Time limit","None"],["Profit split","80% (60–95% by cycle)"],["Payouts","21-day first cycle, then 14 days"],["Fee refund","With 1st reward"]],
        sizes: [[6,59.99],[15,119.99],[25,199.99],[50,299.99],[100,549.99],[200,999.99]] },
      { type: "Stellar Lite", note: "Two phases, lower cost",
        rules: [["Profit target","8% → 4%"],["Daily loss","4%"],["Max loss","8% static"],["Min days","2 per phase"],["Time limit","None"],["Profit split","80% (60–95% by cycle)"],["Payouts","Every 10 business days"],["Fee refund","With 3rd reward"]],
        sizes: [[5,32.99],[10,59.99],[25,139.99],[50,229.99],[100,399.99],[200,798.99]] },
      { type: "Stellar Instant", note: "No evaluation",
        rules: [["Profit target","None"],["Daily loss","None"],["Max loss","6% trailing"],["Min days","None"],["Profit split","70% → 80% (tier 3+)"],["Payouts","On-demand at 5% or every 14 days"],["Fee refund","Not refundable"],["Max allocation","$20K"]],
        sizes: [[2,59.99],[5,149.99],[10,299.99],[20,599.99]] },
    ],
    faq: [
      ["Can I trade the news?", "Yes, but trades opened or closed within 5 minutes of high-impact news on that pair only count 40% of their profit. Losses count in full."],
      ["Can I hold trades overnight or on weekends?", "Yes on Instant accounts (swap charges apply). A swap-free add-on is available on every plan."],
      ["Are EAs and copy trading allowed?", "EAs are allowed on accounts under $50K only. Copy trading is only allowed between your own challenge accounts, never with other people or on funded accounts."],
      ["What strategies are banned?", "Gambling-style trading, trades closed under 30 seconds (Quick Strike), HFT, grid, tick scalping, arbitrage, latency trading, hedging across accounts, account rolling and account sharing."],
      ["Is there a consistency rule?", "Instant has none. On-demand payouts on 2-Step and Lite need your best day to be under 40% of total profit."],
      ["How does KYC work?", "One KYC for all accounts: photo ID plus a liveness check, sometimes proof of address. Review takes about 48 hours. Finish it within 30 days of passing."],
      ["How do I get paid?", "USDT, USDC, Rise, bank transfer, card and more. Settled within 24 hours of approval."],
    ],
  },

  /* ============================ FUNDING PIPS ============================ */
  {
    id: "fundingpips",
    name: "Funding Pips",
    perPoint: 30, // 100 points for every $30
    codeOff: 23,
    short: "FundingPips",
    logo: "https://www.google.com/s2/favicons?domain=fundingpips.com&sz=128",
    logoFallback: "images/fundingpips.png",
    link: "https://fundingpips.com/?referral_code=AJFX", // your affiliate link (homepage; sign-up version: https://app.fundingpips.com/register?referral_code=AJFX)
    home: "https://fundingpips.com",
    site: "https://fundingpips.com/trading-objectives",
    blurb: "3M+ traders. Instant Zero, 1-Step and 2-Step challenges from $5K with up to 100% profit split.",
    challenges: [
      { type: "Zero (Instant)", note: "No evaluation",
        rules: [["Profit target","None"],["Daily loss","3%"],["Max loss","5% trailing (equity)"],["Max open risk","1% floating loss"],["Profitable days","7 per 30 days"],["Profit split","95%"],["Payouts","Every 14 days"],["Consistency","15%"]],
        sizes: [[5,60],[10,88],[25,188],[50,244],[100,444],[200,888]] },
      { type: "1-Step Flex", note: "One phase",
        rules: [["Profit target","12%"],["Daily loss","2% or 3%"],["Max loss","12% static"],["Min days","None"],["Time limit","None"],["Profit split","80% bi-weekly, 100% on-demand"],["Leverage","Up to 1:100 FX"],["Inactivity","1 trade every 30 days"]],
        sizes: [[5,74],[10,111],[25,255],[50,353],[100,666]] },
      { type: "1-Step Labs001", note: "Daily payouts",
        rules: [["Profit target","5%"],["Daily loss","1%"],["Max loss","3% trailing"],["Min days","None"],["Profit split","85%"],["Payouts","Daily once 3% up, max $1,000"],["Weekend holding","Not allowed when funded"],["Consistency","None"]],
        sizes: [[100,99]] },
      { type: "2-Step Standard", note: "Two phases",
        rules: [["Profit target","8% → 5%"],["Daily loss","3% or 5%"],["Max loss","10% static"],["Min days","From 0"],["Time limit","None"],["Profit split","80% bi-weekly, 100% on-demand"],["Leverage","Up to 1:100 FX"],["Inactivity","1 trade every 30 days"]],
        sizes: [[5,39],[10,72],[25,195],[50,349],[100,652]] },
      { type: "2-Step Flex", note: "Two phases, biggest max loss",
        rules: [["Profit target","10% → 8%"],["Daily loss","4%"],["Max loss","12% static"],["Min days","1"],["Time limit","None"],["Profit split","80–100% by cycle"],["Leverage","Up to 1:100 FX"],["Inactivity","1 trade every 30 days"]],
        sizes: [[5,35],[10,64],[25,175],[50,299],[100,555]] },
      { type: "2-Step Pro", note: "Two phases, lowest target",
        rules: [["Profit target","6% → 6%"],["Daily loss","3%"],["Max loss","6% static"],["Min days","0"],["Time limit","None"],["Profit split","80% weekly, 100% on-demand"],["Leverage","Up to 1:100 FX"],["Inactivity","1 trade every 30 days"]],
        sizes: [[5,29],[10,55],[25,145],[50,249],[100,466]] },
    ],
    faq: [
      ["Can I trade the news?", "Yes during the evaluation. On funded (Master) accounts you can't open or close trades 5 minutes before or after red-folder news; those profits are removed. On Zero it's 10 minutes and breaks the account."],
      ["Can I hold trades overnight or on weekends?", "Yes during the evaluation. Funded accounts need the +10% Swing add-on. Labs001 funded accounts can't hold at all."],
      ["Is there a risk rule?", "Funding Pips asks you to keep risk around 1% per trade idea. It's a guideline, not an instant breach."],
      ["Is there a consistency rule?", "On-demand payouts need your best day under 35% of profit and 7 days with 0.5%+ profit. Zero has a 15% consistency score. Flex and Labs001 have none."],
      ["What about inactivity?", "Close at least 1 trade every 30 days or the account can be closed."],
      ["What leverage do I get?", "Standard accounts: FX 1:100, metals 1:30, indices 1:20, energies 1:10, crypto 1:2. Swing and swap-free accounts get less."],
    ],
  },

  /* ======================== FUNDED TRADER MARKETS ======================== */
  {
    id: "ftm",
    name: "Funded Trader Markets",
    codeOff: 75, // Instant plans override to 50 below
    short: "FTM",
    logo: "https://www.google.com/s2/favicons?domain=fundedtradermarkets.com&sz=128",
    link: "https://fundedtradermarkets.com/ref/anuragjat", // your affiliate link
    home: "https://fundedtradermarkets.com",
    site: "https://fundedtradermarkets.com/faq",
    blurb: "1-Step, 2-Step and Instant forex/CFD programs with no time limits, on-demand payouts and up to 90% profit split. The 24/7 perps program is listed separately as FTM Perps.",
    challenges: [
      { type: "1-Step Nitro", note: "One phase",
        rules: [["Profit target","10%"],["Daily drawdown","4% (3% on 300K)"],["Max drawdown","6% trailing, locks at start"],["Min days","None (5 when funded)"],["Time limit","None"],["Profit split","90% on first $10K, then 80%"],["Payouts","On-demand"],["Consistency","50% eval, 45% funded"]],
        sizes: [[5,80],[10,116],[25,236],[50,480],[100,622],[200,1096],[300,1622]] },
      { type: "2-Step Plus", note: "Two phases",
        rules: [["Profit target","8% → 5%"],["Daily drawdown","4%"],["Max drawdown","10% balance-based"],["Min days","3 per phase"],["Time limit","None"],["Profit split","Up to 90%"],["Payouts","On-demand"],["Consistency","None when funded"]],
        sizes: [[25,392],[100,998]] },
      { type: "Instant Standard", note: "No evaluation", codeOff: 50,
        rules: [["Profit target","None"],["Daily drawdown","3%"],["Max drawdown","5% trailing"],["Min days","5"],["Profit split","Up to 80%"],["Payouts","On-demand after 5 days"],["Consistency","15%"]],
        sizes: [[25,176],[100,723]] },
      { type: "Instant Pro", note: "No evaluation", codeOff: 50,
        rules: [["Profit target","None"],["Daily drawdown","3%"],["Max drawdown","3% trailing"],["Min days","5"],["Profit split","Up to 80%"],["Consistency","15%"]],
        sizes: [[100,600]] },
      { type: "Instant Plus", note: "No evaluation", codeOff: 50,
        rules: [["Profit target","None"],["Daily drawdown","3%"],["Max drawdown","6% trailing, locks at start"],["Min days","5"],["Profit split","80%"],["Consistency","15%"]],
        sizes: [[100,884]] },
    ],
    faq: [
      ["Can I trade the news?", "Yes on all programs. But opening and closing lots of trades within seconds around big releases (NFP, CPI, FOMC) counts as banned news scalping."],
      ["Can I hold trades overnight or on weekends?", "Yes on all programs. Crypto can be traded on weekends."],
      ["Are EAs and copy trading allowed?", "Bots are allowed, except HFT, news-scalping, arbitrage, tick-scalping and demo-exploit bots. Copying other people's trades or group trading is banned. FTM's own trade copier is fine for your own accounts."],
      ["What strategies are banned?", "Gap trading around rollover, hedging across accounts, HFT, tick scalping, arbitrage, account sharing and account managers. Profit from trades held under 1 minute doesn't count."],
      ["Do I need to KYC from my own country?", "Yes. KYC must match the country you bought from. VPNs and VPS are not allowed for buying, KYC or the dashboard."],
      ["Which countries are restricted?", "Cuba, Syria, Iran, Lebanon, Iraq, Yemen, North Korea, Russia and Cyprus. US residents can't use MT5 or cTrader."],
      ["What's the minimum payout?", "1% of the starting balance. Payouts are usually processed within 24 business hours."],
    ],
  },

  /* ============================ BLUE GUARDIAN ============================ */
  {
    id: "blueguardian",
    name: "Blue Guardian",
    codeOff: 40,
    short: "Blue Guardian",
    logo: "https://www.google.com/s2/favicons?domain=blueguardian.com&sz=128",
    link: "https://blueguardian.com/?afmc=ajfx", // your affiliate link
    home: "https://blueguardian.com",
    site: "https://blueguardian.com/faq",
    blurb: "CFD prop firm: Instant, 1-Step Standard, 1-Step Nano, 2-Step Standard and 2-Step Nano from $5K to $400K, up to 100% profit split. Futures plans are listed separately as Blue Guardian Futures.",
    challenges: [
      { type: "Instant", note: "No evaluation · most popular",
        rules: [["Profit target","None"],["Daily loss","3%"],["Max loss","6% trailing"],["Profit split","80% (90% with add-on)"],["Payouts","On-demand after 5 profitable days"],["Consistency","20% (15% on 300K+)"],["Leverage","1:30"],["News","Not allowed"],["Payout cap","First 2 payouts $10K on 200K+"]],
        sizes: [[5,84],[10,116.67],[25,242.67],[50,378],[100,726.83],[200,1213.33],[400,2566.67]] },
      { type: "1-Step Standard", note: "One phase · fastest path to funded",
        rules: [["Profit target","9%"],["Daily loss","4%"],["Max loss","6% trailing, locks at start"],["Min trading days","3 (0.5% each)"],["Time limit","None"],["Profit split","85% (90% with add-on)"],["Payouts","Every 14 days (7 with add-on)"],["Leverage","1:100 eval, 1:50 funded"],["News","Eval yes, funded no"],["Guardian Shield","Funded trades close at 2% floating loss"]],
        sizes: [[5,46.67],[10,77],[25,156.33],[50,233.33],[100,464.33],[200,858.67]] },
      { type: "1-Step Nano", note: "Cheapest one-phase model · up to 100% split",
        rules: [["Profit target","10%"],["Daily loss","4%"],["Max loss","6% trailing"],["Min trading days","None (5 when funded)"],["Time limit","None"],["Consistency","50%"],["Profit split","Up to 100%"],["Payouts","Up to weekly"],["Leverage","1:50"],["News","Eval yes, funded no"]],
        sizes: [[5,31.10],[10,45.10],[25,91.77],[50,186.67],[100,373.33],[200,682.50]] },
      { type: "2-Step Standard", note: "Two phases · room to prove your skills",
        rules: [["Profit target","8% → 4%"],["Daily loss","4%"],["Max loss","8% static"],["Time limit","None"],["Profit split","85% (90% with add-on)"],["Payouts","Every 14 days (7 with add-on)"],["Leverage","1:50"],["News","Eval yes, funded no"]],
        sizes: [[5,37.33],[10,87.50],[25,179.67],[50,270.67],[100,540.17],[200,1085]] },
      { type: "2-Step Nano", note: "Cheapest two-phase model · biggest max loss",
        rules: [["Profit target","8% → 5%"],["Daily loss","3%"],["Max loss","10% static"],["Time limit","None"],["Consistency","None in eval, 50% funded"],["Profit split","Up to 100%"],["Payouts","Bi-weekly"],["Payout cap",{25:"$500",50:"$1,000",100:"$2,000",200:"$4,000"}],["Leverage","1:50"],["News","Eval yes, funded no"]],
        sizes: [[25,77.77],[50,148.17],[100,278.83],[200,536.67]] },
    ],
    faq: [
      ["Can I trade the news?", "Yes during evaluations. On funded 1-Step accounts you can't open or close trades 5 minutes before or after high-impact news."],
      ["Can I hold trades overnight or on weekends?", "Yes on CFD accounts."],
      ["Are EAs and copy trading allowed?", "Your own EAs are fine; HFT and arbitrage bots are banned. Copy trading is only allowed between your own accounts."],
      ["What strategies are banned?", "Exploiting platform errors or demo conditions, hedging across accounts, coordinated trading, letting someone else trade, and CFD tick scalping (trades under 2 minutes; those profits are removed)."],
      ["What is Guardian Shield?", "On funded 1-Step accounts, all trades close if floating loss hits 2%. First time: profit split drops to 50%. Second time: the account is breached."],
      ["What about inactivity?", "Accounts are closed after 10 days with no trade."],
      ["How do payouts work?", "Crypto (max $1,000 per request) or Rise for bigger amounts. Minimum $100. A 3% processing fee applies. KYC is needed before your first payout."],
    ],
  },

  /* ========================= BLUE GUARDIAN FUTURES ========================= */
  {
    id: "blueguardianfutures",
    name: "Blue Guardian Futures",
    codeOff: 40,
    deal: "Buy 4, get your 5th account FREE",
    short: "BG Futures",
    logo: "https://www.google.com/s2/favicons?domain=blueguardian.com&sz=128",
    link: "https://blueguardian.com/?afmc=ajfx&market=futures#evaluation", // your affiliate link, opens on the futures plans
    home: "https://blueguardian.com/?market=futures",
    site: "https://blueguardian.com/faq?product=futures",
    blurb: "Futures prop firm on NinjaTrader/Tradovate: Elite, Reserve, Zero and instant Direct accounts from $25K to $150K, 90% profit split, one-time fee. On Reserve and Zero you pick your own rules (daily loss, consistency, drawdown) and the price changes.",
    challenges: [
      { type: "Elite", note: "One phase · payouts every 3 days",
        rules: [["Profit target",{25:"$1,500",50:"$3,000",100:"$6,000",150:"$9,000"}],["Daily loss",{25:"None",50:"$1,000 (soft breach)",100:"$2,000 (soft breach)",150:"$3,000 (soft breach)"}],["Max drawdown",{25:"$1,000 EOD trailing",50:"$2,000 EOD trailing",100:"$3,500 EOD trailing",150:"$5,000 EOD trailing"}],["Max contracts",{25:"1 mini / 10 micro",50:"4 mini / 40 micro",100:"8 mini / 80 micro",150:"12 mini / 120 micro"}],["Consistency","None in eval, 40% funded"],["Profit split","90%"],["Payouts",{25:"Every 3 days, cap $1,500 → $2,000",50:"Every 3 days, cap $2,500 → $3,000",100:"Every 3 days, cap $3,000 → $3,500",150:"Every 3 days, cap $4,000 → $4,500"}],["News","Allowed"]],
        sizes: [[25,165],[50,231.67],[100,365],[150,498.33]] },
      { type: "Reserve", note: "One phase · cheapest, with or without daily loss",
        rules: [["Profit target",{25:"$1,500",50:"$3,000",100:"$6,000",150:"$9,000"}],["Daily loss",{25:"$600 (soft breach)",50:"$1,200 (soft breach)",100:"$1,700 (soft breach)",150:"$3,000 (soft breach)"}],["Max drawdown",{25:"$1,000 EOD trailing",50:"$2,000 EOD trailing",100:"$3,000 EOD trailing",150:"$4,500 EOD trailing"}],["Max contracts",{25:"2 mini / 20 micro",50:"4 mini / 40 micro",100:"8 mini / 80 micro",150:"12 mini / 120 micro"}],["Consistency","40% in eval (3-day pass), none funded"],["Profit split","90%"],["Payouts",{25:"After 5 winning days ($100+), cap $1,000",50:"After 5 winning days ($150+), cap $2,000",100:"After 5 winning days ($200+), cap $2,500",150:"After 5 winning days ($250+), cap $3,000"}],["News","Allowed"]],
        // pick-your-rules options: the price changes with each choice (list prices from Blue Guardian, before code AJFX)
        options: [
          { key: "dll", label: "Daily loss limit", def: "dll", choices: [
            { v: "dll", label: "With daily loss", note: "Lower price", set: [["Daily loss",{25:"$600 (soft breach)",50:"$1,200 (soft breach)",100:"$1,700 (soft breach)",150:"$3,000 (soft breach)"}]] },
            { v: "none", label: "No daily loss", note: "Most flexible", set: [["Daily loss","None"]] } ] },
          { key: "cons", label: "Consistency in eval", def: "40", choices: [
            { v: "30", label: "30%", note: "4-day pass", set: [["Consistency","30% in eval (min 4 days), none funded"]] },
            { v: "40", label: "40%", note: "3-day pass", set: [["Consistency","40% in eval (min 3 days), none funded"]] },
            { v: "50", label: "50%", note: "2-day pass", set: [["Consistency","50% in eval (min 2 days), none funded"]] } ] },
        ],
        prices: {
          25: { "dll|30": 81.67, "dll|40": 90, "dll|50": 98.33, "none|30": 98.33, "none|40": 115, "none|50": 131.67 },
          50: { "dll|30": 131.67, "dll|40": 148.33, "dll|50": 165, "none|30": 165, "none|40": 206.67, "none|50": 248.33 },
          100: { "dll|30": 231.67, "dll|40": 265, "dll|50": 298.33, "none|30": 298.33, "none|40": 331.67, "none|50": 365 },
          150: { "dll|30": 331.67, "dll|40": 373.33, "dll|50": 415, "none|30": 398.33, "none|40": 448.33, "none|50": 498.33 },
        },
        sizes: [[25,90],[50,148.33],[100,265],[150,373.33]] },
      { type: "Zero", note: "One phase · daily payouts, no cap · new",
        rules: [["Profit target",{25:"$1,500",50:"$3,000",100:"$6,000",150:"$9,000"}],["Daily loss","None"],["Max drawdown",{25:"$1,000 EOD trailing",50:"$2,000 EOD trailing",100:"$3,000 EOD trailing",150:"$4,500 EOD trailing"}],["Max contracts",{25:"2 mini / 20 micro",50:"4 mini / 40 micro",100:"6 mini / 60 micro",150:"10 mini / 100 micro"}],["Consistency","40% in eval (min 3 days), none funded"],["Profit split","90%"],["Payouts","Daily, no cap, min $500"],["News","Eval only, not funded"]],
        options: [
          { key: "dd", label: "Drawdown", def: "eod", choices: [
            { v: "eod", label: "EOD trailing", note: "Updates at day's end", set: [["Max drawdown",{25:"$1,000 EOD trailing",50:"$2,000 EOD trailing",100:"$3,000 EOD trailing",150:"$4,500 EOD trailing"}]] },
            { v: "intra", label: "Intraday trailing", note: "Real time, cheaper", set: [["Max drawdown",{25:"$1,000 intraday trailing",50:"$2,000 intraday trailing",100:"$3,000 intraday trailing",150:"$4,500 intraday trailing"}]] } ] },
          { key: "dll", label: "Daily loss limit", def: "none", choices: [
            { v: "none", label: "No daily loss", note: "Most flexible", set: [["Daily loss","None"]] },
            { v: "dll", label: "With daily loss", note: "Lower price", set: [["Daily loss",{25:"$600 (soft breach)",50:"$1,200 (soft breach)",100:"$1,700 (soft breach)",150:"$3,000 (soft breach)"}]] } ] },
          { key: "cons", label: "Consistency in eval", def: "40", choices: [
            { v: "30", label: "30%", note: "Min 4 days", set: [["Consistency","30% in eval (min 4 days), none funded"]] },
            { v: "40", label: "40%", note: "Min 3 days", set: [["Consistency","40% in eval (min 3 days), none funded"]] },
            { v: "50", label: "50%", note: "Min 2 days", set: [["Consistency","50% in eval (min 2 days), none funded"]] } ] },
        ],
        prices: {
          25: { "eod|none|30": 123.33, "eod|none|40": 140, "eod|none|50": 156.67, "eod|dll|30": 90, "eod|dll|40": 106.67, "eod|dll|50": 115, "intra|none|30": 98.33, "intra|none|40": 115, "intra|none|50": 131.67, "intra|dll|30": 81.67, "intra|dll|40": 90, "intra|dll|50": 98.33 },
          50: { "eod|none|30": 173.33, "eod|none|40": 198.33, "eod|none|50": 215, "eod|dll|30": 131.67, "eod|dll|40": 148.33, "eod|dll|50": 165, "intra|none|30": 131.67, "intra|none|40": 156.67, "intra|none|50": 173.33, "intra|dll|30": 98.33, "intra|dll|40": 115, "intra|dll|50": 131.67 },
          100: { "eod|none|30": 273.33, "eod|none|40": 306.67, "eod|none|50": 340, "eod|dll|30": 206.67, "eod|dll|40": 231.67, "eod|dll|50": 256.67, "intra|none|30": 215, "intra|none|40": 248.33, "intra|none|50": 290, "intra|dll|30": 165, "intra|dll|40": 190, "intra|dll|50": 215 },
          150: { "eod|none|30": 365, "eod|none|40": 423.33, "eod|none|50": 481.67, "eod|dll|30": 298.33, "eod|dll|40": 340, "eod|dll|50": 373.33, "intra|none|30": 306.67, "intra|none|40": 356.67, "intra|none|50": 398.33, "intra|dll|30": 231.67, "intra|dll|40": 273.33, "intra|dll|50": 306.67 },
        },
        sizes: [[25,140],[50,198.33],[100,306.67],[150,423.33]] },
      { type: "Direct", note: "Instant funded · no evaluation",
        rules: [["Profit target","None (instant funded)"],["Daily loss",{25:"$1,000",50:"$1,250",100:"$2,500",150:"$3,000"}],["Max drawdown",{25:"$1,500 EOD trailing",50:"$2,000 EOD trailing",100:"$3,500 EOD trailing",150:"$4,500 EOD trailing"}],["Max contracts",{25:"1 mini / 10 micro",50:"4 mini / 40 micro",100:"8 mini / 80 micro",150:"12 mini / 120 micro"}],["Payout goal",{25:"$1,500 first, then $1,000",50:"$3,000 first, then $2,000",100:"$6,000 first, then $4,000",150:"$9,000 first, then $6,000"}],["Consistency","20% → 25% → 30% by payout"],["Profit split","90%"],["News","Allowed"]],
        sizes: [[25,365],[50,581.67],[100,748.33],[150,915]] },
    ],
    faq: [
      ["What markets and platform?", "CME futures like ES, NQ, CL and gold on NinjaTrader (Tradovate). One-time fee: no monthly bill and no activation fee."],
      ["Can I hold trades overnight?", "No. Trades close automatically at 4:10 PM New York time (not a breach). The trading day resets at 5:00 PM New York."],
      ["What is a soft-breach daily loss?", "If you hit the daily loss limit, open trades close and you're locked until the next session, but the account isn't failed."],
      ["How does the drawdown work?", "Elite, Reserve and Direct use end-of-day trailing drawdown. Zero lets you pick EOD trailing or a cheaper intraday trailing drawdown. On every plan the drawdown stops trailing at starting balance + $100."],
      ["Can I trade the news?", "Yes on Elite, Reserve and Direct. On Zero, only during the evaluation, not when funded."],
      ["Are bots and copy trading allowed?", "Fully automated bots and AI aren't allowed; semi-automated is fine if you manage it. Copy trading is only allowed between your own accounts."],
      ["What strategies are banned?", "Hedging, martingale, copying other traders or signals, coordinated trading, exploiting platform errors, and microscalping (no more than half your profit from trades under 10 seconds)."],
      ["What about inactivity?", "Accounts are closed after 10 days with no trade."],
      ["How do payouts work?", "Minimum $500, 90% split. Crypto up to $1,000 per request, Rise for bigger amounts, 3% fee. KYC before your first payout. Processed within 24 business hours."],
    ],
  },
  /* ========================= FUNDED NEXT FUTURES ========================= */
  {
    id: "fundednextfutures",
    name: "Funded Next Futures",
    codeOff: 0, // prices below are the current sale prices on their site (code AJFX gets the same offer)
    deal: "Bundle price on extra accounts in one order",
    promo: { text: "🎄 Today only: 47% off + Buy 1 Get 1 Free with code AJFX", until: "2026-12-22T08:45:00Z" },
    short: "FN Futures",
    logo: "images/fundednext.png",
    icon: "images/fundednext_icon.png",
    link: "https://fundednext.com/futures?fpr=AJFX", // your affiliate link, opens on the futures plans
    home: "https://fundednext.com/futures",
    site: "https://helpfutures.fundednext.com",
    blurb: "Futures accounts on Tradovate, NinjaTrader and TradingView: Flex, Rapid Pro, Rapid Daily and instant Direct from $25K to $150K, up to 95% reward share.",
    challenges: [
      { type: "Flex", note: "One phase · cheapest · 95% split",
        rules: [["Profit target",{50:"$2,500",100:"$5,000",150:"$8,000"}],["Daily loss","None"],["Max loss",{50:"$1,500 EOD trailing",100:"$2,500 EOD trailing",150:"$4,000 EOD trailing"}],["Max contracts",{50:"3 mini / 30 micro",100:"5 mini / 50 micro",150:"8 mini / 80 micro"}],["Consistency","40% in challenge, none funded"],["Profit split","95%"],["Payouts",{50:"After 5 benchmark days ($200+), cap $1,500",100:"After 5 benchmark days ($200+), cap $2,500",150:"After 5 benchmark days ($250+), cap $4,000"}],["Reset fee",{50:"$82.99",100:"$157.99",150:"$284.99"}]],
        sizes: [[50,74.99],[100,144.99],[150,259.99]] },
      { type: "Rapid Pro", note: "One phase · no daily loss · payouts every 3 days",
        rules: [["Profit target",{25:"$1,500",50:"$3,000",100:"$5,000"}],["Daily loss","None (optional add-on)"],["Max loss",{25:"$1,000 EOD trailing",50:"$2,000 EOD trailing",100:"$2,500 EOD trailing"}],["Max contracts",{25:"2 mini / 20 micro",50:"4 mini / 40 micro",100:"6 mini / 60 micro"}],["Consistency","None in challenge, 40% funded"],["Profit split","90%"],["Payouts",{25:"Every 3 days, cap $600 → $850",50:"Every 3 days, cap $1,000 → $1,250",100:"Every 3 days, cap $2,000 → $2,500"}],["Reset fee",{25:"$72.99",50:"$172.99",100:"$287.99"}]],
        sizes: [[25,64.99],[50,149.99],[100,249.99]] },
      { type: "Rapid Daily", note: "One phase · daily payouts · no consistency",
        rules: [["Profit target",{25:"$1,500",50:"$3,000",100:"$5,000"}],["Daily loss",{25:"$500 (soft breach)",50:"$1,000 (soft breach)",100:"$1,250 (soft breach)"}],["Max loss",{25:"$1,000 EOD trailing",50:"$2,000 EOD trailing",100:"$2,500 EOD trailing"}],["Max contracts",{25:"2 mini / 20 micro",50:"4 mini / 40 micro",100:"6 mini / 60 micro"}],["Consistency","None"],["Profit split","90%"],["Payouts",{25:"Daily above $26,100 buffer, cap $600 → $850",50:"Daily above $52,100 buffer, cap $1,000 → $1,250",100:"Daily above $102,600 buffer, cap $2,000 → $2,500"}],["Reset fee",{25:"$72.99",50:"$177.99",100:"$287.99"}]],
        sizes: [[25,64.99],[50,149.99],[100,249.99]] },
      { type: "Direct", note: "Instant funded · no challenge",
        rules: [["Profit target","None (instant funded)"],["Daily loss",{50:"$1,000 (soft breach)",100:"$2,000 (soft breach)",150:"$3,000 (soft breach)"}],["Max loss",{50:"$2,000 EOD trailing",100:"$3,500 EOD trailing",150:"$5,000 EOD trailing"}],["Max contracts",{50:"3 mini / 30 micro",100:"6 mini / 60 micro",150:"8 mini / 80 micro"}],["Consistency","20% perpetual (best day ≤ 20% of cycle profit)"],["Profit split","90%"],["Payouts",{50:"Min $800, cap $1,200 · 5 payouts",100:"Min $1,500, cap $2,000 · 5 payouts",150:"Min $2,000, cap $2,500 · 5 payouts"}],["Inactivity","7 days"]],
        sizes: [[50,129.99],[100,269.99],[150,349.99]] },
    ],
    faq: [
      ["What markets and platforms?", "CME futures (index, energy, currency, metals and agricultural) on Tradovate, NinjaTrader or TradingView. One-time fee, no monthly bill."],
      ["Can I hold trades overnight?", "No. Every position must be closed by 3:10 PM Chicago time or it is closed for you. The new session opens at 5:00 PM CT. No weekend holding."],
      ["How does the max loss work?", "It trails your highest end-of-day balance, updated at 5:00 PM CT, and never moves down. It stops trailing at starting balance + $100. If open losses touch it during a trade, the account fails."],
      ["What is a soft-breach daily loss?", "On Rapid Daily and Direct, hitting the daily loss pauses trading until the next day. The account isn't failed. Flex and Rapid Pro have no daily loss."],
      ["What is the Direct consistency rule?", "Your best day ever must be no more than 20% of the profit in your current payout cycle. Example: a $500 best day needs $2,500 of cycle profit before you can withdraw."],
      ["Are bots and copy trading allowed?", "HFT isn't allowed. Copying trades between your own accounts is fine (Tradovate copier, Replikanto). Copying others, signals and group trading are banned."],
      ["What strategies are banned?", "News straddles, grid, hedging (including ES vs YM or NQ vs MNQ), tick scalping, latency arbitrage, spoofing, account sharing and trading within 2% of CME limit prices. Trades under 10 seconds can't be 40% or more of your profit."],
      ["What about inactivity?", "Challenge and funded accounts fail after 30 days with no trade. Direct accounts after 7 days."],
      ["How do I get paid?", "Move profit to your wallet (min $250), then withdraw by USDT/USDC (up to $1,000), Rise, card or bank. Up to 3.5% fee. KYC (ID + selfie, 24–48 hours) before your first reward. Accounts close after 5 rewards; strong traders move toward live."],
    ],
  },
  /* ============================ FTM PERPS ============================ */
  {
    id: "ftmperps",
    name: "FTM Perps",
    codeOff: 52.5, // site sale 50% off + 5% extra with AJFX, checked at their checkout
    deal: "Extra 5% off on top of the 50% sale",
    short: "FTM Perps",
    logo: "https://www.google.com/s2/favicons?domain=fundedtradermarkets.com&sz=128",
    link: "https://www.ftmperps.com/#challenges", // no separate affiliate link: type code AJFX at checkout
    home: "https://www.ftmperps.com",
    site: "https://www.ftmperps.com/#faq",
    blurb: "Funded Trader Markets' 24/7 perpetuals program: crypto, stocks, gold and indices, weekends too. One phase, daily payouts, no consistency rule.",
    challenges: [
      { type: "1-Step Infinity", note: "One phase · cheapest",
        rules: [["Profit target","9%"],["Daily loss","3% (from higher of EOD balance or equity)"],["Max loss","3% static"],["Min days","None"],["Time limit","None"],["Profit split","80% → 85% (5th) → 90% (6th+)"],["Payouts","Any day once 1% above start, min $50, no cap"],["Consistency","None"]],
        sizes: [[5,68],[10,138],[20,258]] },
      { type: "1-Step Infinity Plus", note: "One phase · more room (5% max loss)",
        rules: [["Profit target","10%"],["Daily loss","3% (from higher of EOD balance or equity)"],["Max loss","5% static"],["Min days","None"],["Time limit","None"],["Profit split","80% → 85% (5th) → 90% (6th+)"],["Payouts","Any day once 1% above start, min $50, no cap"],["Consistency","None"]],
        sizes: [[5,78],[10,158],[20,298]] },
    ],
    faq: [
      ["What can I trade?", "About 290 perpetual markets on FTM's own platform, FTM Terminal: 178 crypto, 97 stocks, gold, silver, oil, indices and a few FX pairs, 24/7 including weekends."],
      ["What leverage do I get?", "Up to 50x on EUR and JPY, 20x on S&P 500, 10x gold, 8x BTC and ETH, 5x SOL, 2–3x other crypto and 2–5x stocks."],
      ["What are the fees?", "One-time fee, no activation or subscription. Commission on open and close: 0.03% crypto, 0.0025% FX, 0.005% stocks, commodities and indices. No swap."],
      ["How does the drawdown work?", "Max loss is static: it never moves up, even after payouts. Daily loss resets at 5 PM ET from the higher of your balance or equity."],
      ["Can I trade the news and hold on weekends?", "Yes. News trading (CPI, NFP, FOMC) is allowed and you can hold overnight and through weekends. Fast news scalping within seconds is banned."],
      ["Are bots and hedging allowed?", "Hedging is fine inside one account but not across accounts. Bots are allowed except HFT, arbitrage, tick-scalping and news-scalping bots. API trading is coming soon."],
      ["What strategies are banned?", "Gap trading around rollover, sequential trading across accounts, account sharing and copying others. Profit from trades held under 1 minute doesn't count."],
      ["How big can I go?", "Max $20K per account and $40K total across Infinity and Infinity Plus."],
      ["How do I get paid?", "Any day, from $50, once your balance is 1% above the start. USDT (TRC20) or Rise; 5% fee on crypto. If a reward isn't processed in 24 business hours, FTM doubles it (up to $1,000)."],
    ],
  },
  /* ========================= NEXT LEVEL FUNDED ========================= */
  {
    id: "nextlevelfunded",
    name: "Next Level Funded",
    codeOff: 60, // checked at their checkout with code AJFX: 1-Step Flex 50K $98 → $39.20, Instant Flex 10K $19.80 → $7.92
    checked: "24 Dec 2026",
    deal: "Buy 1 Get 1 Free (2nd account after your 1st payout)",
    short: "NLF",
    logo: "https://www.google.com/s2/favicons?domain=nextlevelfunded.com&sz=128",
    link: "https://nextlevelfunded.com/?code=AJFX", // your affiliate link
    home: "https://www.nextlevelfunded.com",
    site: "https://nextlevelfunded.com/evaluations",
    blurb: "1-Step, 2-Step and Instant (Flex, Crown) accounts up to $500K with up to 100% profit split.",
    challenges: [
      { type: "1-Step Flex", note: "One phase",
        rules: [["Profit target","10%"],["Daily drawdown","2.5% trailing"],["Max drawdown","5% static"],["Min days","None"],["Max risk","1% per trade when funded"],["Consistency","None"],["Profit split","100%"],["Payouts","On-demand after 10 trades, capped by size"],["Fee refund","With 3rd reward"]],
        sizes: [[50,98],[100,198],[200,398],[400,798],[500,998]] },
      { type: "2-Step Flex", note: "Two phases",
        rules: [["Profit target","6% → 6%"],["Daily drawdown","3% trailing"],["Max drawdown","6% static"],["Min days","None"],["Max risk","1% per trade when funded"],["Consistency","None"],["Profit split","100%"],["Payouts","On-demand after 10 trades, capped by size"],["Fee refund","With 3rd reward"]],
        sizes: [[50,98],[100,198],[200,398],[400,798],[500,998]] },
      { type: "Instant Flex", note: "No evaluation · most popular",
        rules: [["Profit target","None"],["Daily drawdown","3% trailing"],["Max drawdown","4% static"],["Min trades","10"],["Max risk","1% per trade"],["Consistency","15%"],["Profit split","100%"],["Payouts","On-demand after 10 trades, capped by size"]],
        sizes: [[10,19.80],[50,98],[100,194],[200,374],[400,734],[500,894]] },
      { type: "Instant Crown", note: "No evaluation, no consistency rule",
        rules: [["Profit target","None"],["Daily drawdown","2% trailing"],["Max drawdown","4% static"],["Min trades","10"],["Max risk","1% per trade"],["Consistency","None"],["Profit split","80% (100% with add-on)"],["Payouts","Every 14 days (on-demand with add-on)"],["Inactivity","21 days"]],
        sizes: [[5,89],[10,199],[25,459],[50,849],[100,1399],[200,1999]] },
    ],
    faq: [
      ["Can I trade the news?", "Yes on all models, but profit above 0.5% made from trades during red-folder news is removed when you request a payout."],
      ["Can I hold trades over the weekend?", "Yes, weekend holding is allowed on all models."],
      ["Are EAs and copy trading allowed?", "EAs are allowed. Copy trading, signals and copying other traders are not allowed at any stage."],
      ["What strategies are banned?", "Excessive scalping or HFT, martingale stacking, too much risk, exploiting price errors, latency arbitrage, hedging and arbitrage between accounts."],
      ["What is the two-minute rule?", "Trades on funded and Instant accounts must stay open at least 2 minutes. First break: 50% of the split is removed. Second break: the account is closed."],
      ["Do these rules apply to older accounts?", "They apply to accounts bought after 12 December 2026. Some rules may differ on accounts bought before that, so ask Next Level Funded support about yours."],
      ["What about inactivity?", "21 days in a row with no trading closes the account, and that can't be undone."],
      ["Can I use a VPN?", "No. VPNs, VPS and proxies aren't allowed, and you must use the same identity for checkout, trading and payouts."],
      ["Is the fee refunded?", "On 1-Step Flex and 2-Step Flex, the fee is refunded with your third successful payout."],
    ],
  },
  /* ============================= EARN2TRADE ============================= */
  {
    id: "earn2trade",
    name: "Earn2Trade",
    perPoint: 30, // 100 points for every $30
    codeOff: 50, // Access plans override to 40 below (same as the discount on their site)
    short: "Earn2Trade",
    logo: "https://www.google.com/s2/favicons?domain=earn2trade.com&sz=128",
    link: "https://www.earn2trade.com/purchase?a_pid=AJFX&a_bid=7f7957c1", // your affiliate link
    home: "https://www.earn2trade.com",
    site: "https://help.earn2trade.com",
    blurb: "Futures prop firm: Trader Career Path, The Gauntlet Mini and the new one-time-fee Access program, from $25K to $200K.",
    challenges: [
      { type: "Trader Career Path", note: "Futures · billed monthly · most popular", fee: "per month",
        rules: [["Profit target",{25:"$1,750",50:"$3,000",100:"$6,000"}],["Daily loss",{25:"$550",50:"$1,100",100:"$2,200"}],["Max drawdown",{25:"$1,500 EOD trailing",50:"$2,000 EOD trailing",100:"$3,500 EOD trailing"}],["Min days","None"],["Consistency","30% (won't fail you)"],["Overnight","No, close by 3:50 PM CT"],["Profit split","50% → 80% after $3K"],["Payouts","Weekly, min $100"]],
        sizes: [[25,150],[50,190],[100,350]] },
      { type: "The Gauntlet Mini", note: "Futures · billed monthly · fast track", fee: "per month",
        rules: [["Profit target",{50:"$3,000",100:"$6,000",150:"$9,000",200:"$11,000"}],["Daily loss",{50:"$1,100",100:"$2,200",150:"$3,300",200:"$4,400"}],["Max drawdown",{50:"$2,000 EOD trailing",100:"$3,500 EOD trailing",150:"$4,500 EOD trailing",200:"$6,000 EOD trailing"}],["Min days","None"],["Consistency","30% (won't fail you)"],["Overnight","No, close by 3:50 PM CT"],["Profit split","50% → 80%"],["Payouts","Weekly, min $100"]],
        sizes: [[50,170],[100,315],[150,375],[200,550]] },
      { type: "Access", note: "Futures · one-time fee · new", codeOff: 40,
        rules: [["Profit target","6%"],["Daily loss","None"],["Max drawdown","EOD trailing ($1,000 on 25K)"],["Consistency","40% (won't fail you)"],["Time limit","60 days"],["Activity","1 trade every 7 days"],["Profit split","90%"],["Payouts","Weekly"]],
        sizes: [[25,109],[50,165],[100,265],[150,369]] },
    ],
    faq: [
      ["What markets do I trade?", "Futures (like ES, NQ, CL and gold) on platforms such as NinjaTrader, Rithmic, ATAS and DeepCharts. Platform and market data are free during the evaluation."],
      ["Can I trade the news?", "Yes, news trading is allowed on all programs."],
      ["Can I hold trades overnight?", "No. All trades must be closed by 3:50 PM Central Time every day."],
      ["Is it a monthly fee?", "Trader Career Path and The Gauntlet Mini are monthly subscriptions, and each rebill gives you a free reset. Access is a one-time payment with a 60-day window."],
      ["Is there a minimum number of days?", "No minimum trading days on the evaluations. Access needs at least one trade every 7 days."],
      ["Is there a consistency rule?", "Yes during the evaluation (30%, or 40% on Access), but it's tracked automatically and doesn't fail your account. Funded accounts have no consistency rule."],
      ["How much of the profit do I keep?", "Trader Career Path and Gauntlet Mini: 50% at first, then 80% once you pass the threshold. Access: 90%. Payouts are weekly."],
    ],
  },
];

/* ---------- general FAQ (about AJFX code + rewards) ---------- */
const GENERAL_FAQ = [
  ["How do I use code AJFX?", "Click Buy Now on any firm, pick your challenge, and type AJFX in the discount or coupon box at checkout."],
  ["How much do I save with AJFX?", "Funding Pips 23% off · Blue Guardian and Blue Guardian Futures 40% off · Funded Trader Markets 75% off challenges and 50% off Instant · FTM Perps 50% + 5% extra · Next Level Funded 60% off plus Buy 1 Get 1 Free · Earn2Trade 50% off (40% off Access) · Funded Next and Funded Next Futures: same as their current site offer."],
  ["How do reward points work?", `You get 100 points for every $${DOLLARS_PER_POINT} you pay for a challenge bought with code AJFX (Funding Pips and Earn2Trade: 100 points for every $30). A $300 challenge earns 2,000 points, or 1,000 points at Funding Pips and Earn2Trade.`],
  ["How do I claim my points?", "After you buy, go to the Rewards page and submit your receipt or order confirmation with the amount you paid. Points are added once it's checked."],
  ["What can I spend points on?", "Cash them out from your dashboard: 1 point = ₹1 by UPI or bank transfer, or 100 points = $1 in USDT (BEP20). The minimum is 50 points by UPI and 1,000 points by bank transfer or USDT. Payouts are usually sent within 3 working days."],
  ["How does Refer & earn work?", "Every member gets a personal link and can choose their own coupon code on the dashboard. When a friend's receipt is approved, you get 10% of their points as a bonus, and their points aren't reduced. It counts if they enter your code on the receipt, or send the receipt within 15 days of opening your link. If they enter someone's code, the code counts instead of any link. If a friend earns 500 points, you get 50 points (₹50). At the prop firm's checkout, everyone still uses code AJFX for the discount."],
  ["Are these prices exact?", `Prices and sale prices come from each firm's website, checked on ${CHECKED}. Sales end and prices change often, so the checkout price is what counts.`],
  ["Is this financial advice?", "No. Prop firm challenges are simulated trading evaluations and most traders don't pass. Only trade with money you can afford to lose and read each firm's full rules before buying."],
];

/* ---------- helpers (no need to edit below) ---------- */
/* Every firm has its own page (blue-guardian-code.html), made from firm.html by build-seo.cjs. */
// true when every plan of a firm gets the same discount (if not, say "up to")
function sameOff(f) { return f.challenges.every(c => offFor(f, c) === maxOff(f)); }
function firmUrl(f) { return f.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-code.html"; }
/* Plans, rules and questions for one firm: shown on its page, and also written into the page file so Google can read it. */
function firmInfoHtml(f) {
  const o = maxOff(f), get = (c, ...k) => { const r = Object.fromEntries(c.rules || []), v = k.map(x => r[x]).find(Boolean); return !v ? "—" : typeof v === "object" ? [...new Set(Object.values(v))].join(" / ") : v; };
  const from = c => { const ps = c.sizes.map(([k, l]) => [k, codePrice(f, c, l) ?? l]).filter(x => x[1] != null).sort((a, b) => a[1] - b[1])[0]; return ps ? `${fmtPrice(ps[1])}${ps[0] == null ? "" : ` (${fmtSize(ps[0])})`}` : "See price"; };
  const faq = [[`What is the ${f.name} discount code?`, o ? `Use code ${CODE} at checkout. The current ${f.name} discount with ${CODE} is ${sameOff(f) ? "" : "up to "}${o}% off, and you earn ${rateText(f).replace("pts per", "reward points for every")} you pay.`
    : `Use code ${CODE} at checkout. You get the same offer as ${f.name}'s own website, and you also earn ${rateText(f).replace("pts per", "reward points for every")} you pay.`], ...f.faq];
  return `<h2>${f.name} code <em>${CODE}</em>: plans and rules</h2>
    <p class="sub">${f.challenges.length} account types compared. Prices ${o ? `include the ${CODE} discount` : "are the firm's current prices"}, checked ${f.checked || CHECKED}.</p>
    <div class="glass sumtable"><div class="srow shead"><span>Plan</span><span>From</span><span>Target</span><span>Max loss</span><span>Split</span></div>
      ${f.challenges.map(c => `<div class="srow"><span><b>${c.type}</b></span><span>${from(c)}</span><span>${get(c, "Profit target")}</span><span>${get(c, "Max loss", "Max drawdown")}</span><span>${get(c, "Profit split")}</span></div>`).join("")}</div>
    <h2>${f.name} <em>questions</em></h2>
    <div class="faq-list">${faq.map(([q, a]) => `<details class="faq glass"><summary>${q}<span class="pm"></span></summary><p>${a}</p></details>`).join("")}</div>`;
}
function firmMaxPoints(f) {
  let m = 0;
  f.challenges.forEach(c => c.sizes.forEach(([, list]) => { m = Math.max(m, rowPoints(f, list, codePrice(f, c, list)) ?? 0); }));
  return m;
}
function dealOf(f) { const p = f.promo; return p && Date.now() < Date.parse(p.until) ? p.text : f.deal; }
function offFor(f, c) { return (c && c.codeOff != null) ? c.codeOff : (f.codeOff || 0); }
function codePrice(f, c, list) { const o = offFor(f, c); return list == null || !o ? null : Math.round(list * (100 - o)) / 100; }
/* What a plan costs, from its label on a receipt ("Instant Flex · $10K"): { list, code } in dollars, or null when the price isn't listed. */
function planPrice(f, label) {
  let best = null;
  (f ? f.challenges : []).forEach(c => c.sizes.forEach(([k, base]) => {
    if (`${c.type} · ${fmtSize(k)}` !== label) return;
    const list = Math.max(+base || 0, ...Object.values((c.prices && c.prices[k]) || {}).map(v => +v || 0)); // plans with options: the dearest one
    if (list && (!best || list > best.list)) best = { list, code: codePrice(f, c, list) ?? list };
  }));
  return best;
}
/* An amount far above the plan's full price is usually typed in rupees. Leaves room for add-ons and fees. */
function amountTooHigh(f, label, usd) { const p = planPrice(f, label); return p && usd > p.list * 1.5 + 5 ? p : null; }
function maxOff(f) { return Math.max(f.codeOff || 0, ...f.challenges.map(c => c.codeOff || 0)); }
function rowPoints(f, list, sale) { const p = sale ?? list; return p != null ? pts(p, f) : null; }
function fmtPoints(n, f) { return n == null ? "100 pts / $" + perPoint(f) : "+" + n.toLocaleString("en-IN") + " pts"; }
function rateText(f) { return "100 pts per $" + perPoint(f); }
function fmtSize(k) { return k == null ? "All sizes" : "$" + k + "K"; }
function fmtPrice(p) { return p == null ? "See price" : "$" + (Number.isInteger(p) ? p.toLocaleString() : p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })); }
function pctOff(list, sale) { return list && sale ? Math.round((1 - sale / list) * 100) : 0; }
/* ---------- plan options (pick-your-rules, e.g. Blue Guardian Reserve/Zero) ---------- */
function optDefaults(c) { const o = {}; (c.options || []).forEach(x => o[x.key] = x.def); return o; }
function optKey(c, sel) { return (c.options || []).map(x => sel[x.key] ?? x.def).join("|"); }
function optList(c, k, sel) {
  const row = c.sizes.find(z => z[0] === k), base = row ? row[1] : null;
  if (!c.options || !c.prices || !c.prices[k]) return base;
  const v = c.prices[k][optKey(c, sel || {})]; return v != null ? v : base;
}
function optRules(c, sel) {
  let rules = (c.rules || []).map(r => r.slice());
  (c.options || []).forEach(o => { const ch = o.choices.find(x => x.v === ((sel || {})[o.key] ?? o.def)); (ch && ch.set || []).forEach(([l, v]) => { const i = rules.findIndex(r => r[0] === l); if (i >= 0) rules[i][1] = v; else rules.push([l, v]); }); });
  return rules;
}
/* ---------- AJFX rating (out of 5) ----------
   Each firm gets 1–5 in five areas, judged from the rules and prices listed above.
   Overall = weighted average (weights in RATING_AREAS). Update a score when a firm changes its rules. */
const RATING_AREAS = [
  ["pricing", "Pricing", 20, "Cost with code AJFX, monthly vs one-time fees, extra deals"],
  ["rules", "Rules", 25, "Drawdown room, daily loss, consistency and other traps"],
  ["split", "Profit split", 15, "How much of the profit you keep"],
  ["payouts", "Payouts", 25, "How fast and how often you can get paid, minimums and fees"],
  ["flex", "Flexibility", 15, "News, overnight, weekends, EAs and bots, inactivity"],
];
const RATINGS = {
  fundednext: { pricing: [3.5, "No extra code discount beyond their site offer; mid-range prices, with BOGO and bundle deals at times."], rules: [4, "Static drawdowns and no time limits; 2-Step gives a 10% max loss."], split: [4.5, "80% to start, up to 95%."], payouts: [4, "Every 5 business days on 1-Step, settled within 24 hours. 2-Step waits 21 days for the first."], flex: [3, "News profit counts only 40%; EAs only under $50K."] },
  fundingpips: { pricing: [4, "23% off with AJFX; 2-Step Pro from $29 and 2-Step Flex from $35."], rules: [4.5, "Up to 12% static max loss, no time limits and lots of models to pick from."], split: [5, "80% bi-weekly, up to 100% on-demand."], payouts: [4, "Bi-weekly by default, weekly and on-demand options, daily on Labs."], flex: [3.5, "Lots of choice, but Zero has a 1% open-risk cap and 15% consistency."] },
  ftm: { pricing: [5, "75% off challenges with AJFX, one of the cheapest anywhere."], rules: [4, "No time limits, 10% max on 2-Step; Nitro has a 50%/45% consistency rule."], split: [4, "Up to 90%; Nitro drops to 80% after your first $10K."], payouts: [4.5, "On-demand, about 18 minutes on average, doubled if late."], flex: [4.5, "News, overnight, weekends and most bots allowed; trades under 1 minute don't count."] },
  blueguardian: { pricing: [4.5, "40% off with AJFX; Nano plans from about $19 (5K) and a 100K 2-Step Nano for about $167."], rules: [3.5, "2-Step Nano gives a 10% static max loss, but Instant and 1-Step trail at 6% and Guardian Shield closes funded 1-Step trades at 2% floating loss."], split: [4.5, "85% on Standard (90% with add-on), up to 100% on Nano."], payouts: [3.5, "Every 14 days on Standard (7 with add-on), weekly or bi-weekly on Nano with caps; $100 minimum, 3% fee."], flex: [3.5, "Overnight, weekends and your own EAs OK; no news trading when funded; 10-day inactivity."] },
  blueguardianfutures: { pricing: [4, "40% off with AJFX plus a free 5th account; Reserve 50K is $89, one-time."], rules: [4, "Pick your own rules on Reserve and Zero (daily loss, consistency, drawdown type); soft-breach daily loss never fails the account."], split: [4.5, "90% on every plan."], payouts: [4, "Every 3 days on Elite, daily on Zero; $500 minimum and a 3% fee."], flex: [3, "No overnight holding, no fully automated bots, 10-day inactivity."] },
  fundednextfutures: { pricing: [4.5, "Flex 50K from $74.99 on the current sale, one-time fee, cheap resets."], rules: [3.5, "EOD trailing max loss that fails you on an open loss; flat by 3:10 PM CT."], split: [5, "95% on Flex, 90% on the rest."], payouts: [4, "Every 3 days on Rapid Pro, daily on Rapid Daily; up to 3.5% fee; accounts close after 5 rewards."], flex: [3, "No overnight, no HFT; copying your own accounts is fine."] },
  ftmperps: { pricing: [4.5, "50% sale + 5% extra with AJFX: $20K for about $123. Small sizes only (max $20K)."], rules: [3, "No consistency or minimum days, but a tight 3% static max loss on Infinity (5% on Plus)."], split: [4, "80%, rising to 85% on the 5th payout and 90% from the 6th."], payouts: [5, "Any day including weekends, from $50, no cap, doubled if late."], flex: [4.5, "24/7 markets, news, weekends, bots and hedging inside one account allowed. New program."] },
  nextlevelfunded: { pricing: [4.5, "60% off with AJFX plus Buy 1 Get 1 Free; 1-Step Flex 100K for about $79."], rules: [3, "1% max risk per trade, 2-minute rule and news profit capped at 0.5%. No consistency rule, except 15% on Instant Flex."], split: [5, "100% on Flex plans; Crown is 80%, or 100% with an add-on."], payouts: [4.5, "On-demand on Flex, paid within 12 hours or a $1,000 bonus; $15 fee. Each payout is capped ($500 on a 50K Flex)."], flex: [3, "No copy trading or VPNs; 21-day inactivity closes the account."] },
  earn2trade: { pricing: [3, "Career Path and Gauntlet Mini are monthly subscriptions; Access is one-time with 40% off."], rules: [3.5, "EOD trailing drawdown, daily loss and close by 3:50 PM CT, but consistency won't fail you."], split: [2.5, "Only 50% until $3K profit, then 80%; Access pays 90%."], payouts: [3.5, "Weekly, $100 minimum."], flex: [3.5, "News allowed, many platforms and free data; no overnight holding."] },
};
function ratingOf(f) {
  const r = RATINGS[f.id]; if (!r) return null;
  const tw = RATING_AREAS.reduce((a, [, , w]) => a + w, 0);
  const score = RATING_AREAS.reduce((a, [k, , w]) => a + r[k][0] * w, 0) / tw;
  return { score: Math.round(score * 10) / 10, areas: RATING_AREAS.map(([k, label, w, about]) => ({ key: k, label, weight: w, about, score: r[k][0], why: r[k][1] })) };
}
function starsTag(score) {
  const pct = Math.max(0, Math.min(100, score / 5 * 100));
  return `<span class="stars" aria-label="${score} out of 5"><span class="stars-on" style="width:${pct}%">★★★★★</span>★★★★★</span>`;
}
const TILES = {
  fundednext: "images/logos/fundednext.png",
  fundingpips: "images/logos/fundingpips.svg",
  ftm: "images/logos/ftm.svg",
  blueguardian: "images/logos/blueguardian.png",
  blueguardianfutures: "images/logos/blueguardian.png",
  fundednextfutures: "images/logos/fundednext.png",
  ftmperps: "images/logos/ftm.svg",
  nextlevelfunded: "images/logos/nlf.png",
};
// every firm logo is a sharp square app-icon tile; CSS rounds its corners
function logoTag(f, cls = "", small = false) {
  const src = TILES[f.id] || f.icon || f.logo;
  return `<img class="tile ${cls}" src="${src}" alt="${f.name}" loading="lazy">`;
}

/* ---------- payout firms: listed firms use their tile, other firms the logo the admin found ---------- */
const firmSlug = n => String(n || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40) || "firm";
let FIRM_LOGOS = {};
// a payout's firm: a listed firm (by id, or a typed name that matches one) or null
const firmOfPayout = p => FIRMS.find(f => f.id === p.firm) || FIRMS.find(f => [f.id, f.name, f.short].some(n => firmSlug(n) === firmSlug(p.firmName))) || null;
function firmMark(p) {
  const f = firmOfPayout(p); if (f) return `<span class="mi">${logoTag(f, "", true)}</span>`;
  const l = FIRM_LOGOS[firmSlug(p.firmName)];
  if (l && l.logo) return `<span class="mi"><img class="tile" src="${esc(l.logo)}" alt="" loading="lazy"></span>`;
  const ini = String(p.firmName || "?").trim().split(/\s+/).slice(0, 2).map(w => w[0] || "").join("").toUpperCase();
  return `<span class="mi"><span class="tile firm-ini">${ini.replace(/[<>&"]/g, "")}</span></span>`;
}
// one key per firm, even when members type its name differently ("QT FUNDED" / "Qt funded")
const firmKey = p => { const lf = firmOfPayout(p); return lf ? "id:" + lf.id : firmSlug(p.firmName); };
const firmLabel = p => { const lf = firmOfPayout(p), l = FIRM_LOGOS[firmSlug(p.firmName)]; return lf ? (lf.short || lf.name) : (l && l.name) || String(p.firmName || "").trim(); };
/* Totals with lifetime certificates: for each firm, the newest lifetime certificate gives the amount
   up to its date; single payouts from that firm dated on or before it are already inside it (shown, not added).
   Returns { total, firms: [{ key, name, amount }], covered: Set of payout ids not added } */
function payoutTotals(list) {
  const by = {}, covered = new Set();
  list.forEach(p => { (by[firmKey(p)] ||= []).push(p); });
  const firms = Object.entries(by).map(([key, ps]) => {
    const life = ps.filter(p => p.kind === "lifetime").sort((a, b) => (b.paidOn || "").localeCompare(a.paidOn || "") || (+b.amount || 0) - (+a.amount || 0))[0];
    let amount = 0;
    ps.forEach(p => { if (life && p !== life && (p.kind === "lifetime" || (p.paidOn || "") <= (life.paidOn || ""))) covered.add(p.id); else amount += +p.amount || 0; });
    return { key, name: firmLabel(life || ps[0]), amount };
  });
  return { total: firms.reduce((a, f) => a + f.amount, 0), firms, covered };
}
const loadFirmLogos = () => (typeof AJ !== "undefined" && AJ.firmLogos ? AJ.firmLogos().then(o => { FIRM_LOGOS = o || {}; return FIRM_LOGOS; }).catch(() => FIRM_LOGOS) : Promise.resolve(FIRM_LOGOS));

/* ---------- socials (TODO: put your real links in url, and your @handle) ---------- */
const SOCIALS = [
  { name: "Instagram", handle: "@anuragxlive_", url: "https://www.instagram.com/anuragxlive_/", icon: `<svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2zm0 4.6a5.2 5.2 0 100 10.4 5.2 5.2 0 000-10.4zm0 8.6a3.4 3.4 0 110-6.8 3.4 3.4 0 010 6.8zm5.4-9.9a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4z"/></svg>` },
  { name: "YouTube", handle: "@anuragjat18", url: "https://www.youtube.com/@anuragjat18", icon: `<svg viewBox="0 0 24 24"><path d="M23.5 6.2a3 3 0 00-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 00.5 6.2 31 31 0 000 12a31 31 0 00.5 5.8 3 3 0 002.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 002.1-2.1A31 31 0 0024 12a31 31 0 00-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>` },
  { name: "X (Twitter)", handle: "@anuragjat_18", url: "https://x.com/anuragjat_18", icon: `<svg viewBox="0 0 24 24"><path d="M18.2 2.3h3.4l-7.4 8.4 8.7 11.5h-6.8l-5.3-7-6.1 7H1.3l7.9-9L.9 2.3h7l4.8 6.4 5.5-6.4zm-1.2 17.9h1.9L7.1 4.2H5.1l11.9 16z"/></svg>` },
  { name: "Telegram", handle: "t.me/forexanurag", url: "https://t.me/forexanurag", icon: `<svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.9c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6 13.4 1.1 11.9c-1.1-.3-1.1-1.1.2-1.6L20.5 2.9c.9-.3 1.7.2 1.4 1.4z"/></svg>` },
];
const DISCORD = { name: "Discord", handle: "Support & community", url: "https://discord.gg/mJKdh3bvYn", icon: `<svg viewBox="0 0 24 24"><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.3a18.4 18.4 0 0 0-5.6 0L8.6 3a19.7 19.7 0 0 0-4.9 1.5C.6 9.1-.3 13.7.2 18.2a19.9 19.9 0 0 0 6 3l1.3-2.1c-.7-.3-1.4-.6-2-1l.5-.4a14.2 14.2 0 0 0 12.1 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.8 19.8 0 0 0 6-3c.6-5.2-.9-9.8-3.6-13.8zM8.3 15.5c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4zm7.4 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4z"/></svg>` };

/* ---------- shared footer (all pages) ---------- */
function buildFooter() {
  let ft = document.getElementById("siteFooter") || document.querySelector("footer");
  if (!ft) return;
  ft.id = "siteFooter"; ft.className = "tfoot";
  ft.innerHTML = `
    <div class="tf-in">
      <div class="tf-top">
        <h3>Be the first to get <em>new discount codes</em></h3>
        <p>Follow me for new deals, codes and trading content.</p>
      </div>
      <div class="tf-cols">
        <div class="tf-brand">
          <a class="brand" href="index.html" style="text-decoration:none">AJ<span>FX</span></a>
          <p>Get funded for less with code AJFX.</p>
          <div class="tf-btns"><a class="btn sm" href="${DISCORD.url}" target="_blank" rel="noopener">${DISCORD.icon}Join Discord</a><button class="pill" data-copycode>Copy code ${CODE}</button></div>
        </div>
        <div><h5>Prop firms</h5>${FIRMS.map(f => `<a href="${firmUrl(f)}">${f.name}</a>`).join("")}</div>
        <div><h5>Site</h5><a href="index.html#how">How it works</a><a href="tools.html">Tools</a><a href="compare.html">Compare plans</a><a href="rewards.html">Rewards</a><a href="faq.html">FAQ</a><a href="guides.html">Guides</a></div>
        <div><h5>Follow</h5>${SOCIALS.map(s => `<a href="${s.url}" target="_blank" rel="noopener">${s.name}</a>`).join("")}<a href="${DISCORD.url}" target="_blank" rel="noopener">Discord (support)</a></div>
      </div>
      <div class="tf-bottom">
        <span>© ${new Date().getFullYear()} AJFX · Anurag Jat</span>
        <div class="tf-soc">${[...SOCIALS, DISCORD].map(s => `<a href="${s.url}" target="_blank" rel="noopener" aria-label="${s.name}">${s.icon}</a>`).join("")}</div>
      </div>
      <p class="tf-legal">Some links on this site are affiliate links. I may earn a commission at no extra cost to you. Trading involves risk. Nothing here is financial advice. Prices shown are approximate list prices and may change; always check the final price at checkout.</p>
    </div>`;
}

/* ---------- Christmas season: on from 1 Dec to 6 Jan, off by itself after.
   Test any day with ?xmas=1 (or ?xmas=0 to hide it). ---------- */
const XMAS = (() => {
  const q = new URLSearchParams(location.search).get("xmas");
  if (q === "1" || q === "0") return q === "1";
  const d = new Date(), m = d.getMonth();
  return m === 11 || (m === 0 && d.getDate() <= 6);
})();
const HAT_SVG = '<svg viewBox="0 0 40 34" aria-hidden="true"><path d="M5 26 C9 12 17 3 27 4 C33 5 36 10 37 17 C33 13 29 12 26 14 C23 17 22 22 23 26 Z" fill="#e0313f"/><path d="M27 4 C33 5 36 10 37 17 C35 14 32 12 29 12 Z" fill="#b51f2c"/><rect x="2" y="24" width="24" height="8" rx="4" fill="#f4f7fb"/><circle cx="37" cy="19" r="4.2" fill="#f4f7fb"/></svg>';
function addXmas() {
  if (!XMAS || document.body.classList.contains("xmas")) return;
  document.body.classList.add("xmas");
  // Santa hat on the header logo
  const brand = document.querySelector(".topnav .brand, header .brand");
  if (brand && !brand.querySelector(".xmas-hat")) brand.insertAdjacentHTML("afterbegin", `<span class="xmas-hat">${HAT_SVG}</span>`);
  // String lights hanging under the top bar
  const bar = document.querySelector(".annc");
  if (!bar || bar.querySelector(".xmas-lights")) return;
  const box = document.createElement("div"); box.className = "xmas-lights"; box.setAttribute("aria-hidden", "true");
  bar.appendChild(box);
  const cols = ["#ff4d5e", "#3ee08f", "#ffd24d", "#3fd8ff", "#ff8be0"];
  const draw = () => {
    const W = bar.clientWidth, gap = W < 600 ? 46 : 62, n = Math.max(4, Math.floor(W / gap)), step = W / n;
    let wire = `M0 1`, bulbs = "";
    for (let i = 0; i < n; i++) {
      const x0 = i * step, x1 = x0 + step, mx = x0 + step / 2;
      wire += ` Q${mx} 10 ${x1} 1`;
      if (mx < 90) continue; // keep the logo (and its hat) clear
      const c = cols[i % cols.length];
      bulbs += `<g class="xb" style="--c:${c};animation-delay:${(i * 0.37 % 2.4).toFixed(2)}s" transform="translate(${mx} 5)"><rect x="-2.2" y="0" width="4.4" height="3.4" rx="1" fill="#4a5560"/><ellipse cx="0" cy="8" rx="3.7" ry="5.4" fill="${c}"/><ellipse cx="-1.2" cy="6.4" rx="1" ry="1.8" fill="#fff" opacity=".55"/></g>`;
    }
    box.innerHTML = `<svg width="${W}" height="22" viewBox="0 0 ${W} 22"><path d="${wire}" fill="none" stroke="#2c363d" stroke-width="1.4"/>${bulbs}</svg>`;
  };
  draw(); let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(draw, 150); });
}

/* ---------- colour theme (preview: ?theme=emerald|violet|sunset, ?theme=off) ---------- */
const THEMES = ["emerald", "violet", "sunset"];
const SITE_THEME = "violet"; // the live default; empty = original look
(() => {
  const q = new URLSearchParams(location.search).get("theme");
  if (q === "off") localStorage.removeItem("ajfx_theme_preview");
  else if (THEMES.includes(q)) localStorage.setItem("ajfx_theme_preview", q);
  const t = (q === "off") ? "" : (localStorage.getItem("ajfx_theme_preview") || SITE_THEME);
  if (THEMES.includes(t)) document.documentElement.dataset.theme = t;
})();

/* ---------- top-left light + snowfall ---------- */
function addAtmosphere() {
  if (!document.querySelector(".corner-light")) document.body.insertAdjacentHTML("afterbegin", '<div class="corner-light" aria-hidden="true"></div>');
  if (document.getElementById("snow") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = document.createElement("canvas"); cv.id = "snow"; cv.setAttribute("aria-hidden", "true");
  document.body.prepend(cv);
  const ctx = cv.getContext("2d");
  let W, H, dpr, flakes = [];
  const make = (top) => ({ x: Math.random() * W, y: top ? -10 : Math.random() * H, r: 0.6 + Math.random() * 2.2,
    vy: 0.25 + Math.random() * 0.8, vx: -0.15 + Math.random() * 0.3, ph: Math.random() * 6.28, a: 0.35 + Math.random() * 0.55 });
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(XMAS ? Math.min(220, W * H / 6500) : Math.min(140, W * H / 11000));
    while (flakes.length < n) flakes.push(make(false));
    flakes.length = n;
  }
  size(); addEventListener("resize", size);
  function tick(t) {
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.y += f.vy; f.x += f.vx + Math.sin(t / 1400 + f.ph) * 0.25;
      if (f.y > H + 10 || f.x < -10 || f.x > W + 10) Object.assign(f, make(true));
      ctx.globalAlpha = f.a; ctx.fillStyle = "#e6fbff";
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* ---------- shared: dropdown menu + copy code + toast ---------- */
/* ---------- monthly $100K giveaway pop-up (public pages only) ---------- */
const GW_POP_KEY = "ajfx_gw_pop";
function gwMonth() { return new Date().toISOString().slice(0, 7); }
async function saveLead(email, src) {
  const month = gwMonth(), id = month + "_" + email;
  const cfg = window.AJ_FIREBASE;
  if (!cfg) { const k = "ajfx_demo_v1", d = JSON.parse(localStorage.getItem(k) || "{}"); d.leads ||= []; if (!d.leads.some(l => l.id === id)) d.leads.push({ id, email, month, src, at: Date.now() }); localStorage.setItem(k, JSON.stringify(d)); return; }
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents:commit?key=${cfg.apiKey}`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ writes: [{ update: { name: `projects/${cfg.projectId}/databases/(default)/documents/leads/${id}`, fields: { email: { stringValue: email }, month: { stringValue: month }, src: { stringValue: src } } },
      updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } }] }) });
  if (!r.ok && r.status !== 400 && r.status !== 409) throw new Error("Couldn't save. Please try again.");
}
function giveawayPopup() {
  if (document.body.classList.contains("acct-page") || /(admin|login|dashboard)\.html$/.test(location.pathname)) return;
  let st = {}; try { st = JSON.parse(localStorage.getItem(GW_POP_KEY) || "{}"); } catch {}
  if (st.entered === gwMonth() || (st.closed && Date.now() - st.closed < 3 * 864e5)) return;
  setTimeout(() => {
    if (document.querySelector(".gwp, .modal:not([hidden])") || document.body.dataset.busy) return; // never over a prize or while the wheel turns
    const w = document.createElement("div"); w.className = "gwp"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "Monthly giveaway");
    const mon = new Date().toLocaleString("en-US", { month: "long" });
    w.innerHTML = `<div class="gwp-card">
      <button class="gwp-x" aria-label="Close">×</button>
      <div class="gwp-art"><span class="gwp-badge">🎁 ${mon} giveaway</span><i>UP TO</i><b>$100K</b><small>FUNDED ACCOUNT</small></div>
      <div class="gwp-body" id="gwpBody">
        <h3>Win a <em>FREE</em> account up to <em>$100K</em></h3>
        <p>Every month one lucky trader wins a free prop firm challenge worth up to $100K. Enter your email to join the ${mon} draw. It's free.</p>
        <form id="gwpForm" novalidate><input type="email" id="gwpEmail" placeholder="you@email.com" autocomplete="email" required><button class="btn" type="submit">Enter the draw</button></form>
        <p class="gwp-msg" id="gwpMsg" role="status"></p>
        <p class="gwp-fine">One entry per email each month. Winner picked at random and emailed on the 1st. We'll only email you about giveaways and deals.</p>
        <button class="gwp-no" type="button">No thanks</button>
      </div></div>`;
    document.body.appendChild(w); requestAnimationFrame(() => w.classList.add("show"));
    const close = () => { w.classList.remove("show"); setTimeout(() => w.remove(), 250); if (!st.entered) { st.closed = Date.now(); localStorage.setItem(GW_POP_KEY, JSON.stringify(st)); } };
    w.querySelector(".gwp-x").onclick = close; w.querySelector(".gwp-no").onclick = close;
    w.addEventListener("click", e => { if (e.target === w) close(); });
    addEventListener("keydown", function k(e) { if (e.key === "Escape") { close(); removeEventListener("keydown", k); } });
    w.querySelector("#gwpForm").onsubmit = async e => {
      e.preventDefault();
      const em = w.querySelector("#gwpEmail").value.trim().toLowerCase(), msg = w.querySelector("#gwpMsg"), btn = e.target.querySelector("button");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) || em.length > 100) { msg.className = "gwp-msg err"; msg.textContent = "Please enter a valid email."; return; }
      btn.disabled = true; msg.className = "gwp-msg"; msg.textContent = "Saving…";
      try {
        await saveLead(em, location.pathname.split("/").pop() || "index.html");
        st = { entered: gwMonth() }; localStorage.setItem(GW_POP_KEY, JSON.stringify(st));
        w.querySelector("#gwpBody").innerHTML = `<h3>You're in! 🎉</h3><p>Your email is entered in the ${mon} draw for a <b>FREE account up to $100K</b>. We'll email the winner on the 1st.</p>
          <a class="btn full" href="spin.html">🎡 Spin the wheel for another prize</a><button class="gwp-no" type="button">Close</button>`;
        w.querySelector("#gwpBody .gwp-no").onclick = close;
      } catch (err) { msg.className = "gwp-msg err"; msg.textContent = err.message; btn.disabled = false; }
    };
  }, 4000);
}
function buildNav() {
  addAtmosphere();
  giveawayPopup();
  const nr = document.querySelector(".nav-r");
  if (nr && !nr.querySelector(".nav-discord"))
    nr.insertAdjacentHTML("afterbegin", `<a class="nav-link nav-discord" href="${DISCORD.url}" target="_blank" rel="noopener">${DISCORD.icon}Discord</a>`);
  if (!document.querySelector(".annc")) {
    const bar = document.createElement("div");
    bar.className = "annc";
    bar.innerHTML = `<span>${XMAS ? "🎄 MERRY CHRISTMAS! " : ""}UP TO 75% OFF PROP FIRM CHALLENGES WITH MY CODE</span><span class="sl">/</span><button data-copycode>USE CODE: <b>${CODE}</b></button>`;
    document.body.prepend(bar);
  }
  addXmas();
  if (typeof AJ !== "undefined") AJ.paintNav();
  const menu = document.getElementById("firmMenu");
  if (menu) menu.innerHTML = FIRMS.map(f => `
    <a href="${firmUrl(f)}">
      <span class="mi">${logoTag(f, "", true)}</span>
      <span><b>${f.name}</b><small>Up to ${firmMaxPoints(f).toLocaleString("en-IN")} pts</small></span>
    </a>`).join("") + `<a href="tools.html" class="dd-tools"><span class="mi">🧰</span><span><b>Trading tools</b><small>Free calculators</small></span></a><a href="compare.html" class="dd-tools"><span class="mi">⚖️</span><span><b>Compare plans</b><small>Any firms, side by side</small></span></a><a href="guides.html" class="dd-tools"><span class="mi">📘</span><span><b>Payout guides</b><small>Free PDF for every firm</small></span></a><a href="spin.html" class="dd-tools"><span class="mi">🎡</span><span><b>Spin & Win</b><small>Win a free account up to $100K</small></span></a>`;
  const nv = document.querySelector(".topnav .nav");
  if (nv && !nv.querySelector(".nav-spin")) { const t = nv.querySelector('a[href="tools.html"]'); const a2 = document.createElement("a"); a2.href = "spin.html"; a2.className = "nav-spin" + (/spin\.html$/.test(location.pathname) ? " on" : ""); a2.textContent = "🎡 Spin & Win"; t ? t.after(a2) : nv.appendChild(a2); }
  const dd = document.querySelector(".dd");
  if (dd) {
    dd.querySelector(".dd-btn").addEventListener("click", e => { e.stopPropagation(); dd.classList.toggle("open"); });
    document.addEventListener("click", () => dd.classList.remove("open"));
  }
}
/* Buy buttons: affiliate link if set, otherwise the firm's official site.
   Clicking any Buy button also copies code AJFX so buyers can paste it at checkout. */
function buyUrl(f) { return f.link && f.link !== "#" ? f.link : f.home; }
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("a.buy");
  if (!a) return;
  if (navigator.clipboard) navigator.clipboard.writeText(CODE).catch(() => {});
  const t = document.getElementById("toast");
  if (t) { t.innerHTML = `Code <b>${CODE}</b> copied ✓ Paste it at checkout`; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => { t.classList.remove("show"); t.innerHTML = `Code <b>${CODE}</b> copied ✓`; }, 2600); }
});
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-copycode]")) copyCode(); });
function copyCode() {
  const done = () => {
    const t = document.getElementById("toast");
    t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 1700);
  };
  if (navigator.clipboard) navigator.clipboard.writeText(CODE).then(done, done); else done();
}
function initFx() {
  document.querySelectorAll(".spot").forEach(c => c.addEventListener("pointermove", e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", (e.clientX - r.left) + "px");
    c.style.setProperty("--my", (e.clientY - r.top) + "px");
  }));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: .08 });
  document.querySelectorAll(".rv").forEach((el, i) => { el.style.transitionDelay = (Math.min(i, 8) * 60) + "ms"; io.observe(el); });
  const y = document.getElementById("yr"); if (y) y.textContent = new Date().getFullYear();
}
