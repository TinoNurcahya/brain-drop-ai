import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(THIS_DIR, "../..");

interface ParsedZipEntry {
  fileName: string;
  method: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

function inspectZipArchive(zipBuffer: Buffer): {
  entries: ParsedZipEntry[];
  readTextFile: (targetName: string) => string;
} {
  // Locate End of Central Directory (0x06054b50) at tail of archive
  const eocdOffset = zipBuffer.length - 22;
  assert.equal(
    zipBuffer.readUInt32LE(eocdOffset),
    0x06054b50,
    "Valid PKZIP EOCD signature required"
  );

  const entryCount = zipBuffer.readUInt16LE(eocdOffset + 8);
  const centralDirOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  const entries: ParsedZipEntry[] = [];
  let cursor = centralDirOffset;
  for (let i = 0; i < entryCount; i++) {
    assert.equal(zipBuffer.readUInt32LE(cursor), 0x02014b50);
    const method = zipBuffer.readUInt16LE(cursor + 10);
    const compressedSize = zipBuffer.readUInt32LE(cursor + 20);
    const uncompressedSize = zipBuffer.readUInt32LE(cursor + 24);
    const nameLen = zipBuffer.readUInt16LE(cursor + 28);
    const extraLen = zipBuffer.readUInt16LE(cursor + 30);
    const commentLen = zipBuffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cursor + 42);
    const fileName = zipBuffer
      .subarray(cursor + 46, cursor + 46 + nameLen)
      .toString("utf8");

    entries.push({
      fileName,
      method,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
    cursor += 46 + nameLen + extraLen + commentLen;
  }

  function readTextFile(targetName: string): string {
    const entry = entries.find((e) => e.fileName === targetName);
    assert.ok(entry, `Expected ${targetName} inside ZIP archive`);
    const localOffset = entry.localHeaderOffset;
    assert.equal(zipBuffer.readUInt32LE(localOffset), 0x04034b50);
    const localNameLen = zipBuffer.readUInt16LE(localOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const rawSlice = zipBuffer.subarray(
      dataStart,
      dataStart + entry.compressedSize
    );

    const decoded =
      entry.method === 8 ? zlib.inflateRawSync(rawSlice) : rawSlice;
    assert.equal(decoded.length, entry.uncompressedSize);
    return decoded.toString("utf8");
  }

  return { entries, readTextFile };
}

describe("Chrome MV3 Extension Dual-Bundle Packager Integrity", () => {
  it("packages strictly the 11 clean extension files and strips localhost from the Chrome Web Store bundle", () => {
    const packagerScript = path.join(
      REPO_ROOT,
      "apps/extension/scripts/package-extension.js"
    );
    execFileSync(process.execPath, [packagerScript], {
      cwd: path.join(REPO_ROOT, "apps/extension"),
      stdio: "pipe",
    });

    const expectedFiles = [
      "background.js",
      "content.js",
      "icons/icon128.png",
      "icons/icon16.png",
      "icons/icon48.png",
      "manifest.json",
      "popup.html",
      "popup.js",
      "sidepanel.html",
      "sidepanel.js",
      "styles.css",
    ];

    const universalZipPath = path.join(
      REPO_ROOT,
      "apps/web/public/braindrop-extension.zip"
    );
    const storeZipPath = path.join(
      REPO_ROOT,
      "apps/extension/dist/braindrop-chrome-web-store.zip"
    );

    assert.equal(fs.existsSync(universalZipPath), true);
    assert.equal(fs.existsSync(storeZipPath), true);

    const universalZip = inspectZipArchive(fs.readFileSync(universalZipPath));
    const storeZip = inspectZipArchive(fs.readFileSync(storeZipPath));

    assert.deepEqual(
      universalZip.entries.map((e) => e.fileName).sort(),
      expectedFiles
    );
    assert.deepEqual(
      storeZip.entries.map((e) => e.fileName).sort(),
      expectedFiles
    );

    // Universal bundle keeps localhost for developers
    const universalManifest = JSON.parse(
      universalZip.readTextFile("manifest.json")
    );
    assert.equal(
      universalManifest.homepage_url,
      "https://brain.tinonurcahya.dev"
    );
    assert.ok(
      universalManifest.host_permissions.includes("http://localhost:3000/*")
    );

    // Chrome Web Store bundle strips all localhost / 127.0.0.1 host_permissions
    const storeManifest = JSON.parse(storeZip.readTextFile("manifest.json"));
    assert.deepEqual(storeManifest.host_permissions, [
      "https://brain.tinonurcahya.dev/*",
    ]);

    // Popup links directly to public Privacy Policy URL
    const popupHtml = storeZip.readTextFile("popup.html");
    assert.ok(popupHtml.includes("https://brain.tinonurcahya.dev/privacy"));
  });
});
