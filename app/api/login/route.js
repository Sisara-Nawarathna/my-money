import { NextResponse } from "next/server";
import { checkLogin, configured, makeToken, sameOrigin, COOKIE } from "@/lib/auth";
import { redis } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req) {
  if (!configured()) return NextResponse.json({ error: "not_configured" }, { status: 500 });
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  // at most 10 wrong tries per 15 minutes per address
  const ip = (req.headers.get("x-forwarded-for") || "x").split(",")[0].trim();
  const key = "mymoney:fail:" + ip;
  let r;
  try { r = redis(); } catch { return NextResponse.json({ error: "no_database" }, { status: 500 }); }
  const fails = Number((await r.get(key)) || 0);
  if (fails >= 10) return NextResponse.json({ error: "too_many" }, { status: 429 });

  let body = {};
  try { body = await req.json(); } catch {}
  const user = checkLogin(body.username, body.password ?? "");
  if (!user) {
    await r.incr(key);
    await r.expire(key, 900);
    return NextResponse.json({ error: "wrong" }, { status: 401 });
  }
  await r.del(key);
  const res = NextResponse.json({ ok: true, user });
  res.cookies.set("mm_session", makeToken(user), COOKIE);
  return res;
}
