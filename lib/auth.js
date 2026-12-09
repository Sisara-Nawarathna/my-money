import crypto from "node:crypto";

const hmac = (s) => crypto.createHmac("sha256", process.env.AUTH_SECRET).update(s).digest("hex");
const same = (a, b) => {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};

export const configured = () => Boolean(process.env.OWNER_PASSWORD && process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16);
export const checkPassword = (p) => same(p, process.env.OWNER_PASSWORD);

export function makeToken(days = 180) {
  const exp = String(Date.now() + days * 864e5);
  return exp + "." + hmac(exp);
}
export function isAuthed(req) {
  if (!configured()) return false;
  const tok = req.cookies.get("mm_session")?.value || "";
  const [exp, sig] = tok.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return same(sig, hmac(exp));
}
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
