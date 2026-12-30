import { NextResponse } from "next/server";
import { authedUser, sameOrigin } from "@/lib/auth";
import { load, save } from "@/lib/db";

export const dynamic = "force-dynamic";
const MAX = 900_000; // stays under the free database's 1 MB request limit
const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET(req) {
  const user = authedUser(req);
  if (!user) return NextResponse.json({ error: "login" }, { status: 401 });
  // only trust the phone's revision if it is for the signed-in account
  const q = req.nextUrl.searchParams;
  const known = q.get("user") === user ? q.get("rev") || "" : "";
  try {
    return NextResponse.json({ ...(await load(user, known)), user }, noStore);
  } catch {
    return NextResponse.json({ error: "database" }, { status: 500 });
  }
}

export async function PUT(req) {
  const user = authedUser(req);
  if (!user) return NextResponse.json({ error: "login" }, { status: 401 });
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const text = await req.text();
  if (text.length > MAX) return NextResponse.json({ error: "too_big" }, { status: 413 });
  let body;
  try { body = JSON.parse(text); } catch { return NextResponse.json({ error: "bad" }, { status: 400 }); }
  // the phone says whose data it holds; refuse if that is not the signed-in account
  if (body?.user && body.user !== user) return NextResponse.json({ error: "user" }, { status: 403 });
  const d = body?.data;
  const lists = ["tx", "goals", "dues"];
  if (!d || typeof d !== "object" || !lists.every((k) => Array.isArray(d[k])) || !Number.isInteger(body.baseRev) || body.baseRev < 0)
    return NextResponse.json({ error: "bad" }, { status: 400 });
  try {
    const r = await save(user, body.baseRev, d);
    if (r.ok) return NextResponse.json({ rev: r.rev }, noStore);
    return NextResponse.json({ ...(await load(user)), user }, { status: 409, ...noStore });
  } catch {
    return NextResponse.json({ error: "database" }, { status: 500 });
  }
}
