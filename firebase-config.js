/* =====================================================================
   FIREBASE SETUP (see SETUP-LOGIN.md for the step-by-step guide)

   While AJ_FIREBASE is null the site runs in DEMO MODE: login, points
   and redemptions work, but everything is saved only in the visitor's
   own browser. Nobody else can see it, so it is for testing only.

   To go live, paste your Firebase web app config below, for example:

   window.AJ_FIREBASE = {
     apiKey: "AIza...",
     authDomain: "ajfx-rewards.firebaseapp.com",
     projectId: "ajfx-rewards",
     appId: "1:1234567890:web:abc123"
   };
   ===================================================================== */
window.AJ_FIREBASE = {
  apiKey: "AIzaSyD21sDFkviAhLISbsVuaX4Ghys_Lh_07xw",
  authDomain: "ajfx-rewards.firebaseapp.com",
  projectId: "ajfx-rewards",
  appId: "1:139269441472:web:961ecc13e040fa138b6a25"
};

/* Email server (mailer/ folder, a Cloudflare Worker). Sends members an email
   when a payout is requested/paid/declined, a receipt is approved/rejected,
   bonus points are given or they win a giveaway. Leave empty to turn emails off. */
window.AJ_MAILER = "https://ajfx-mailer.ajfx.workers.dev";
// Local testing only: on localhost, localStorage "ajfx_force_demo" = "1" runs the site in demo mode (nothing touches the real database).
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem("ajfx_force_demo") === "1") window.AJ_FIREBASE = null;
