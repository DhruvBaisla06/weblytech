import "server-only";

/**
 * TRUSTED CLIENT IP
 *
 * `X-Forwarded-For` is a plain request header: a client can send any value, and most proxies APPEND to it
 * rather than replace it, so its leftmost entry is attacker-controlled. This module therefore never reads
 * the leftmost entry blindly.
 *
 *   1. On Vercel (process.env.VERCEL is set by the platform): use `x-vercel-forwarded-for`, which Vercel's
 *      edge sets to the connecting client's address and overwrites if a client sends it. `x-real-ip` is the
 *      same value and is the fallback.
 *   2. Self-hosted behind N trusted reverse proxies: set TRUST_PROXY_HOPS=N. The address N entries from the
 *      RIGHT of `X-Forwarded-For` is the one your outermost trusted proxy saw (entries to its left were
 *      supplied by the client and are ignored).
 *   3. Anything else: the address is unknown, so every request shares one bucket ("unknown"). That is the safe
 *      failure mode: a spoofed header can never mint fresh rate-limit buckets.
 *
 * IPv6 clients are keyed by their /64, because a single customer controls billions of addresses inside it.
 */
type HeaderReader = { get(name: string): string | null };

const first = (v: string | null) => v?.split(",")[0]?.trim() || null;

function plausible(ip: string | null | undefined): ip is string {
  if (!ip || ip.length > 45) return false;
  return /^[0-9a-f:.]+$/i.test(ip) && (ip.includes(".") || ip.includes(":"));
}

/** Collapses an IPv6 address to its /64 prefix; IPv4 is returned unchanged. */
export function normalizeIp(ip: string): string {
  if (!ip.includes(":")) return ip;
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i); // IPv4-mapped IPv6
  if (mapped) return mapped[1];
  const [head, tail = ""] = ip.split("::");
  const h = head ? head.split(":") : [];
  const t = tail ? tail.split(":") : [];
  const groups = ip.includes("::") ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t] : h;
  if (groups.length !== 8) return ip.toLowerCase();
  return groups.slice(0, 4).map((g) => g.toLowerCase().replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

export function trustedClientIp(headers: HeaderReader): string {
  if (process.env.VERCEL) {
    const ip = first(headers.get("x-vercel-forwarded-for")) ?? first(headers.get("x-real-ip"));
    return plausible(ip) ? normalizeIp(ip) : "unknown";
  }
  const hops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (Number.isInteger(hops) && hops > 0) {
    const parts = (headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const ip = parts[parts.length - hops];
    return plausible(ip) ? normalizeIp(ip) : "unknown";
  }
  return "unknown";
}
