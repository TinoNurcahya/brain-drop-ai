import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isExpiredTrash,
  getRemainingTrashDays,
  formatTrashCountdown,
  TRASH_RETENTION_DAYS,
} from "../../apps/web/src/lib/trash-utils.ts";
import {
  wordCount,
  readingTime,
  formatBytes,
  stripHtml,
  decodeHtmlEntities,
  truncate,
} from "../../packages/core/src/utils/formatters.ts";

describe("30-Day Trash Retention & Formatting Utilities", () => {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const fixedNow = new Date("2026-12-31T12:00:00.000Z").getTime();

  it("keeps items deleted under 30 days and expires items at or beyond 30 days", () => {
    const tenDaysAgo = new Date(fixedNow - 10 * DAY_MS).toISOString();
    assert.equal(isExpiredTrash(tenDaysAgo, fixedNow), false);
    assert.equal(getRemainingTrashDays(tenDaysAgo, fixedNow), 20);
    assert.equal(formatTrashCountdown(tenDaysAgo, fixedNow), "20d left");

    const twentyNineDaysAgo = new Date(fixedNow - 29 * DAY_MS).toISOString();
    assert.equal(isExpiredTrash(twentyNineDaysAgo, fixedNow), false);
    assert.equal(formatTrashCountdown(twentyNineDaysAgo, fixedNow), "1d left");

    const thirtyDaysAgo = new Date(fixedNow - 30 * DAY_MS).toISOString();
    assert.equal(isExpiredTrash(thirtyDaysAgo, fixedNow), true);
    assert.equal(getRemainingTrashDays(thirtyDaysAgo, fixedNow), 0);
  });

  it("handles malformed deletion timestamps safely without accidental purge", () => {
    assert.equal(isExpiredTrash("not-a-valid-date", fixedNow), false);
    assert.equal(
      getRemainingTrashDays("not-a-valid-date", fixedNow),
      TRASH_RETENTION_DAYS
    );
  });

  it("computes word count, reading time, byte labels, and HTML stripping accurately", () => {
    assert.equal(wordCount("Gemini Nano runs inside Chrome memory"), 6);
    assert.equal(readingTime("word ".repeat(420)), 3);
    assert.equal(formatBytes(0), "0 B");
    assert.equal(formatBytes(2048), "2 KB");
    assert.equal(stripHtml("<p>Hello <strong>Vault</strong></p>"), "Hello Vault");
    assert.equal(
      decodeHtmlEntities(
        "Built-in AI &nbsp;|&nbsp; web&#39;s &amp; &quot;Gemini&quot; &#x2014; 100%"
      ),
      'Built-in AI | web\'s & "Gemini" — 100%'
    );
    assert.equal(truncate("Short title", 20), "Short title");
    assert.equal(truncate("A much longer archival manuscript title", 16).endsWith("…"), true);
  });
});
