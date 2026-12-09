import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set("mm_session", "", { path: "/", maxAge: 0 });
  return res;
}
