/* AJFX rewards admin panel (admin.html). In its own file because the admin page doesn't allow scripts inside the page. */
  buildNav(); buildFooter(); initFx();
  document.getElementById("demoNote").innerHTML = AJ.LIVE ? "" : `<div class="demo-note"><b>Demo mode</b> Anyone can open this page in demo mode. Once Firebase is connected, only admin accounts can.</div>`;
  const $ = id => document.getElementById(id);
  let C = [], R = [], U = [], F = [], J = [], G = [], tab = "claims", q = "", sort = "new", openUid = null, showNewGw = false;
  const lbl = payoutName;
  const of = (a, uid) => a.filter(x => x.uid === uid);
  const balOf = uid => AJ.totals(of(C, uid), of(R, uid), of(F, uid), of(J, uid));
  const newest = a => [...a].sort((x, y) => (y.created || 0) - (x.created || 0));
  const isInr = m => payoutInr(m) || m === "upi";
  /* Points and payout amounts are worked out here. The numbers the member's browser sent are only compared, never used. */
  const firmOfClaim = c => FIRMS.find(f => f.id === c.firm);
  const rightPoints = c => pts(+c.amount || 0, firmOfClaim(c));
  const dueInr = r => Math.round((+r.points || 0) * POINT_INR), dueUsd = r => Math.round((+r.points || 0) * POINT_USD * 100) / 100;
  const due = r => isInr(r.method) ? fmtINR(dueInr(r)) : fmtUSD(dueUsd(r));
  const wrongSum = r => Math.abs(+r.inr - dueInr(r)) > 0.5 || !(Math.abs(+r.usd - dueUsd(r)) < 0.011);
  const sameOrder = c => sameOrderAs(c, C);
  /* What the admin has typed on a waiting receipt (amount, points, referrer points), kept while the list repaints. */
  const edits = {};
  const draftOf = c => { const d = edits[c.id] || {}, amt = d.amt ?? String(+c.amount || 0), rp = d.pts ?? String(pts(+amt || 0, firmOfClaim(c))); return { amt, pts: rp, ref: d.ref ?? String(refPointsFor(rp)), force: !!d.force }; };
  const highNote = (c, usd) => { const p = amountTooHigh(firmOfClaim(c), c.challenge, usd); return p ? `${fmtUSD(usd)} looks too high, maybe rupees. ${c.challenge} is ${fmtUSD(p.code)} with code AJFX. Check the receipt and correct the amount.` : ""; };
  /* Extra points won on the wheel (1-100%): used once, on the member's first receipt sent after that spin. */
  const boostFor = c => (spinList || []).filter(x => x.boost && !x.credited && x.uid === c.uid && x.at < (c.created || 0)).sort((a, b) => a.at - b.at)[0] || null;
  const boostPts = (p, x) => x && p > 0 ? Math.max(1, Math.round(p * x.boost / 100)) : 0;
  /* Timed email offer: extra points on accounts of one firm bought before the timer ended. The receipt may come up to a week later. */
  const OFFER = { firm: "nextlevelfunded", pct: 12, from: Date.parse("2026-12-27T21:47:00+05:30"), to: Date.parse("2026-12-28T10:10:00+05:30"), late: 7 * 864e5, why: "Next Level Funded offer: 12% extra points" };
  const offerFor = c => c.firm === OFFER.firm && c.created >= OFFER.from && c.created <= OFFER.to + OFFER.late;
  const offerOn = c => offerFor(c) && ((edits[c.id] || {}).offer ?? c.created <= OFFER.to);
  const offerPts = (c, p) => offerOn(c) && p > 0 ? Math.round(p * OFFER.pct / 100) : 0;
  const overdrawn = r => { const b = balOf(r.uid); return b.earned - b.spent < 0; };
  const codeOwner = code => code ? U.find(u => refCodeOf(u.uid) === code) || U.find(u => (u.codes || []).includes(String(code).toUpperCase())) || null : null;
  /* Who gets the 10% for this receipt: typed code, else link opened in the last 15 days, else whoever invited them under the old rules. */
  function creditFor(c) {
    const o = codeOwner(c.refCode);
    if (o && o.uid !== c.uid) return { u: o, how: c.refVia === "code" ? `Coupon code <b>${esc(c.refCode)}</b> used · it belongs to` : `Opened a link in the last ${REF_DAYS} days · it belongs to` };
    const r = referrerOf(c.uid); return r ? { u: r, how: "Joined through an older invite from" } : null;
  }
  const invitedBy = u => new Set([...U.filter(x => x.referredBy && x.referredBy === refCodeOf(u.uid)).map(x => x.uid), ...C.filter(c => c.refCode && c.status !== "rejected" && (codeOwner(c.refCode) || {}).uid === u.uid).map(c => c.uid)].filter(x => x !== u.uid)).size;
  function referrerOf(uid) {
    const me = U.find(u => u.uid === uid), code = me && me.referredBy;
    if (!code || refCodeOf(uid) === code) return null;
    return U.find(u => refCodeOf(u.uid) === code) || null;
  }
  // every member: from profiles, plus anyone who only shows up in receipts
  function members() {
    const m = new Map(U.map(u => [u.uid, { ...u }]));
    C.forEach(c => { if (!m.has(c.uid)) m.set(c.uid, { uid: c.uid, name: c.name, email: c.email }); });
    return [...m.values()].map(u => { const b = balOf(u.uid), acc = of(C, u.uid).filter(c => c.status !== "rejected");
      const firstSeen = u.joined || Math.min(...[...of(C, u.uid), ...of(R, u.uid)].map(x => x.created || Infinity));
      return { ...u, b, accounts: acc.length, spent: acc.reduce((a, c) => a + (+c.amount || 0), 0), refBy: referrerOf(u.uid), invited: invitedBy(u), seen: isFinite(firstSeen) ? firstSeen : null }; });
  }
  function exportCsv() {
    const cell = v => { let t = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    const day = ms => ms ? new Date(ms).toISOString().slice(0, 10) : "";
    const seen = new Set(), rows = [];
    members().sort((a, b) => (b.seen || 0) - (a.seen || 0)).forEach(m => {
      const e = (m.email || "").trim().toLowerCase(); if (!e || seen.has(e)) return; seen.add(e);
      rows.push([e, m.name || "", day(m.seen), m.accounts, Math.round(m.spent * 100) / 100, m.b ? m.b.available : "", m.phone || ""]);
    });
    const csv = "\ufeff" + [["email", "name", "joined", "accounts_bought", "total_spent_usd", "points", "phone"], ...rows].map(r => r.map(cell).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `ajfx-members-${new Date().toLocaleDateString("en-CA")}.csv`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    $("mExport").textContent = `✓ Exported ${rows.length} emails`; setTimeout(() => { const b = $("mExport"); if (b) b.textContent = "⬇ Export emails (CSV)"; }, 2500);
  }
  const gwLabel = { upcoming: "Upcoming", live: "Live", closed: "Ready to draw", ended: "Winners drawn" };
  const gwChip = st => `<span class="chip gw-${st}">${gwLabel[st]}</span>`;
  const dtl = ms => new Date(ms).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const toLocalInput = ms => { const d = new Date(ms - new Date(ms).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };

  function paint() {
    const pc = C.filter(c => c.status === "pending"), pr = R.filter(r => r.status === "pending"), M = members();
    $("aPendC").textContent = pc.length; $("aPendR").textContent = pr.length;
    const inr = pr.filter(r => isInr(r.method)).reduce((a, r) => a + dueInr(r), 0), usd = pr.filter(r => !isInr(r.method)).reduce((a, r) => a + dueUsd(r), 0);
    $("aPendRv").textContent = pr.length ? `${fmtINR(inr)}${usd ? " + " + fmtUSD(usd) : ""}` : "nothing to send";
    $("aUsers").textContent = M.length;
    const wk = Date.now() - 7 * 864e5; $("aUsersNew").textContent = `${M.filter(m => m.seen && m.seen > wk).length} new this week`;
    const given = M.reduce((a, m) => a + m.b.earned, 0), owed = M.reduce((a, m) => a + m.b.available, 0);
    $("aGiven").textContent = given.toLocaleString("en-IN"); $("aOwed").textContent = `${owed.toLocaleString("en-IN")} pts unspent (${fmtINR(owed * POINT_INR)})`;
    const live = G.filter(g => AJ.gwState(g) === "live"); $("aGive").textContent = live.length;
    $("aGiveV").textContent = live.length ? `ends ${dtl(Math.min(...live.map(g => g.end)))}` : G.filter(g => AJ.gwState(g) === "closed").length ? "one is ready to draw" : "start one anytime";
    $("tC").textContent = pc.length; $("tR").textContent = pr.length; $("tM").textContent = M.length; $("tG").textContent = G.length;
    $("adTools").innerHTML = tab === "members"
      ? `<div class="ad-tools"><input id="mSearch" placeholder="Search name, email or phone" value="${esc(q)}"><select id="mSort"><option value="new">Newest first</option><option value="pts">Most points</option><option value="acc">Most accounts</option><option value="spent">Most spent</option></select><button class="btn sm" id="mExport" title="Download every member's email as a CSV file">⬇ Export emails (CSV)</button></div>`
      : tab === "bio" ? `<div class="ad-tools"><select id="bioRange">${[[1, "Today"], [7, "Last 7 days"], [30, "Last 30 days"], [90, "Last 90 days"]].map(([d, l]) => `<option value="${d}"${d === bioDays ? " selected" : ""}>${l}</option>`).join("")}</select><button class="btn ghost sm" id="bioRefresh">↻ Refresh</button><span class="fine">bio.anuragjat.com · anonymous (no names or emails) · times in your timezone</span></div>`
      : tab === "gives" ? `<div class="ad-tools"><button class="btn sm" id="gwNewBtn">${showNewGw ? "Close" : "+ New giveaway"}</button><span class="fine">Every challenge bought with code AJFX (receipt approved) during the giveaway = 1 entry.</span></div>${showNewGw ? gwForm() : ""}` : "";
    if (tab === "members") { $("mSort").value = sort; $("mSearch").oninput = e => { q = e.target.value; const pos = e.target.selectionStart; paintBody(); }; $("mSort").onchange = e => { sort = e.target.value; paintBody(); }; $("mExport").onclick = exportCsv; }
    if (tab === "bio") { $("bioRange").onchange = e => { bioDays = +e.target.value; loadBio(); }; $("bioRefresh").onclick = loadBio; }
    if (tab === "gives") { $("gwNewBtn").onclick = () => { showNewGw = !showNewGw; paint(); }; if (showNewGw) bindGwForm(); }
    paintBody();
    if (openUid) paintMember();
  }

  function paintBody() {
    $("adBody").hidden = tab === "support"; $("spAdmin").hidden = tab !== "support";
    if (tab === "support") return paintSupport();
    const pc = C.filter(c => c.status === "pending"), pr = R.filter(r => r.status === "pending");
    let h = "";
    if (tab === "claims") {
      h = pc.length ? newest(pc).map(c => { const cr = creditFor(c), ref = cr && cr.u, rp = rightPoints(c), dup = sameOrder(c), done = dup.find(x => x.status === "approved"), d = draftOf(c), high = highNote(c, +d.amt || 0), bo = boostFor(c); return `
        <div class="arow" data-id="${esc(c.id)}">
          <div class="who"><b class="mlink" data-uid="${esc(c.uid)}">${esc(c.name)}</b><small>${esc(c.email)}</small><small>${fmtDate(c.created)}</small></div>
          <div class="what"><b>${esc((firmOfClaim(c) || {}).name || c.firmName || c.firm)}</b><small>${esc(c.challenge)}</small><small>Order #${esc(String(c.order).replace(/^#+/, ""))} · member entered ${fmtUSD(c.amount)}</small>${c.instagram ? `<small>IG ${esc(c.instagram)}</small>` : ""}
            ${(+c.estPoints || 0) > rp ? `<small class="warn">⚠ The form asked for ${(+c.estPoints).toLocaleString("en-IN")} points. ${fmtUSD(c.amount)} is worth ${rp.toLocaleString("en-IN")}.</small>` : ""}
            <small class="warn amt-note"${high ? "" : " hidden"}>⚠ <span>${esc(high)}</span></small>
            ${dup.length ? `<small class="warn">⚠ Order #${esc(String(c.order).replace(/^#+/, ""))} was already ${done ? "approved for" : "sent by"} ${esc([...new Set((done ? [done] : dup).map(x => x.name || x.email))].join(", "))}${done ? ` on ${fmtDate(done.reviewed || done.created)} (${fmtUSD(done.amount)}, ${done.points} pts). Reject this one.` : ". Approve only one of them."}</small>` : ""}</div>
          <button class="btn ghost sm view-rc">View receipt</button>
          <div class="act"><label title="Correct this if the member typed it wrong">Paid $<input type="number" min="0.01" step="0.01" class="pts-in amt-in" value="${esc(d.amt)}"></label><label>Points<input type="number" min="0" step="1" class="pts-in" value="${esc(d.pts)}"></label>
            ${ref ? `<label title="10% of this member's points, for the member who referred them">Referrer<input type="number" min="0" step="1" class="pts-in ref-in" value="${esc(d.ref)}"></label>` : ""}
            ${done && !d.force ? `<button class="btn sm" disabled title="This order is already approved">Already approved</button>` : `<button class="btn sm ok-c">Approve</button>`}<button class="btn ghost sm no-c">Reject</button></div>
          ${done && !d.force ? `<div class="dup-note">Bought two accounts in one order, or is it a different order? <button type="button" class="linkbtn force-c">Unlock approval</button></div>` : ""}
          ${bo ? `<div class="ref-note">Won <b>${bo.boost}% extra points</b> on the wheel · <span class="boost-calc">${boostPts(+d.pts, bo)}</span> pts more are added when you approve</div>` : ""}
          ${offerFor(c) ? `<label class="ref-note offer-note"><input type="checkbox" class="offer-in"${offerOn(c) ? " checked" : ""}> <span><b>${OFFER.pct}% offer</b> · bought before ${new Date(OFFER.to).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}? <span class="offer-calc">${offerPts(c, +d.pts)}</span> pts more are added when you approve</span></label>` : ""}
          ${ref ? `<div class="ref-note">${cr.how} <b>${esc(ref.name)}</b> (${esc(ref.email)}) · they get 10% of the points (<span class="ref-calc">${esc(d.ref)}</span> pts) when you approve</div>` : ""}
        </div>`; }).join("") : `<div class="empty"><b>All caught up</b><span>No receipts waiting.</span></div>`;
      if (spinErr && pc.length) h = `<small class="warn">⚠ Couldn't check who won extra points on the wheel (${esc(spinErr)}). Refresh before approving.</small>` + h;
    } else if (tab === "reds") {
      h = pr.length ? newest(pr).map(r => { const b = balOf(r.uid), over = overdrawn(r); return `
        <div class="arow" data-id="${esc(r.id)}">
          <div class="who"><b class="mlink" data-uid="${esc(r.uid)}">${esc(r.name)}</b><small>${esc(r.email)}</small><small>${fmtDate(r.created)}</small></div>
          <div class="what"><b>${due(r)} <span class="muted">for ${+r.points || 0} pts</span></b>
            ${wrongSum(r) ? `<small class="warn">⚠ The request had a different amount in it (${isInr(r.method) ? fmtINR(r.inr) : fmtUSD(r.usd)}). Pay only ${due(r)}.</small>` : ""}
            <small>${esc(lbl(r.method))}: <code class="addr">${esc(r.address)}</code> <button class="linkbtn cp" data-v="${esc(r.address)}">Copy</button></small>
            <small class="${over ? "warn" : ""}">${over ? "⚠ More than this member has earned" : `Member balance OK · ${b.earned} earned`}</small></div>
          <div class="act"><button class="btn sm ok-r">Mark paid</button><button class="btn ghost sm no-r">Reject</button></div>
        </div>`; }).join("") : `<div class="empty"><b>No payouts waiting</b><span>New requests show up here instantly.</span></div>`;
    } else if (tab === "members") {
      const t = q.trim().toLowerCase();
      let M = members().filter(m => !t || (m.name || "").toLowerCase().includes(t) || (m.email || "").toLowerCase().includes(t) || (/\d{3}/.test(t) && (m.phone || "").includes(t.replace(/\D/g, ""))));
      const key = { new: m => m.seen || 0, pts: m => m.b.available, acc: m => m.accounts, spent: m => m.spent }[sort];
      M.sort((a, b) => key(b) - key(a));
      h = M.length ? `<div class="tbl mtbl"><div class="tr th"><span>Member</span><span>Joined</span><span>Accounts</span><span>Points</span><span>Referrals</span><span></span></div>${M.map(m => `
        <div class="tr"><span class="mwho">${avatarHtml(m, "av", "i")}<span><b>${esc(m.name || "—")}</b><small>${esc(m.email || "")}</small></span></span>
        <span>${m.seen ? fmtDate(m.seen) : "—"}</span>
        <span><b>${m.accounts}</b><small>${fmtUSD(m.spent)} spent</small></span>
        <span><b class="tpts">${m.b.available}</b><small>${m.b.earned} earned · ${m.b.spent} redeemed</small></span>
        <span><small>${m.refBy ? "By " + esc(m.refBy.name) : "—"}</small><small>${m.invited ? m.invited + " invited" : ""}</small></span>
        <span><button class="btn ghost sm mlink" data-uid="${esc(m.uid)}">Manage</button></span></div>`).join("")}</div>`
        : `<div class="empty"><b>${q ? "No match" : "No members yet"}</b><span>${q ? "Try another name or email." : "People who sign up show here."}</span></div>`;
    } else if (tab === "leads") {
      if (leadList === null) h = `<div class="empty"><b>Loading emails…</b></div>`;
      else if (leadErr) h = `<div class="empty"><b>Couldn't load emails</b><span>${esc(leadErr)}</span></div>`;
      else {
        const months = [...new Set(leadList.map(l => l.month))].sort().reverse();
        if (!leadMonth || (leadMonth !== "all" && !months.includes(leadMonth))) leadMonth = months[0] || "all";
        const rowsL = leadMonth === "all" ? leadList : leadList.filter(l => l.month === leadMonth);
        const uniq = new Set(leadList.map(l => l.email)).size;
        h = `<div class="lead-bar"><div class="pp-tot"><span>${leadMonth === "all" ? "All giveaway entries" : "Entries for " + monthName(leadMonth)}</span><strong>${rowsL.length.toLocaleString("en-IN")}</strong><small>${uniq.toLocaleString("en-IN")} different emails in total</small></div>
          <div class="lead-act"><select id="leadMonth">${months.map(m => `<option value="${esc(m)}"${m === leadMonth ? " selected" : ""}>${esc(monthName(m))}</option>`).join("")}<option value="all"${leadMonth === "all" ? " selected" : ""}>All months</option></select>
          <button class="btn sm" id="leadPick" type="button"${rowsL.length && leadMonth !== "all" ? "" : " disabled"}>🎲 Pick a random winner</button>
          <button class="btn ghost sm" id="leadCopy" type="button">Copy emails</button><button class="btn ghost sm" id="leadCsv" type="button">Download CSV</button></div></div>
          ${leadWin ? `<div class="lead-win">🏆 Winner for ${monthName(leadWin.month)}: <b>${esc(leadWin.email)}</b> <small>picked at random from ${leadWin.of} entries</small></div>` : ""}
          ${rowsL.length ? `<div class="tbl"><div class="tr th lead-row"><span>Email</span><span>Month</span><span>Entered on</span><span>From page</span></div>
          ${rowsL.map(l => `<div class="tr lead-row"><span><b>${esc(l.email)}</b></span><span>${monthName(l.month)}</span><span>${fmtDate(l.at)}</span><span><small>${esc(l.src || "")}</small></span></div>`).join("")}</div>`
          : `<div class="empty"><b>No emails yet</b><span>Emails people enter in the "Win a FREE $100K account" pop-up show here.</span></div>`}`;
      }
    } else if (tab === "spins") {
      if (spinList === null) h = `<div class="empty"><b>Loading spins…</b></div>`;
      else if (spinErr) h = `<div class="empty"><b>Couldn't load spins</b><span>${esc(spinErr)}</span></div>`;
      else {
        const jp = spinList.filter(x => x.kind.startsWith("acct")), owe = spinList.filter(x => x.points && !x.credited);
        h = `<div class="spin-sum"><div class="pp-tot"><span>Total spins</span><strong>${spinList.length.toLocaleString("en-IN")}</strong><small>1 per account bought</small></div>
          <div class="pp-tot"><span>Jackpots won</span><strong>${jp.length}</strong><small>${jp.filter(x => !x.credited).length} not handed out yet</small></div>
          <div class="pp-tot"><span>Points to add</span><strong>${owe.reduce((a, x) => a + x.points, 0).toLocaleString("en-IN")}</strong><small>${owe.length} members waiting</small></div></div>
          ${owe.length ? `<div class="lead-act" style="margin:4px 0 14px"><button class="btn sm" id="spinCreditAll" type="button">Add all ${owe.length} points prizes</button></div>` : ""}
          ${spinList.length ? `<div class="tbl"><div class="tr th spin-row"><span>Member</span><span>Prize</span><span>Spun on</span><span>Status</span><span></span></div>
          ${spinList.map(x => `<div class="tr spin-row${x.kind.startsWith("acct") ? " jp" : ""}"><span><b>${esc(x.name || "Member")}</b><small>${esc(x.email)}</small></span>
            <span>${x.kind.startsWith("acct") ? "🏆 " : x.points ? "⭐ " : "🎁 "}${esc(x.kind === "offer" ? "Deal: " + (((FIRMS.find(f => f.id === x.firm) || {}).name || x.firm) + (x.boost ? ` + ${x.boost}% extra points` : "")) : x.label)}</span><span>${fmtDate(x.at)}</span>
            <span>${x.boost ? (x.credited ? `<span class="chip st-approved">Used</span>` : `<small>Added with their next receipt</small>`) : x.kind === "offer" ? `<small>Nothing to do</small>` : x.credited ? `<span class="chip st-approved">Done</span>` : `<span class="chip st-pending">${x.points ? "Add points" : "Give account"}</span>`}</span>
            <span>${!x.credited && x.kind !== "offer" ? `<button class="btn ghost sm" data-spc="${esc(x.key)}" type="button">${x.points ? "Add " + x.points + " pts" : "Mark given"}</button>` : ""}</span></div>`).join("")}</div>`
          : `<div class="empty"><b>No spins yet</b><span>When members spin the wheel on the Spin & Win page, every result shows here.</span></div>`}`;
      }
    } else if (tab === "pp") {
      h = ppList === null ? `<div class="empty"><b>Loading prop firm payouts…</b></div>` : ppErr ? `<div class="empty"><b>Couldn't load payouts</b><span>${esc(ppErr)}</span></div>`
        : ppList.length ? (() => {
          const st = p => p.status || "pending", order = { pending: 0, approved: 1, rejected: 2 };
          const shown = ppList.filter(p => ppFilter === "all" || st(p) === ppFilter).sort((a, b) => order[st(a)] - order[st(b)] || b.created - a.created);
          const n = k => ppList.filter(p => st(p) === k).length, ok = ppList.filter(p => st(p) === "approved");
          return `<div class="lead-bar"><div class="pp-tot"><span>Verified prop firm payouts</span><strong>${fmtUSD(Object.values(ok.reduce((m, p) => ((m[p.uid] ||= []).push(p), m), {})).reduce((a, ps) => a + payoutTotals(ps).total, 0))}</strong><small>${ok.length} approved</small></div>
            <div class="seg pp-filt">${[["pending", "To review"], ["approved", "Approved"], ["rejected", "Rejected"], ["all", "All"]].map(([k, l]) => `<button type="button" data-ppf="${k}" class="${ppFilter === k ? "on" : ""}">${l} <em>${k === "all" ? ppList.length : n(k)}</em></button>`).join("")}</div></div>
          ${shown.length ? `<div class="pp-grid">${shown.map(p => `<div class="pp-card pp-${st(p)}"><a href="#" class="pp-img" data-ppv="${esc(p.id)}"><img src="${esc(p.img)}" alt="" loading="lazy"></a>
            <div class="pp-meta"><b>${esc(p.name || "Member")}</b><small>${esc(p.email || "")}</small>
            ${ppEdit === p.id ? ppEditForm(p) : `<span class="pp-firm">${firmMark(p)}<b>${esc(p.firmName)}</b><button class="linkbtn" type="button" data-ppe="${esc(p.id)}">Edit</button></span>${ppLogoLine(p)}${p.kind === "lifetime" ? `<span class="pp-kind">Lifetime total</span>` : ""}<strong>${fmtUSD(p.amount)}</strong>
            <small>Paid ${fmtDate(Date.parse(p.paidOn))} · added ${fmtDate(p.created)}</small>`}
            <div class="pp-rev">${st(p) === "pending" ? `<button class="btn sm" type="button" data-ppa="${esc(p.id)}">Approve</button><button class="btn ghost sm" type="button" data-ppr="${esc(p.id)}">Reject</button>`
              : `${statusChip(st(p))}<button class="linkbtn" type="button" data-${st(p) === "approved" ? "ppr" : "ppa"}="${esc(p.id)}">${st(p) === "approved" ? "Undo approval" : "Approve instead"}</button>`}</div>
            <button class="linkbtn" type="button" data-ppd="${esc(p.id)}">Delete</button></div></div>`).join("")}</div>`
            : `<div class="empty"><b>${ppFilter === "pending" ? "All caught up" : "Nothing here"}</b><span>${ppFilter === "pending" ? "No payouts waiting for review." : ""}</span></div>`}`; })()
        : `<div class="empty"><b>No prop firm payouts yet</b><span>When members add their prop firm payouts on their dashboard, they show here.</span></div>`;
    } else if (tab === "bio") {
      h = bioEv === null ? `<div class="empty"><b>Loading bio stats…</b></div>` : bioErr ? `<div class="empty"><b>Couldn't load bio stats</b><span>${esc(bioErr)}</span></div>` : bioStatsHtml(bioEv, bioDays);
    } else if (tab === "gives") {
      h = G.length ? newest(G).map(gwCard).join("") : `<div class="empty"><b>No giveaways yet</b><span>Create one: pick a prize and dates. Everyone who buys a challenge with code AJFX in that time gets an entry, and you draw the winners here.</span></div>`;
    } else {
      const nm = uid => U.find(u => u.uid === uid) || {};
      const done = newest([...C.filter(c => c.status !== "pending").map(c => ({ ...c, k: "Receipt" })), ...R.filter(r => r.status !== "pending").map(r => ({ ...r, k: "Payout" })),
        ...F.map(f => ({ ...f, k: "Referral", status: "approved", name: nm(f.uid).name || "Member", email: nm(f.uid).email || "", firmName: `from ${f.fromName || "a friend"} · ${f.firmName || f.firm}` })),
        ...J.map(a => ({ ...a, k: "Bonus", status: "approved", name: nm(a.uid).name || "Member", email: nm(a.uid).email || "", firmName: a.reason }))]).slice(0, 120);
      h = done.length ? `<div class="tbl"><div class="tr th"><span>Date</span><span>Member</span><span>Type</span><span>Points</span><span>Status</span></div>${done.map(x => `
        <div class="tr"><span>${fmtDate(x.reviewed || x.created)}</span><span><b>${esc(x.name)}</b><small>${esc(x.email)}</small></span><span>${x.k}<small>${x.k === "Payout" ? esc(lbl(x.method)) : esc(x.firmName || x.firm)}</small></span>
        <span class="tpts">${x.k === "Payout" ? "−" + x.points : x.k === "Bonus" ? (x.points > 0 ? "+" : "") + x.points : (x.status === "approved" ? "+" + x.points : "—")}</span><span>${statusChip(x.status)}</span></div>`).join("")}</div>` : `<div class="empty"><b>Nothing yet</b></div>`;
    }
    $("adBody").innerHTML = h;
  }

  /* ---------- member panel ---------- */
  function memberDetails(m) { // what the member filled in on their profile page
    const adr = [m.address, m.city, m.state, m.pin, m.country].filter(Boolean).join(", "), link = (u, t) => `<a href="${u}${encodeURIComponent(t)}" target="_blank" rel="noopener">@${esc(t)}</a>`;
    const L = [["Instagram", m.instagram && link("https://instagram.com/", m.instagram)], ["Telegram", m.telegram && link("https://t.me/", m.telegram)], ["Address", esc(adr)], ["About", esc(m.about)]].filter(x => x[1]);
    return L.length ? `<div class="mb-det">${L.map(([k, v]) => `<div><small>${k}</small><span>${v}</span></div>`).join("")}</div>` : "";
  }
  function paintMember() {
    const m = members().find(x => x.uid === openUid); if (!m) return;
    const acts = newest([].concat(
      of(C, m.uid).map(c => ({ t: c.created, k: "Receipt", d: `${c.firmName || c.firm} · ${c.challenge} · ${fmtUSD(c.amount)}`, p: c.status === "approved" ? "+" + c.points : "—", s: c.status })),
      of(R, m.uid).map(r => ({ t: r.created, k: "Payout", d: `${lbl(r.method)} · ${isInr(r.method) ? fmtINR(r.inr) : fmtUSD(r.usd)}`, p: "−" + r.points, s: r.status })),
      of(F, m.uid).map(f => ({ t: f.created, k: "Referral", d: `from ${f.fromName || "a friend"} · ${f.firmName || f.firm}`, p: "+" + f.points, s: "approved" })),
      of(J, m.uid).map(a => ({ t: a.created, k: "Bonus", d: a.reason, p: (a.points > 0 ? "+" : "") + a.points, s: "approved" })),
    ).map(x => ({ ...x, created: x.t })));
    const keep = $("mbPts") ? { p: $("mbPts").value, r: $("mbWhy").value } : { p: "", r: "" };
    $("mbView").innerHTML = `
      <div class="mb-head">${avatarHtml(m, "av big", "i")}<div><h3>${esc(m.name || "—")}</h3><small>${esc(m.email || "")}${m.phone ? " · " + esc(m.phone) : ""}${m.seen ? " · joined " + fmtDate(m.seen) : ""}${m.refBy ? " · referred by " + esc(m.refBy.name) : ""}</small></div></div>
      ${memberDetails(m)}
      <div class="mb-stats">
        <div><small>Available</small><b class="acc">${m.b.available}</b><small>${fmtINR(m.b.available * POINT_INR)}</small></div>
        <div><small>Earned</small><b>${m.b.earned}</b><small>${m.b.own} buys · ${m.b.ref} refs · ${m.b.bonus} bonus</small></div>
        <div><small>Accounts</small><b>${m.accounts}</b><small>${fmtUSD(m.spent)} spent</small></div>
        <div><small>Invited</small><b>${m.invited}</b><small>code ${esc((m.codes || []).join(", ") || refCodeOf(m.uid))}</small></div>
      </div>
      <div class="mb-adjust">
        <b>Give or remove points</b>
        <div class="quick">${[10, 25, 50, 100].map(n => `<button type="button" class="qp" data-n="${n}">+${n}</button>`).join("")}<button type="button" class="qp neg" data-n="-10">−10</button></div>
        <div class="row"><input id="mbPts" type="number" step="1" placeholder="Points (−10 removes)" value="${esc(keep.p)}"><input id="mbWhy" placeholder="Reason, e.g. Giveaway winner" maxlength="140" value="${esc(keep.r)}"><button class="btn sm" id="mbGo">Apply</button></div>
        <p class="formmsg ${mbNote.cls}" id="mbMsg">${esc(mbNote.t)}</p>
      </div>
      ${memberPayouts(m)}
      <h4 class="mb-h">Activity</h4>
      ${acts.length ? `<div class="mb-acts">${acts.map(a => `<div><span>${fmtDate(a.t)}</span><span><b>${a.k}</b><small>${esc(a.d)}</small></span><span class="tpts">${a.p}</span><span>${statusChip(a.s)}</span></div>`).join("")}</div>` : `<p class="fine">No activity yet.</p>`}`;
    $("mbView").querySelectorAll("[data-mbv]").forEach(a => a.onclick = e => { e.preventDefault(); const p = mbPP.find(x => x.id === a.dataset.mbv); if (p) openImage(p.img, p.firmName + " payout"); });
    $("mbView").querySelectorAll(".qp").forEach(b => b.onclick = () => { $("mbPts").value = b.dataset.n; if (!$("mbWhy").value) $("mbWhy").value = +b.dataset.n > 0 ? "Bonus from Anurag" : "Correction"; $("mbWhy").focus(); });
    $("mbGo").onclick = async () => {
      const n = Math.trunc(+$("mbPts").value), msg = $("mbMsg");
      if (n < 0 && -n > m.b.available && !confirm(`This takes the member below 0 available points (${m.b.available} now). Continue?`)) return;
      $("mbGo").disabled = true; msg.className = "formmsg"; msg.textContent = "Saving…";
      try { const why = $("mbWhy").value; $("mbPts").value = ""; $("mbWhy").value = ""; mbNote = { cls: "ok", t: `${n > 0 ? "Added" : "Removed"} ${Math.abs(n)} points ✓ The member sees it now.` }; await AJ.adjust(m.uid, n, why); }
      catch (e) { mbNote = { cls: "err", t: e.message }; }
      paintMember();
    };
  }
  let mbNote = { cls: "", t: "" }, mbPP = null, mbPPErr = "";
  /* ---------- support chats (stored by the AJFX worker) ---------- */
  let spList = null, spErr = "", spFilter = "open", spQ = "", spOpen = null, spThread = null;
  async function loadSupport() {
    try { spList = (await AJSupport.call("list", {}, true)).tickets; spErr = ""; } catch (e) { spErr = e.message; if (!spList) spList = []; }
    const n = spList.filter(t => t.unread_admin).length; $("tS").hidden = !n; $("tS").textContent = n;
    if (tab === "support") paintSupport(true);
  }
  function paintSupport(listOnly) {
    const el = $("spAdmin");
    if (!el.firstChild) el.innerHTML = `<div class="spa-side"><div class="spa-tools"><input id="spQ" placeholder="Search name, email or topic"><div class="seg spa-filt"></div></div><div class="spa-list"></div></div><div class="spa-main"><div class="empty"><b>Pick a chat</b><span>Chats from the support button show here. New ones are emailed to you too.</span></div></div>`;
    $("spQ").oninput = e => { spQ = e.target.value.toLowerCase(); paintSupport(true); };
    if (spList === null) { el.querySelector(".spa-list").innerHTML = `<p class="fine">Loading chats…</p>`; return; }
    const cnt = k => spList.filter(t => k === "all" || t.status === k).length;
    el.querySelector(".spa-filt").innerHTML = [["open", "Open"], ["closed", "Closed"], ["all", "All"]].map(([k, l]) => `<button type="button" data-spf="${k}" class="${spFilter === k ? "on" : ""}">${l} <em>${cnt(k)}</em></button>`).join("");
    el.querySelectorAll("[data-spf]").forEach(b => b.onclick = () => { spFilter = b.dataset.spf; paintSupport(true); });
    const L = spList.filter(t => (spFilter === "all" || t.status === spFilter) && (!spQ || (t.name + " " + t.email + " " + t.subject).toLowerCase().includes(spQ)));
    el.querySelector(".spa-list").innerHTML = spErr ? `<p class="fine">Couldn't load chats: ${esc(spErr)}</p>` : L.length ? L.map(t => `<button type="button" class="spa-row ${t.id === spOpen ? "on" : ""} ${t.unread_admin ? "new" : ""}" data-sp="${esc(t.id)}">
        <i class="av">${esc((t.name || "?")[0].toUpperCase())}</i><span><b>${esc(t.name)}</b><small>${esc(t.subject)}</small></span><span class="spa-t"><small>${AJSupport.when(t.updated)}</small>${t.unread_admin ? `<em>${t.unread_admin}</em>` : t.last_from === "admin" ? `<small>Replied</small>` : ""}</span></button>`).join("")
      : `<p class="fine">${spFilter === "open" ? "No open chats. All caught up." : "Nothing here."}</p>`;
    el.querySelectorAll("[data-sp]").forEach(b => b.onclick = () => openSupport(b.dataset.sp));
    if (!listOnly && spOpen) openSupport(spOpen);
  }
  function openSupport(id) {
    const t = spList.find(x => x.id === id); if (!t) return;
    spOpen = id; spThread && spThread.stop();
    const main = $("spAdmin").querySelector(".spa-main");
    main.innerHTML = `<div class="spa-head"><div><b>${esc(t.name)}</b> ${t.member ? `<span class="pp-kind">Member</span>` : `<span class="pp-kind">Guest</span>`}<small><a href="mailto:${esc(t.email)}">${esc(t.email)}</a> · ${esc(t.subject)} · started ${fmtDate(t.created)}</small></div>
      <button class="btn ghost sm" type="button" id="spSt">${t.status === "closed" ? "Reopen" : "Mark solved"}</button></div><div class="spa-thread sp-thread"></div>`;
    $("spSt").onclick = async () => { const st = t.status === "closed" ? "open" : "closed"; try { await AJSupport.call("status", { id, status: st }, true); t.status = st; openSupport(id); paintSupport(true); } catch (e) { alert(e.message); } };
    spThread = AJSupport.thread(main.querySelector(".spa-thread"), { id, admin: true, onChange: n => { const i = spList.findIndex(x => x.id === n.id); if (i >= 0 && spList[i].unread_admin) { spList[i].unread_admin = 0; const c = spList.filter(x => x.unread_admin).length; $("tS").hidden = !c; $("tS").textContent = c; paintSupport(true); } } });
    paintSupport(true);
  }
  /* the member's prop firm payouts and verified certificates (admin only) */
  function memberPayouts(m) {
    if (mbPP === null) return `<h4 class="mb-h">Prop firm payouts</h4><p class="fine">Loading payouts…</p>`;
    if (mbPPErr) return `<h4 class="mb-h">Prop firm payouts</h4><p class="fine">Couldn't load payouts: ${esc(mbPPErr)}</p>`;
    const st = p => p.status || "pending", order = { approved: 0, pending: 1, rejected: 2 };
    const list = mbPP.slice().sort((a, b) => order[st(a)] - order[st(b)] || (Date.parse(b.paidOn) || 0) - (Date.parse(a.paidOn) || 0));
    const ok = list.filter(p => st(p) === "approved"), tot = payoutTotals(ok);
    const n = k => list.filter(p => st(p) === k).length;
    return `<h4 class="mb-h">Prop firm payouts</h4>
      <div class="mb-pp-sum"><div><small>Verified total</small><b class="acc">${fmtUSD(tot.total)}</b><small>${ok.length} verified certificate${ok.length === 1 ? "" : "s"}</small></div>
        <div><small>Uploaded</small><b>${list.length}</b><small>${n("pending")} to review · ${n("rejected")} rejected</small></div>
        ${ok.length ? `<a class="btn ghost sm" href="verified.html?u=${encodeURIComponent(m.uid)}" target="_blank" rel="noopener">Open verified page</a>` : ""}</div>
      ${list.length ? `<div class="pp-grid mb-pp">${list.map(p => `<div class="pp-card pp-${st(p)}"><a href="#" class="pp-img" data-mbv="${esc(p.id)}"><img src="${esc(p.img)}" alt="" loading="lazy"></a>
        <div class="pp-meta"><span class="pp-firm">${firmMark(p)}<b>${esc(p.firmName)}</b></span>${p.kind === "lifetime" ? `<span class="pp-kind">Lifetime total</span>` : ""}<strong>${fmtUSD(p.amount)}</strong>
        <small>Paid ${fmtDate(Date.parse(p.paidOn))} · added ${fmtDate(p.created)}</small><div class="pp-rev">${statusChip(st(p))}</div></div></div>`).join("")}</div>`
        : `<p class="fine">No prop firm payouts uploaded yet.</p>`}`;
  }
  /* ---------- bio stats (bio.anuragjat.com) ---------- */
  let ppList = null, ppErr = "", ppFilter = "pending", ppEdit = null;
  /* --- correct a payout's firm, amount or date --- */
  const ppEditForm = p => { const lf = firmOfPayout(p), sel = lf ? lf.id : "other";
    return `<div class="pp-edit" data-ppform="${esc(p.id)}">
      <select data-k="firm">${FIRMS.map(f => `<option value="${f.id}"${f.id === sel ? " selected" : ""}>${esc(f.name)}</option>`).join("")}<option value="other"${sel === "other" ? " selected" : ""}>Other firm</option></select>
      <input data-k="other" maxlength="40" placeholder="Firm name, e.g. QT Funded" value="${lf ? "" : esc(p.firmName)}"${lf ? " hidden" : ""}>
      <select data-k="kind"><option value="single"${p.kind !== "lifetime" ? " selected" : ""}>One payout</option><option value="lifetime"${p.kind === "lifetime" ? " selected" : ""}>Lifetime total (covers earlier payouts from this firm)</option></select>
      <div class="row2"><input data-k="amount" type="number" step="0.01" min="0" value="${esc(p.amount)}" aria-label="Amount in $"><input data-k="paidOn" type="date" value="${esc(p.paidOn)}" aria-label="Paid on"></div>
      <div class="acts"><button class="btn sm" type="button" data-ppsave="${esc(p.id)}">Save</button><button class="linkbtn" type="button" data-ppcancel>Cancel</button></div>
      <small class="formmsg err" data-k="msg"></small></div>`; };
  /* --- logos for firms that aren't listed on the site --- */
  const ppLogoBusy = {}, ppLogoMsg = {};
  const ppLogoLine = p => { if (firmOfPayout(p)) return ""; const k = firmSlug(p.firmName), l = FIRM_LOGOS[k];
    if (ppLogoBusy[k]) return `<span class="pp-logo">Searching the web for the ${esc(p.firmName)} logo…</span>`;
    if (l) return `<span class="pp-logo">Logo from <a class="site" href="https://${esc(l.domain)}" target="_blank" rel="noopener" title="${esc(l.title || "")}">${esc(l.domain)}</a><button class="linkbtn" type="button" data-pplogo="${esc(p.id)}">Change</button></span>`;
    return `<span class="pp-logo"><span class="warn">${esc(ppLogoMsg[k] || "New firm, no logo yet")}</span><button class="linkbtn" type="button" data-ppfind="${esc(p.id)}">Find logo</button><button class="linkbtn" type="button" data-pplogo="${esc(p.id)}">Type website</button></span>`; };
  const toPng = src => new Promise(res => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => { try { const c = document.createElement("canvas"); c.width = c.height = 128;
      const g = c.getContext("2d"), r = Math.min(128 / im.naturalWidth, 128 / im.naturalHeight); g.imageSmoothingQuality = "high";
      g.drawImage(im, (128 - im.naturalWidth * r) / 2, (128 - im.naturalHeight * r) / 2, im.naturalWidth * r, im.naturalHeight * r); res(c.toDataURL("image/png")); } catch (e) { res(src); } }; im.onerror = () => res(src); im.src = src; });
  async function ppFindLogo(p, domain) {
    const k = firmSlug(p.firmName); ppLogoBusy[k] = true; delete ppLogoMsg[k]; paintBody();
    try {
      const r = await AJ.findFirmLogo(p.firmName, domain || "");
      if (!r.found) ppLogoMsg[k] = domain ? `Couldn't open ${domain}` : "Couldn't find this firm's website";
      else if (!r.logo) ppLogoMsg[k] = `Found ${r.domain} but no logo on it`;
      else { const d = { name: p.firmName.trim(), domain: r.domain, title: r.title || "", logo: await toPng(r.logo) }; await AJ.saveFirmLogo(k, d); FIRM_LOGOS[k] = d; }
    } catch (e) { ppLogoMsg[k] = e.message; }
    delete ppLogoBusy[k]; paintBody();
  }
  $("adBody").addEventListener("click", async e => {
    const f = e.target.closest("[data-ppf]"); if (f) { ppFilter = f.dataset.ppf; paintBody(); return; }
    const pid = el => ppList.find(x => x.id === el);
    const ed = e.target.closest("[data-ppe]"); if (ed) { ppEdit = ed.dataset.ppe; paintBody(); return; }
    if (e.target.closest("[data-ppcancel]")) { ppEdit = null; paintBody(); return; }
    const fl = e.target.closest("[data-ppfind]"); if (fl) { ppFindLogo(pid(fl.dataset.ppfind)); return; }
    const lg = e.target.closest("[data-pplogo]"); if (lg) { const p = pid(lg.dataset.pplogo), cur = FIRM_LOGOS[firmSlug(p.firmName)];
      const d = prompt(`Website of ${p.firmName} (for example qtfunded.com). Leave empty to remove the logo.`, cur ? cur.domain : ""); if (d === null) return;
      if (d.trim()) ppFindLogo(p, d.trim()); else if (cur) { try { await AJ.saveFirmLogo(firmSlug(p.firmName), null); delete FIRM_LOGOS[firmSlug(p.firmName)]; paintBody(); } catch (err) { alert(err.message); } } return; }
    const sv = e.target.closest("[data-ppsave]"); if (sv) { const p = pid(sv.dataset.ppsave), box = sv.closest(".pp-edit"), v = k => box.querySelector(`[data-k="${k}"]`).value;
      const firm = v("firm"), lf = FIRMS.find(x => x.id === firm), d = { firm, firmName: lf ? lf.name : v("other").trim(), amount: v("amount"), paidOn: v("paidOn"), kind: v("kind") };
      sv.disabled = true; try { await AJ.editPropPayout(p, d); Object.assign(p, { ...d, amount: Math.round(+d.amount * 100) / 100 }); ppEdit = null; paintBody(); } catch (err) { box.querySelector('[data-k="msg"]').textContent = err.message; sv.disabled = false; } return; }
    const t = e.target.closest("[data-ppa],[data-ppr]"); if (!t) return;
    const ok = !!t.dataset.ppa, p = ppList.find(x => x.id === (t.dataset.ppa || t.dataset.ppr)); if (!p) return;
    if (!ok && !confirm(`Reject this ${p.firmName} payout from ${p.name || p.email}? It won't show on their wall.`)) return;
    t.disabled = true;
    try { await AJ.reviewPropPayout(p, ok ? "approved" : "rejected"); p.status = ok ? "approved" : "rejected"; ppTab(); paintBody(); } catch (err) { alert(err.message); t.disabled = false; return; }
    if (ok && !firmOfPayout(p) && !FIRM_LOGOS[firmSlug(p.firmName)]) ppFindLogo(p); // new firm: look up its logo on approval
  });
  const ppTab = () => { const n = (ppList || []).filter(p => (p.status || "pending") === "pending").length; $("tPP").textContent = n; $("tPP").hidden = !n; };
  /* ---------- giveaway pop-up emails + Spin & Win ---------- */
  let leadList = null, leadErr = "", leadMonth = "", leadWin = null, spinList = null, spinErr = "";
  const monthName = m => new Date(m + "-01T12:00:00").toLocaleString("en-IN", { month: "long", year: "numeric" });
  async function loadLeads() { leadList = null; leadErr = ""; if (tab === "leads") paintBody(); try { leadList = await AJ.allLeads(); } catch (e) { leadList = []; leadErr = e.message; } if (tab === "leads") paintBody(); }
  async function loadSpins() { spinList = null; spinErr = ""; if (tab === "spins") paintBody(); try { spinList = (await AJ.allSpins()).spins.sort((a, b) => b.at - a.at); } catch (e) { spinList = []; spinErr = e.message; } if (tab === "spins" || tab === "claims") paintBody(); }
  async function creditSpin(x) {
    if (x.points) await AJ.adjust(x.uid, x.points, "Spin & Win prize");
    await AJ.creditSpin(x.key); x.credited = true;
  }
  $("adBody").addEventListener("change", e => { const fs = e.target.closest('.pp-edit [data-k="firm"]'); if (fs) { const o = fs.parentNode.querySelector('[data-k="other"]'); o.hidden = fs.value !== "other"; if (!o.hidden) o.focus(); return; } if (e.target.id === "leadMonth") { leadMonth = e.target.value; leadWin = null; paintBody(); } });
  $("adBody").addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    const rowsL = () => (leadMonth === "all" ? leadList : leadList.filter(l => l.month === leadMonth));
    if (t.id === "leadPick") { const r = rowsL(); const i = crypto.getRandomValues(new Uint32Array(1))[0] % r.length; leadWin = { email: r[i].email, month: leadMonth, of: r.length }; paintBody(); }
    else if (t.id === "leadCopy") { await navigator.clipboard.writeText(rowsL().map(l => l.email).join("\n")); t.textContent = "Copied ✓"; }
    else if (t.id === "leadCsv") {
      const csv = "email,month,entered,page\n" + rowsL().map(l => [l.email, l.month, new Date(l.at).toISOString(), l.src || ""].map(v => '"' + String(v).replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""') + '"').join(",")).join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `ajfx-giveaway-emails-${leadMonth}.csv`; a.click();
    }
    else if (t.dataset.spc) {
      const x = spinList.find(s => s.key === t.dataset.spc); if (!x) return;
      if (!confirm(x.points ? `Add ${x.points} points to ${x.name || x.email}?` : `Mark the ${x.label} for ${x.name || x.email} as handed out?`)) return;
      t.disabled = true; try { await creditSpin(x); paintBody(); } catch (err) { alert(err.message); t.disabled = false; }
    }
    else if (t.id === "spinCreditAll") {
      const owe = spinList.filter(x => x.points && !x.credited);
      if (!confirm(`Add points to ${owe.length} members (${owe.reduce((a, x) => a + x.points, 0)} points in total)?`)) return;
      t.disabled = true; for (const x of owe) { try { await creditSpin(x); } catch (err) { alert(err.message); break; } } paintBody();
    }
  });
  async function loadPP() { ppList = null; ppErr = ""; if (tab === "pp") paintBody(); try { await AJ.moveVerified().catch(e => console.warn("verified payouts not moved yet:", e.message)); [ppList] = await Promise.all([AJ.allPropPayouts(), loadFirmLogos()]); } catch (e) { ppList = []; ppErr = e.message; } ppTab(); if (tab === "pp") paintBody(); }
  $("adBody").addEventListener("click", async e => {
    const v = e.target.closest("[data-ppv]"); if (v) { e.preventDefault(); const p = ppList.find(x => x.id === v.dataset.ppv); if (p) openImage(p.img, p.firmName + " payout"); return; }
    const d = e.target.closest("[data-ppd]"); if (!d || !confirm("Delete this payout from the member's wall?")) return;
    try { await AJ.deletePropPayout(d.dataset.ppd, ppList.find(x => x.id === d.dataset.ppd).uid); ppList = ppList.filter(x => x.id !== d.dataset.ppd); paintBody(); } catch (err) { alert(err.message); }
  });
  let bioEv = null, bioErr = "", bioDays = 7;
  async function loadBio() {
    bioEv = null; bioErr = ""; if (tab === "bio") paintBody();
    const since = bioDays === 1 ? new Date(bioDay(Date.now()) + "T00:00:00+05:30").getTime() : Date.now() - bioDays * 864e5;
    try { bioEv = await AJ.bioEvents(since); } catch (e) { bioEv = []; bioErr = e.message; }
    if (tab === "bio") paintBody();
  }
  function openMember(uid) { openUid = uid; mbNote = { cls: "", t: "" }; mbPP = null; mbPPErr = ""; $("mbView").innerHTML = ""; paintMember(); $("mbModal").hidden = false;
    AJ.memberPropPayouts(uid).then(l => { if (openUid !== uid) return; mbPP = l; paintMember(); }).catch(e => { if (openUid !== uid) return; mbPP = []; mbPPErr = e.message; paintMember(); }); }

  /* ---------- giveaways ---------- */
  function gwForm() {
    const now = Date.now(), wk = now + 7 * 864e5;
    return `<form class="gw-form" id="gwForm" novalidate>
      <div class="fld"><label>Title</label><input name="title" placeholder="e.g. December $100K Giveaway" maxlength="80"></div>
      <div class="fld"><label>Prize</label><input name="prize" placeholder="e.g. Free $100K FundedNext challenge" maxlength="120"></div>
      <div class="fld full"><label>Details (optional)</label><textarea name="details" rows="2" maxlength="600" placeholder="Anything members should know"></textarea></div>
      <div class="fld"><label>Starts</label><input name="start" type="datetime-local" value="${toLocalInput(now)}"></div>
      <div class="fld"><label>Ends</label><input name="end" type="datetime-local" value="${toLocalInput(wk)}"></div>
      <div class="fld"><label>Winners</label><input name="winnersCount" type="number" min="1" max="50" value="1"></div>
      <div class="fld"><label>Minimum purchase (USD, optional)</label><input name="minAmount" type="number" min="0" step="1" placeholder="0"></div>
      <div class="full gw-form-go"><button class="btn sm" type="submit">Create giveaway</button><p class="formmsg" id="gwMsg"></p></div>
    </form>`;
  }
  function bindGwForm() {
    $("gwForm").onsubmit = async e => {
      e.preventDefault(); const fd = new FormData(e.target), msg = $("gwMsg"), btn = e.target.querySelector("button[type=submit]");
      if (btn.disabled) return; btn.disabled = true;
      try {
        await AJ.saveGiveaway({ title: fd.get("title"), prize: fd.get("prize"), details: fd.get("details"), start: new Date(fd.get("start")).getTime(), end: new Date(fd.get("end")).getTime(), winnersCount: fd.get("winnersCount"), minAmount: fd.get("minAmount") });
        showNewGw = false; paint();
      } catch (err) { msg.className = "formmsg err"; msg.textContent = err.message; btn.disabled = false; }
    };
  }
  // full name and email for everyone in the draw, also for entries added by hand
  const gwPeople = g => AJ.gwEntries(g, C).map(e => { const u = U.find(x => x.uid === e.uid); return u && !e.email ? { ...e, name: u.name || e.name, email: u.email } : e; });
  function gwAdd(g) {
    const has = new Set((g.extra || []).map(x => x.uid)), list = U.filter(u => !has.has(u.uid)).sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    return `<div class="gw-add"><div class="gw-add-row"><select class="gw-pick" aria-label="Member to add"><option value="">Add a member by hand…</option>${list.map(u => `<option value="${esc(u.uid)}">${esc(u.name || "Member")} · ${esc(u.email)}</option>`).join("")}</select><button class="btn ghost sm gw-addgo" type="button">Add entry</button></div>${
      has.size ? `<div class="gw-top"><small>Added by hand:</small>${g.extra.map(x => `<span>${esc((U.find(u => u.uid === x.uid) || x).name)} <button class="linkbtn gw-unadd" type="button" data-uid="${esc(x.uid)}" aria-label="Remove this entry">✕</button></span>`).join("")}</div>` : ""}</div>`;
  }
  function gwCard(g) {
    const st = AJ.gwState(g), ent = gwPeople(g), pend = AJ.gwEntries(g, C, ["pending"]);
    const total = ent.reduce((a, e) => a + e.n, 0), pendN = pend.reduce((a, e) => a + e.n, 0);
    const top = [...ent].sort((a, b) => b.n - a.n).slice(0, 12);
    return `<div class="gw-card gw-${st}" data-gid="${g.id}">
      <div class="gw-main">
        <div class="gw-title">${gwChip(st)}<h3>${esc(g.title)}</h3></div>
        <p class="gw-prize">🏆 ${esc(g.prize)}</p>
        ${g.details ? `<p class="fine">${esc(g.details)}</p>` : ""}
        <p class="gw-when">${dtl(g.start)} → ${dtl(g.end)} · ${g.winnersCount} winner${g.winnersCount > 1 ? "s" : ""}${g.minAmount ? ` · min purchase ${fmtUSD(g.minAmount)}` : ""}</p>
        ${st === "ended" ? `<div class="gw-winners"><b>Winners</b>${g.winners.map((w, i) => `<span class="win">#${i + 1} ${esc((U.find(u => u.uid === w.uid) || {}).name || w.full || w.name)} <small>${w.entries} entr${w.entries > 1 ? "ies" : "y"}</small> <button class="linkbtn mlink" data-uid="${esc(w.uid)}">Give points</button></span>`).join("")}</div>` : gwAdd(g)}
      </div>
      <div class="gw-side">
        <div class="gw-num"><strong>${total}</strong><span>entries · ${ent.length} people</span>${pendN ? `<small>+${pendN} waiting for receipt approval</small>` : ""}</div>
        ${top.length && st !== "ended" ? `<div class="gw-top">${top.map(e => `<span>${esc(e.name)} <b>×${e.n}</b></span>`).join("")}</div>` : ""}
        <div class="gw-acts">
          ${st !== "ended" ? `<button class="btn sm gw-draw" ${total ? "" : "disabled title='No approved entries yet'"}>🎲 Draw winner${g.winnersCount > 1 ? "s" : ""}</button>` : `<button class="btn ghost sm gw-redraw">Draw again</button>`}
          ${st === "live" ? `<button class="btn ghost sm gw-end">End now</button>` : ""}
          <button class="btn ghost sm gw-del">Delete</button>
        </div>
      </div>
    </div>`;
  }
  // fair random pick, weighted by entries, no one wins twice
  function pickWinners(ent, n) {
    const pool = ent.map(e => ({ ...e })), out = [];
    const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
    while (out.length < n && pool.length) {
      let r = rnd() * pool.reduce((a, e) => a + e.n, 0), i = 0;
      while (r >= pool[i].n) { r -= pool[i].n; i++; }
      out.push(pool.splice(i, 1)[0]);
    }
    return out;
  }
  async function draw(g) {
    const ent = gwPeople(g), win = pickWinners(ent, g.winnersCount), names = ent.map(e => e.name);
    $("drawModal").hidden = false;
    $("drawView").innerHTML = `<div class="draw"><span class="mono-pill">${esc(g.title)}</span><p class="gw-prize">🏆 ${esc(g.prize)}</p><div class="draw-reel" id="reel">…</div><div class="draw-list" id="drawList"></div><p class="fine" id="drawNote">Drawing from ${ent.reduce((a, e) => a + e.n, 0)} entries…</p></div>`;
    for (let k = 0; k < win.length; k++) {
      const reel = $("reel"); reel.classList.remove("hit");
      for (let t = 0, d = 50; t < 26; t++, d *= 1.09) { reel.textContent = names[Math.floor(Math.random() * names.length)]; await new Promise(r => setTimeout(r, d)); }
      reel.textContent = win[k].name; reel.classList.add("hit");
      $("drawList").insertAdjacentHTML("beforeend", `<div class="dw"><b>#${k + 1}</b> ${esc(win[k].name)} <small>${esc(win[k].email || "")} · ${win[k].n} entr${win[k].n > 1 ? "ies" : "y"}</small></div>`);
      await new Promise(r => setTimeout(r, 900));
    }
    try {
      await AJ.setGiveaway(g.id, { winners: win.map(w => ({ uid: w.uid, name: AJ.shortName(w.name), entries: w.n })), drawnAt: Date.now(), totalEntries: ent.reduce((a, e) => a + e.n, 0), people: ent.length, end: Math.min(g.end, Date.now()) });
      $("drawNote").innerHTML = `Saved ✓ Winners now show on the giveaway for everyone (first name + initial only). Use <b>Give points</b> next to a winner to pay a points prize.`;
    } catch (e) { $("drawNote").textContent = "Couldn't save the result: " + e.message; }
  }

  /* ---------- clicks ---------- */
  $("adBody").addEventListener("input", e => {
    if (!e.target.classList.contains("pts-in")) return;
    const row = e.target.closest(".arow"), c = C.find(x => x.id === row.dataset.id); if (!c) return;
    const t = e.target, k = t.classList.contains("amt-in") ? "amt" : t.classList.contains("ref-in") ? "ref" : "pts", ed = edits[c.id] ||= {};
    ed[k] = t.value; if (k !== "ref") delete ed.ref; if (k === "amt") delete ed.pts; // a new amount works the points out again
    const d = draftOf(c), pi = row.querySelector(".pts-in:not(.amt-in):not(.ref-in)"), ri = row.querySelector(".ref-in"), rc = row.querySelector(".ref-calc"), note = row.querySelector(".amt-note"), high = highNote(c, +d.amt || 0);
    if (k === "amt") pi.value = d.pts;
    if (ri && k !== "ref") ri.value = d.ref;
    if (rc) rc.textContent = d.ref;
    const bc = row.querySelector(".boost-calc"); if (bc) bc.textContent = boostPts(+d.pts, boostFor(c));
    const oc = row.querySelector(".offer-calc"); if (oc) oc.textContent = offerPts(c, +d.pts);
    note.hidden = !high; note.querySelector("span").textContent = high;
  });
  $("adBody").addEventListener("change", e => {
    if (!e.target.classList.contains("offer-in")) return;
    const row = e.target.closest(".arow"), c = C.find(x => x.id === row.dataset.id); if (!c) return;
    (edits[c.id] ||= {}).offer = e.target.checked; row.querySelector(".offer-calc").textContent = offerPts(c, +draftOf(c).pts);
  });
  $("adBody").addEventListener("click", async e => {
    const ml = e.target.closest(".mlink"); if (ml) return openMember(ml.dataset.uid);
    const gc = e.target.closest(".gw-card");
    if (gc) {
      const g = G.find(x => x.id === gc.dataset.gid); if (!g) return;
      if (e.target.classList.contains("gw-addgo")) {
        const u = U.find(x => x.uid === gc.querySelector(".gw-pick").value); if (!u) return;
        e.target.disabled = true;
        return AJ.setGiveaway(g.id, { extra: [...(g.extra || []), { uid: u.uid, name: AJ.shortName(u.name) }] }).catch(err => { alert(err.message); e.target.disabled = false; });
      }
      if (e.target.classList.contains("gw-unadd")) { const x = e.target.dataset.uid; return AJ.setGiveaway(g.id, { extra: (g.extra || []).filter(y => y.uid !== x) }).catch(err => alert(err.message)); }
      if (e.target.classList.contains("gw-draw")) { if (AJ.gwState(g) === "live" && !confirm("This giveaway is still running. Draw now and close it?")) return; return draw(g); }
      if (e.target.classList.contains("gw-redraw")) { if (!confirm("Draw new winners? The current winners will be replaced.")) return; return draw(g); }
      if (e.target.classList.contains("gw-end")) { if (!confirm("End the giveaway now? No new entries after this.")) return; return AJ.setGiveaway(g.id, { end: Date.now() }).catch(err => alert(err.message)); }
      if (e.target.classList.contains("gw-del")) { if (!confirm(`Delete "${g.title}"? This can't be undone.`)) return; return AJ.deleteGiveaway(g.id).catch(err => alert(err.message)); }
      return;
    }
    const row = e.target.closest(".arow"), id = row && row.dataset.id;
    const act = async (fn, btn) => { btn.disabled = true; try { await fn(); } catch (err) { alert(err.message); btn.disabled = false; } };
    if (e.target.classList.contains("cp")) { navigator.clipboard?.writeText(e.target.dataset.v); e.target.textContent = "Copied ✓"; return; }
    if (e.target.classList.contains("view-rc")) {
      $("rcView").innerHTML = '<p class="rc-wait">Loading receipt…</p>'; $("rcModal").hidden = false;
      let r = null;
      try { r = C.find(x => x.id === id).receipt || await AJ.getReceipt(id); } catch (err) { $("rcView").innerHTML = `<p>${esc(err.message)}</p>`; return; }
      const img = safeImg(r), pdf = safePdf(r);
      if (!img && !pdf) { $("rcView").innerHTML = r ? `<p class="warn">⚠ This file isn't a real picture or PDF, so it was blocked. Reject this receipt.</p>` : "<p>No receipt file found.</p>"; return; }
      const el = document.createElement(img ? "img" : "iframe"); el[img ? "alt" : "title"] = "Receipt"; el.src = img || pdf; $("rcView").replaceChildren(el);
      return;
    }
    if (e.target.classList.contains("ok-c")) {
      const c = C.find(x => x.id === id), d = draftOf(c), p = Math.max(0, Math.floor(+d.pts || 0)), amount = Math.round((+d.amt || 0) * 100) / 100;
      if (!(amount > 0 && amount < 20000)) return alert("Enter the amount paid in dollars, like 7.92.");
      const done = sameOrder(c).find(x => x.status === "approved");
      if (done && !d.force) { alert(`Order #${String(c.order).replace(/^#+/, "")} is already approved for ${done.name || done.email}. Reject this one.`); return paintBody(); }
      const high = highNote(c, amount); if (high && !confirm(`⚠ ${high}\n\nApprove it with ${fmtUSD(amount)} anyway?`)) return;
      const ref = (creditFor(c) || {}).u, ri = row.querySelector(".ref-in");
      const rp = ri ? Math.max(0, Math.floor(+ri.value || 0)) : 0;
      const credit = ref && rp ? { uid: ref.uid, fromUid: c.uid, fromName: String(c.name || "").split(" ")[0].slice(0, 30), firm: c.firm, firmName: c.firmName || c.firm, challenge: c.challenge, amount, points: rp } : null;
      const bo = boostFor(c), extra = boostPts(p, bo), offer = offerPts(c, p);
      return act(async () => {
        await AJ.setClaim(id, { status: "approved", points: p, amount }, credit);
        if (offer) try { await AJ.adjust(c.uid, offer, OFFER.why); }
        catch (err) { alert(`The receipt is approved, but the ${offer} extra points from the ${OFFER.pct}% offer weren't added (${err.message}). Add them from Members → Manage.`); }
        if (!extra) return;
        // marked as used first, so it can never be added twice
        try { await AJ.creditSpin(bo.key); bo.credited = true; await AJ.adjust(c.uid, extra, `Spin & Win: ${bo.boost}% extra points`); }
        catch (err) { alert(`The receipt is approved, but the ${extra} extra points from the wheel weren't added (${err.message}). Add them from Members → Manage.`); }
      }, e.target);
    }
    if (e.target.classList.contains("force-c")) { const c = C.find(x => x.id === id);
      if (!confirm(`Order #${String(c.order).replace(/^#+/, "")} was already approved.\n\nApproving it again adds another purchase, another giveaway entry and another spin. Only unlock it if this really is a second account.`)) return;
      (edits[id] ||= {}).force = true; return paintBody(); }
    if (e.target.classList.contains("no-c")) { const n = prompt("Reason (the member will see this):", "Receipt couldn't be verified"); if (n === null) return; return act(() => AJ.setClaim(id, { status: "rejected", points: 0, note: n }), e.target); }
    if (e.target.classList.contains("ok-r")) { const rq = R.find(x => x.id === id);
      if (rq && overdrawn(rq) && !confirm(`⚠ STOP: ${rq.name || rq.email} has not earned enough points for this payout. Don't send money unless you're sure.\n\nMark it as paid anyway?`)) return;
      if (!confirm("Mark as paid? Only do this after you've sent the money. The member gets an email with their payout certificate.")) return; return act(async () => { const r = R.find(x => x.id === id); let cert = null; try { cert = await certImage({ ...r, usd: dueUsd(r), inr: dueInr(r), reviewed: Date.now() }, 0.88); } catch (err) { console.warn("certificate not made", err); } return AJ.setRedeem(id, { status: "paid" }, cert); }, e.target); }
    if (e.target.classList.contains("no-r")) { const n = prompt("Reason (the points go back to the member):", "Payout details were wrong"); if (n === null) return; return act(() => AJ.setRedeem(id, { status: "rejected", note: n }), e.target); }
  });
  ["rcModal", "mbModal", "drawModal"].forEach(k => $(k).addEventListener("click", e => { if (e.target === $(k) || e.target.classList.contains("modal-x")) { $(k).hidden = true; if (k === "mbModal") openUid = null; } }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") ["rcModal", "mbModal", "drawModal"].forEach(k => { $(k).hidden = true; }), openUid = null; });
  document.querySelectorAll(".ad-tabs button").forEach(b => b.onclick = () => { tab = b.dataset.t; document.querySelectorAll(".ad-tabs button").forEach(x => x.classList.toggle("on", x === b)); paint(); if (tab === "bio") loadBio(); if (tab === "pp") loadPP(); if (tab === "leads") loadLeads(); if (tab === "spins") loadSpins(); if (tab === "support") loadSupport(); });

  requireLogin().then(async () => {
    if (!(await AJ.isAdmin())) { $("noAccess").hidden = false; return; }
    $("adminUI").hidden = false;
    AJ.watchAll((c, r, u, f, j) => { C = c; R = r; U = u; F = f || []; J = j || []; if (tab !== "members" || !document.activeElement || document.activeElement.id !== "mSearch") paint(); else paintBody(); });
    AJ.watchGiveaways(g => { G = g; if (!(tab === "gives" && showNewGw)) paint(); });
    loadPP(); loadSpins(); loadSupport(); setInterval(() => { if (!document.hidden) loadSupport(); }, 20000);
    if (location.hash === "#support") document.querySelector('.ad-tabs button[data-t="support"]').click();
    setInterval(() => { if (tab === "gives" && !showNewGw && !(document.activeElement && document.activeElement.classList.contains("gw-pick"))) paintBody(); }, 30000);
  });
