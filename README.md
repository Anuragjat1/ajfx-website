# AJFX — Prop Firm Codes & Rewards

The personal website of Anurag Jat (AJFX). It lists prop firm challenges, the AJFX discount code for each firm, and the AJFX reward points.

Partner firms: Funded Next, Funding Pips, Funded Trader Markets (FTM), Blue Guardian, Next Level Funded.

## Pages

| File | What it is |
|---|---|
| `index.html` | Home page: hero, firm cards, how it works, comparison, FAQ, footer |
| `firm.html?f=<id>` | One page per firm, with plan tabs and price cards (`fundednext`, `fundingpips`, `ftm`, `blueguardian`, `nextlevelfunded`) |
| `rewards.html` | Reward points menu and the receipt form |
| `faq.html` | Rules and FAQ for every firm |
| `login.html` | Log in / create account (email or Google) |
| `dashboard.html` | Member's live points, accounts, payout requests (UPI, bank transfer, USDT BEP20), refer & earn and history |
| `admin.html` | Your page: approve receipts, see payout requests, mark them paid |

Logins run in **demo mode** until you connect Firebase. Follow **SETUP-LOGIN.md** (about 15 minutes, free).

## Where to edit things

Almost everything lives in **`firms.js`**:

- `CODE`: the discount code (AJFX).
- `FIRMS`: every firm's plans, prices, rules, discount (`codeOff`) and FAQ.
- `link: "#"` on each firm: **put your affiliate link here** so the Buy Now buttons work.
- `SOCIALS` and `DISCORD`: your Instagram, YouTube, X, Telegram and Discord links.
- `DOLLARS_PER_POINT`: points rate (100 points per $15; Funding Pips and Earn2Trade use `perPoint: 30`).

Receipts are submitted from **`rewards.html`** by logged-in members and land in `admin.html`. Point value (₹1 / $0.01), minimum payout and payout options are at the top of **`auth.js`**.

All styling is in **`styles.css`**. Your photo is `images/profile.jpg`.

After you change `styles.css` or `firms.js`, raise the number in `?v=43` in all four HTML files so browsers load the new version.

## Run it on your computer

It's a plain static site with no build step. From this folder:

```
python -m http.server 5517
```

Then open http://localhost:5517.

## Put it online with GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repository, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
4. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

## Credits

- Font: [Mona Sans](https://github.com/github/mona-sans) by GitHub, SIL Open Font License (see `fonts/MonaSans-LICENSE.txt`).
- Firm logos belong to their respective firms and are used to identify partner firms.

Trading involves risk. Nothing on this site is financial advice.

## Emails (mailer/)

Members get an email when they request a payout, when it is paid or declined, when a receipt is
approved or rejected, when they get bonus points and when they win a giveaway.

- `mailer/worker.js` is a Cloudflare Worker (free plan) at https://ajfx-mailer.ajfx.workers.dev.
  It checks the member's Firebase login, reads the record with that login (so the database rules
  apply) and sends the email through Resend from `rewards@anuragjat.com`.
- Resend free plan: 3,000 emails/month, 100/day. The domain is verified with 3 DNS records on
  Squarespace (`resend._domainkey` TXT, `send` and `rsend` CNAMEs); the Zoho mail records are separate.
- The Resend key is a Cloudflare secret, never in this repo. To change it:
  `cd mailer && npx wrangler secret put RESEND_API_KEY`. To redeploy after editing: `npx wrangler deploy`.
- Turn emails off by setting `window.AJ_MAILER = ""` in `firebase-config.js`.
