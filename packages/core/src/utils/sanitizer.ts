/**
 * BrainDrop AI — PII & Sensitive Data Sanitizer
 * Deterministically detects and redacts PII and standalone credentials before cloud egress.
 */

export interface SanitizeResult {
  sanitized: string;
  redactions: Redaction[];
  containsPII: boolean;
}

export interface Redaction {
  type: string;
  original: string;
  replacement: string;
  startIndex: number;
  endIndex: number;
}

const PII_PATTERNS: Array<{ type: string; regex: RegExp; replacement: string }> = [
  // Standalone cloud / provider tokens (OpenAI, GitHub PAT, Google AIza, AWS AKIA, Slack xox)
  {
    type: "CLOUD_TOKEN",
    regex:
      /\b(?:sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{30,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{16,})\b/g,
    replacement: "[REDACTED_SECRET]",
  },
  // Bearer headers & raw JWT tokens (header.payload.signature)
  {
    type: "BEARER_TOKEN",
    regex:
      /\b(?:Bearer\s+[A-Za-z0-9\-._~+/]{16,}=*|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b/g,
    replacement: "[REDACTED_SECRET]",
  },
  // Key-value assigned secrets, passwords, and API keys
  {
    type: "API_KEY",
    regex:
      /(?:api[_-]?key|apikey|access[_-]?token|auth[_-]?token|client[_-]?secret|token|secret|password|passwd)\s*[:=]\s*['"`]?[A-Za-z0-9_\-./+=]{12,}['"`]?/gi,
    replacement: "[REDACTED_SECRET]",
  },
  // Email addresses
  {
    type: "EMAIL",
    regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    replacement: "[REDACTED_EMAIL]",
  },
  // Payment card numbers (16 digits with optional spaces or hyphens)
  {
    type: "CREDIT_CARD",
    regex: /\b(?:\d{4}[- ]?){3}\d{4}\b/g,
    replacement: "[REDACTED_CC]",
  },
  // Indonesian 16-digit NIK or US SSN (XXX-XX-XXXX)
  {
    type: "SSN_NIK",
    regex: /\b(?:\d{16}|\d{3}-\d{2}-\d{4})\b/g,
    replacement: "[REDACTED_ID]",
  },
  // Phone numbers: Indonesian (+62 / 62 / 08) and International/US (+1-555-234-5678 / (555) 234-5678)
  {
    type: "PHONE",
    regex:
      /(?:\+62|62|0)8\d{1,3}(?:[\s.-]?\d{3,4}){2,3}\b|(?:\+\d{1,3}[\s.-])\(?\d{2,4}\)?[\s.-]\d{3,4}[\s.-]\d{3,5}\b|\(\d{3}\)[\s.-]?\d{3}[\s.-]\d{4}\b/g,
    replacement: "[REDACTED_PHONE]",
  },
  // Valid IPv4 addresses (0-255 octets)
  {
    type: "IP_ADDRESS",
    regex:
      /\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g,
    replacement: "[REDACTED_IP]",
  },
];

export function sanitize(text: string): SanitizeResult {
  if (!text) {
    return { sanitized: "", redactions: [], containsPII: false };
  }

  const redactions: Redaction[] = [];
  let sanitized = text;

  for (const pattern of PII_PATTERNS) {
    const regex = new RegExp(pattern.regex.source, pattern.regex.flags);
    let match: RegExpExecArray | null;
    const currentSnapshot = sanitized;

    while ((match = regex.exec(currentSnapshot)) !== null) {
      redactions.push({
        type: pattern.type,
        original: match[0],
        replacement: pattern.replacement,
        startIndex: match.index,
        endIndex: match.index + match[0].length,
      });
    }

    if (currentSnapshot !== "") {
      sanitized = currentSnapshot.replace(
        new RegExp(pattern.regex.source, pattern.regex.flags),
        pattern.replacement
      );
    }
  }

  return { sanitized, redactions, containsPII: redactions.length > 0 };
}

export function containsPII(text: string): boolean {
  if (!text) return false;
  return sanitize(text).containsPII;
}
