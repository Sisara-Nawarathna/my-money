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

export async function load(user = "owner") {
  const r = redis();
  const [revK, dataK] = keysFor(user);
  const [rev, data] = await Promise.all([r.get(revK), r.get(dataK)]);
  return { rev: Number(rev || 0), data: typeof data === "string" ? JSON.parse(data) : data || null };
}

export async function save(user, baseRev, data) {
  const [ok, rev] = await redis().eval(SAVE, keysFor(user), [String(baseRev), JSON.stringify(data)]);
  return { ok: ok === 1, rev: Number(rev) };
}
