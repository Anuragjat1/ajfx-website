/* Live countdown picture for emails: a GIF made at the moment the email is opened. */
import T from "./timer-tiles.js";
const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), u16 = n => [n & 255, n >> 8 & 255];
let P = null;
const parts = () => P ||= { pal: raw(T.pal), bg: raw(T.bg), ended: raw(T.ended), d: T.digits.map(raw) };
const LIVE = 300; // seconds that move after opening; then it stops on the last number

export function countdownGif(endMs, now = Date.now()) {
  const { pal, bg, ended, d } = parts(), out = [];
  const block = (x, y, w, h, delay, data) => out.push(Uint8Array.from([0x21, 0xF9, 4, 4, ...u16(delay), 0, 0, 0x2C, ...u16(x), ...u16(y), ...u16(w), ...u16(h), 0]), data);
  out.push(new TextEncoder().encode("GIF89a"), Uint8Array.from([...u16(T.w), ...u16(T.h), 0xF4, 0, 0]), pal);
  let left = Math.ceil((endMs - now) / 1000);
  if (left <= 0) block(0, 0, T.w, T.h, 0, ended);
  else {
    left = Math.min(left, 99 * 3600);
    const show = s => [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].flatMap(v => [v / 10 | 0, v % 10]);
    let was = [];
    block(0, 0, T.w, T.h, 2, bg);
    for (let i = 0; i <= LIVE && left - i >= 0; i++) {
      const is = show(left - i), ch = is.map((v, k) => v !== was[k] ? k : -1).filter(k => k >= 0); was = is;
      ch.forEach((k, n) => block(T.xs[k], T.y, T.dw, T.dh, n < ch.length - 1 ? 2 : 100 - 2 * (ch.length - 1), d[is[k]]));
    }
    if (left <= LIVE) block(0, 0, T.w, T.h, 0, ended);
  }
  out.push(Uint8Array.of(0x3B));
  const all = new Uint8Array(out.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of out) { all.set(a, o); o += a.length; }
  return all;
}
