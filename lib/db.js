import { Redis } from "@upstash/redis";

let client;
// Vercel's Upstash integration sets KV_REST_API_*; Upstash itself uses UPSTASH_REDIS_REST_*
export function redis() {
  if (client) return client;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Database is not connected");
  client = new Redis({ url, token });
  return client;
}

export const DATA_KEY = "mymoney:data";
export const REV_KEY = "mymoney:rev";

// save only if the caller saw the latest revision (so two phones never overwrite each other by accident)
const SAVE = `
local rev = tonumber(redis.call('GET', KEYS[1]) or '0')
if rev ~= tonumber(ARGV[1]) then return {0, rev} end
rev = rev + 1
redis.call('SET', KEYS[1], rev)
redis.call('SET', KEYS[2], ARGV[2])
return {1, rev}
`;

// every account has its own data; the original owner keeps the original keys
const keysFor = (user) => (!user || user === "owner" ? [REV_KEY, DATA_KEY] : [`mymoney:u:${user}:rev`, `mymoney:u:${user}:data`]);

// one round trip; the data is left out when the caller already holds the latest revision
const LOAD = `
local rev = redis.call('GET', KEYS[1]) or '0'
if rev == ARGV[1] and redis.call('EXISTS', KEYS[2]) == 1 then return {rev, 1} end
return {rev, 0, redis.call('GET', KEYS[2])}
`;

export async function load(user = "owner", knownRev = "") {
  const [rev, same, data] = await redis().eval(LOAD, keysFor(user), [String(knownRev)]);
  if (same === 1) return { rev: Number(rev), same: true };
  return { rev: Number(rev), data: typeof data === "string" ? JSON.parse(data) : data || null };
}

export async function save(user, baseRev, data) {
  const [ok, rev] = await redis().eval(SAVE, keysFor(user), [String(baseRev), JSON.stringify(data)]);
  return { ok: ok === 1, rev: Number(rev) };
}
