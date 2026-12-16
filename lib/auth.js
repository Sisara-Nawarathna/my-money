import crypto from "node:crypto";

const hmac = (s) => crypto.createHmac("sha256", process.env.AUTH_SECRET).update(s).digest("hex");
const same = (a, b) => {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};

export const configured = () => Boolean(process.env.OWNER_PASSWORD && process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16);

// usernames: letters, digits, _ and - only (kept lowercase). "owner" is the original account.
export const normUser = (u) => {
  const x = String(u || "").trim().toLowerCase();
  return /^[a-z0-9_-]{1,32}$/.test(x) ? x : "";
};
// extra accounts live in the APP_USERS setting: {"nuradha":"password", ...}
const extraUsers = () => {
  try {
    const o = JSON.parse(process.env.APP_USERS || "{}");
    const out = {};
    if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) if (normUser(k) && normUser(k) !== "owner" && typeof v === "string" && v) out[normUser(k)] = v;
    return out;
  } catch { return {}; }
};
export const extraUserCount = () => Object.keys(extraUsers()).length;
// returns the account name when username + password are right, otherwise null
export function checkLogin(username, password) {
  const raw = String(username || "").trim();
  const u = raw ? normUser(raw) : "owner";
  if (!u) { same(password, "x"); return null; }
  if (u === "owner") return process.env.OWNER_PASSWORD && same(password, process.env.OWNER_PASSWORD) ? "owner" : null;
  const pw = extraUsers()[u];
  const ok = same(password, pw ?? "\u0000-no-such-user");
  return pw && ok ? u : null;
}

export function makeToken(user = "owner", days = 180) {
  const exp = String(Date.now() + days * 864e5);
  return user + "." + exp + "." + hmac(user + "." + exp);
}
// returns the signed-in account name, or null
export function authedUser(req) {
  if (!configured()) return null;
  const tok = req.cookies.get("mm_session")?.value || "";
  const parts = tok.split(".");
  let user, exp, sig;
  if (parts.length === 2) { user = "owner"; [exp, sig] = parts; }          // older sign-ins (owner only)
  else if (parts.length === 3) { [user, exp, sig] = parts; }
  else return null;
  if (!exp || !sig || Number(exp) < Date.now()) return null;
  const good = parts.length === 2 ? same(sig, hmac(exp)) : same(sig, hmac(user + "." + exp));
  if (!good) return null;
  if (user !== "owner" && !extraUsers()[user]) return null;               // removed accounts are signed out
  return user;
}
export const isAuthed = (req) => Boolean(authedUser(req));
// block cross-site writes
export function sameOrigin(req) {
  const o = req.headers.get("origin");
  if (!o) return true;
  try { return new URL(o).host === req.headers.get("host"); } catch { return false; }
}
export const COOKIE = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 24 * 180,
};
