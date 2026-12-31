import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateExternalFetchUrl } from "../../packages/core/src/utils/url-safety.ts";

describe("External URL SSRF Validator (@braindrop/core)", () => {
  it("allows valid public HTTPS and HTTP URLs", () => {
    const chromeDocs = validateExternalFetchUrl(
      "https://developer.chrome.com/docs/ai/built-in"
    );
    assert.equal(chromeDocs.valid, true);
    assert.equal(
      chromeDocs.normalizedUrl,
      "https://developer.chrome.com/docs/ai/built-in"
    );

    const bareDomain = validateExternalFetchUrl("arxiv.org/abs/2103.00020");
    assert.equal(bareDomain.valid, true);
    assert.equal(
      bareDomain.normalizedUrl,
      "https://arxiv.org/abs/2103.00020"
    );
  });

  it("blocks localhost, loopback, RFC-1918 private networks, and cloud metadata IPs", () => {
    const blockedTargets = [
      "http://localhost:3000/api/clips",
      "http://127.0.0.1:8080/admin",
      "http://0.0.0.0:3000",
      "http://169.254.169.254/latest/meta-data/",
      "http://metadata.google.internal/computeMetadata/v1/",
      "http://10.0.0.12/internal",
      "http://172.16.4.9/secret",
      "http://172.31.255.1/secret",
      "http://192.168.1.1/router",
      "http://[::1]:3000/",
      "http://[::ffff:127.0.0.1]/",
      "http://0x7f000001/",
      "http://2130706433/",
      "http://intranet",
      "http://printer.local/status",
    ];

    for (const target of blockedTargets) {
      const check = validateExternalFetchUrl(target);
      assert.equal(
        check.valid,
        false,
        `Expected SSRF guard to block "${target}"`
      );
    }
  });

  it("blocks non-HTTP schemes and embedded URL credentials", () => {
    assert.equal(validateExternalFetchUrl("file:///etc/passwd").valid, false);
    assert.equal(validateExternalFetchUrl("javascript:alert(1)").valid, false);
    assert.equal(validateExternalFetchUrl("ftp://files.example.com/a.zip").valid, false);
    assert.equal(
      validateExternalFetchUrl("https://admin:secret@example.com/private").valid,
      false
    );
  });
});
