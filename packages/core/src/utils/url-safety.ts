/**
 * BrainDrop AI — External URL SSRF Validator
 * Prevents Server-Side Request Forgery against loopback, RFC-1918 private networks,
 * link-local cloud metadata endpoints (169.254.169.254), and non-HTTP(S) schemes.
 */

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  parsed?: URL;
  reason?: string;
}

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata",
  "instance-data",
  "0.0.0.0",
]);

const BLOCKED_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".home.arpa",
  ".intranet",
  ".lan",
];

function isPrivateOrReservedIpv4(host: string): boolean {
  const parts = host.split(".");
  if (parts.length !== 4) return false;
  if (!parts.every((p) => /^\d{1,3}$/.test(p))) return false;

  const octets = parts.map((p) => Number.parseInt(p, 10));
  if (octets.some((o) => Number.isNaN(o) || o < 0 || o > 255)) {
    return true;
  }

  const [a, b] = octets;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8 RFC-1918
  if (a === 127) return true; // 127.0.0.0/8 Loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 Link-local & Cloud IMDS
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 RFC-1918
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 RFC-1918
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 Carrier-grade NAT
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 Benchmarking
  if (a >= 224) return true; // Multicast & Reserved
  return false;
}

function isObfuscatedNumericIp(host: string): boolean {
  // Block single-integer decimal IPs (e.g. 2130706433), octal (0177.0.0.1), or hex (0x7f000001)
  if (/^\d+$/.test(host)) return true;
  if (/^0x[0-9a-f]+$/i.test(host)) return true;
  if (
    host
      .split(".")
      .every((part) => /^(?:0x[0-9a-f]+|0\d+)$/i.test(part))
  ) {
    return true;
  }
  return false;
}

function isPrivateOrReservedIpv6(rawHost: string): boolean {
  const host = rawHost.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host.includes(":")) return false;

  if (host === "::" || host === "::1" || host === "0:0:0:0:0:0:0:1") {
    return true;
  }
  // Unique Local (fc00::/7 -> fc.. or fd..)
  if (host.startsWith("fc") || host.startsWith("fd")) return true;
  // Link-Local (fe80::/10 -> fe8, fe9, fea, feb)
  if (/^fe[89ab]/i.test(host)) return true;
  // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (host.includes("::ffff:")) return true;
  return false;
}

export function validateExternalFetchUrl(rawInput: string): UrlValidationResult {
  if (!rawInput || typeof rawInput !== "string") {
    return { valid: false, reason: "URL is required." };
  }

  const trimmed = rawInput.trim();
  if (trimmed.length === 0 || trimmed.length > 2048) {
    return { valid: false, reason: "URL length is invalid." };
  }

  // Reject explicit non-HTTP(S) schemes before default https:// prefixing
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== "http" && scheme !== "https") {
      return {
        valid: false,
        reason: `Unsupported URL protocol "${scheme}:". Only http and https are allowed.`,
      };
    }
  }

  const candidate = schemeMatch ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { valid: false, reason: "Malformed URL format." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { valid: false, reason: "Only http and https URLs are permitted." };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      reason: "Embedded credentials in URLs are not permitted.",
    };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (!hostname) {
    return { valid: false, reason: "Missing URL hostname." };
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    BLOCKED_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  ) {
    return {
      valid: false,
      reason: "Local and internal network hostnames are blocked.",
    };
  }

  if (
    isObfuscatedNumericIp(hostname) ||
    isPrivateOrReservedIpv4(hostname) ||
    isPrivateOrReservedIpv6(hostname)
  ) {
    return {
      valid: false,
      reason: "Private, loopback, and reserved IP ranges are blocked.",
    };
  }

  if (!hostname.includes(".")) {
    return {
      valid: false,
      reason: "Unqualified single-label internal hostnames are blocked.",
    };
  }

  return {
    valid: true,
    normalizedUrl: parsed.toString(),
    parsed,
  };
}
