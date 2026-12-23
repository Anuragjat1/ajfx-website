# Turning on real logins (Firebase)

Right now the login, dashboard and admin pages run in **demo mode**: they work, but every account and point is saved only in the browser that made it. To make accounts real and shared (so your members log in from any phone and you see their receipts), connect a free Firebase project. It takes about 15 minutes, and the free plan is plenty for this site.

## 1. Create the project
1. Go to https://console.firebase.google.com and sign in with your Google account.
2. **Add project** → name it e.g. `ajfx-rewards` → you can turn Google Analytics off → **Create**.

## 2. Turn on login
1. Left menu: **Build → Authentication → Get started**.
2. Under **Sign-in method**, enable **Email/Password**, then enable **Google** (pick your support email, save).
3. **Settings → Authorized domains**: add the domain your site runs on, `ajfx.anuragjat.com`. `localhost` is already there.

## 3. Create the database
1. **Build → Firestore Database → Create database**.
2. Pick a location close to your members (e.g. `asia-south1` Mumbai) → **Start in production mode** → Create.
3. Open the **Rules** tab, delete what's there, paste everything from `firestore.rules` in this folder, then **Publish**.

## 4. Connect the website
1. Click the ⚙ next to **Project Overview → Project settings**.
2. Under **Your apps**, click the **</>** (Web) icon, give it a nickname, **Register app** (no hosting needed).
3. Copy the `firebaseConfig` values into `firebase-config.js`:
   ```js
   window.AJ_FIREBASE = {
     apiKey: "…",
     authDomain: "ajfx-rewards.firebaseapp.com",
     projectId: "ajfx-rewards",
     appId: "…"
   };
   ```
   These values are safe to put on GitHub: they only identify the project. What protects the data is the rules from step 3.

## 5. Make your own account
Open your site → **Log in → Create account** (or Continue with Google).

## 6. Make yourself admin
1. Firebase console → **Authentication → Users**: copy your **User UID**.
2. **Firestore Database → Data → Start collection** → collection ID `admins` → document ID = **your UID** → add any field (e.g. `role` = `owner`) → Save.
3. Open `admin.html` on your site. You'll see every receipt and payout request, live.

## How it works day to day
- A member buys a challenge with code AJFX and submits the receipt on the **Rewards** page (they must be logged in).
- You see it instantly in **admin.html** → check the receipt → set the points → **Approve**. The member's dashboard updates live.
- A member requests a payout (UPI, bank transfer or USDT BEP20). Points are held straight away.
- You send the money yourself from your UPI app / wallet, then click **Mark paid**. If you **Reject**, the points go back to the member.

## Settings you can change (in `auth.js`)
- `POINT_INR = 1` and `POINT_USD = 0.01`: value of one point.
- `min` in `PAYOUTS`: smallest payout in points for each method (UPI 50, bank transfer and USDT 1,000). If you change one, change the same numbers under `redemptions` in `firestore.rules`, publish the rules, and update the FAQ in `firms.js` and the welcome email in `mailer/worker.js`.
- If you make points easier to earn (`DOLLARS_PER_POINT` below 15 in `firms.js`) or change `POINT_USD`, also change the `6.67` and `usd` checks in `firestore.rules` and publish the rules, or new receipts and payouts will be refused.
- `REF_DAYS = 15`: how many days a referral link counts. `REF_RATE = 0.10`: the referrer's share.
- `MAX_CODES = 3` and `RESERVED_CODES`: how many coupon codes a member can have, and names only the admin can take. Change `codesOk` and `codeOk` in `firestore.rules` too.
- `PAYOUTS`: the payout options shown to members. If you change `POINT_INR`, update `points` (1 point = ₹1) in `firestore.rules` as well.

Receipts are stored as compressed images inside the database (no paid Storage needed). PDFs over 650 KB are refused, so members are asked to send a screenshot instead.
