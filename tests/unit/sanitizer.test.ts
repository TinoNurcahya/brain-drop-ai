import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { sanitize, containsPII } from "../../packages/core/src/utils/sanitizer.ts";

describe("PII & Secret Sanitizer (@braindrop/core)", () => {
  it("leaves clean technical notes untouched without false positives", () => {
    const cleanText =
      "React 19 Server Components and Chrome 138 Built-in Gemini Nano execute in 34ms with 60fps force-directed graph physics.";
    const result = sanitize(cleanText);
    assert.equal(result.containsPII, false);
    assert.equal(result.redactions.length, 0);
    assert.equal(result.sanitized, cleanText);
  });

  it("redacts email addresses, payment cards, NIK/SSN, phones, and IPv4 addresses", () => {
    const raw = [
      "Contact: researcher@stanford.edu",
      "Card: 4532-8910-2345-6789",
      "NIK: 3201234567890001",
      "SSN: 123-45-6789",
      "ID Phone: +62 812-3456-7890",
      "US Phone: +1 (415) 555-0192",
      "Node IP: 192.168.10.42",
    ].join(" | ");

    const result = sanitize(raw);
    assert.equal(result.containsPII, true);
    assert.ok(result.sanitized.includes("[REDACTED_EMAIL]"));
    assert.ok(result.sanitized.includes("[REDACTED_CC]"));
    assert.ok(result.sanitized.includes("[REDACTED_ID]"));
    assert.ok(result.sanitized.includes("[REDACTED_PHONE]"));
    assert.ok(result.sanitized.includes("[REDACTED_IP]"));
    assert.ok(!result.sanitized.includes("researcher@stanford.edu"));
    assert.ok(!result.sanitized.includes("4532-8910-2345-6789"));
    assert.ok(!result.sanitized.includes("3201234567890001"));
  });

  it("redacts standalone provider tokens, Bearer JWTs, and key-value secrets", () => {
    // Construct synthetic tokens dynamically so repository secret scanners never flag test fixtures
    const syntheticSk = "sk-" + "proj-" + "A9b8C7d6E5f4G3h2I1j0K9l8";
    const syntheticGhp = "ghp_" + "Z1y2X3w4V5u6T7s8R9q0P1o2N3m4";
    const syntheticAws = "AKIA" + "IOSFODNN7EXAMPLE";
    const syntheticJwt =
      "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyXzEyMyJ9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
    const assignedSecret = 'api_key = "demo_secret_token_998877665544"';

    const input = `Tokens: ${syntheticSk}, ${syntheticGhp}, ${syntheticAws}, Bearer ${syntheticJwt}, and ${assignedSecret}`;
    const result = sanitize(input);

    assert.equal(containsPII(input), true);
    assert.ok(!result.sanitized.includes(syntheticSk));
    assert.ok(!result.sanitized.includes(syntheticGhp));
    assert.ok(!result.sanitized.includes(syntheticAws));
    assert.ok(!result.sanitized.includes(syntheticJwt));
    assert.ok(!result.sanitized.includes("demo_secret_token_998877665544"));
    assert.equal(
      result.redactions.every((r) => r.replacement === "[REDACTED_SECRET]"),
      true
    );
  });
});
