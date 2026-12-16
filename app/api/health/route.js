import { NextResponse } from "next/server";
import { extraUserCount } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Shows only yes/no for each setting (never the values), so you can see what is missing after deploying.
export function GET() {
  const e = process.env;
  const checks = {
    OWNER_PASSWORD: Boolean(e.OWNER_PASSWORD),
    AUTH_SECRET: Boolean(e.AUTH_SECRET && e.AUTH_SECRET.length >= 16),
    DATABASE: Boolean((e.KV_REST_API_URL || e.UPSTASH_REDIS_REST_URL) && (e.KV_REST_API_TOKEN || e.UPSTASH_REDIS_REST_TOKEN)),
  };
  const ready = Object.values(checks).every(Boolean);
  const todo = [];
  if (!checks.DATABASE) todo.push("Connect an Upstash Redis database in the Storage tab, then redeploy.");
  if (!checks.OWNER_PASSWORD) todo.push("Add the environment variable OWNER_PASSWORD, then redeploy.");
  if (!checks.AUTH_SECRET) todo.push("Add the environment variable AUTH_SECRET (40+ random characters), then redeploy.");
  return NextResponse.json({ ready, checks, extraAccounts: extraUserCount(), todo }, { headers: { "Cache-Control": "no-store" } });
}
