/**
 * BrainDrop AI — Pure-Node Cross-Platform Chrome MV3 Extension Packager
 * Validates manifest files, populates dist/, and builds two zero-pollution PKZIP bundles:
 *  1. apps/web/public/braindrop-extension.zip (Universal Developer + Production bundle)
 *  2. apps/extension/dist/braindrop-chrome-web-store.zip (Production-only Store bundle, 0 localhost permissions)
 */
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.resolve(ROOT_DIR, "dist");
const WEB_PUBLIC_ZIP = path.resolve(
  ROOT_DIR,
  "../web/public/braindrop-extension.zip"
);
const STORE_READY_ZIP = path.resolve(
  DIST_DIR,
  "braindrop-chrome-web-store.zip"
);
const MANIFEST_PATH = path.resolve(ROOT_DIR, "manifest.json");

const REQUIRED_EXTENSION_FILES = [
  "manifest.json",
  "background.js",
  "content.js",
  "styles.css",
  "popup.html",
  "popup.js",
  "sidepanel.html",
  "sidepanel.js",
  "icons/icon16.png",
  "icons/icon48.png",
  "icons/icon128.png",
];

// Precomputed CRC-32 table for standard PKZIP binary archive generation
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32Buffer(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Builds a deterministic PKZIP archive Buffer from [{ path, data: Buffer }] entries.
 * Uses DEFLATE (method 8) when smaller than uncompressed bytes, or STORE (method 0) for PNGs.
 */
function buildPkzipBuffer(entries) {
  const prepared = entries.map((entry) => {
    const normalizedPath = entry.path.replace(/\\/g, "/");
    const nameBuf = Buffer.from(normalizedPath, "utf8");
    const rawBuf = Buffer.isBuffer(entry.data)
      ? entry.data
      : Buffer.from(entry.data, "utf8");
    const crc = crc32Buffer(rawBuf);

    const deflated = zlib.deflateRawSync(rawBuf, { level: 9 });
    const useDeflate = deflated.length < rawBuf.length;
    const bodyBuf = useDeflate ? deflated : rawBuf;
    const method = useDeflate ? 8 : 0;

    return {
      nameBuf,
      bodyBuf,
      uncompressedSize: rawBuf.length,
      compressedSize: bodyBuf.length,
      crc,
      method,
    };
  });

  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const item of prepared) {
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // Local File Header signature
    localHeader.writeUInt16LE(20, 4); // Version needed (2.0)
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename bit
    localHeader.writeUInt16LE(item.method, 8);
    localHeader.writeUInt16LE(0, 10); // Mod time
    localHeader.writeUInt16LE(0x21, 12); // Mod date (1980-01-01)
    localHeader.writeUInt32LE(item.crc, 14);
    localHeader.writeUInt32LE(item.compressedSize, 18);
    localHeader.writeUInt32LE(item.uncompressedSize, 22);
    localHeader.writeUInt16LE(item.nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, item.nameBuf, item.bodyBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Central Directory signature
    centralHeader.writeUInt16LE(20, 4); // Version made by
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 filename bit
    centralHeader.writeUInt16LE(item.method, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x21, 14);
    centralHeader.writeUInt32LE(item.crc, 16);
    centralHeader.writeUInt32LE(item.compressedSize, 20);
    centralHeader.writeUInt32LE(item.uncompressedSize, 24);
    centralHeader.writeUInt16LE(item.nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, item.nameBuf);
    offset += 30 + item.nameBuf.length + item.bodyBuf.length;
  }

  const centralDirBuf = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // End of Central Directory signature
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(prepared.length, 8);
  eocd.writeUInt16LE(prepared.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, centralDirBuf, eocd]);
}

function packageExtension() {
  console.log("=== Packaging BrainDrop AI Chrome MV3 Extension ===");

  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error("manifest.json not found in extension directory!");
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  console.log(`Extension: ${manifest.name} (v${manifest.version})`);

  for (const file of REQUIRED_EXTENSION_FILES) {
    const fullPath = path.resolve(ROOT_DIR, file);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Missing required extension file: ${file}`);
    }
  }
  console.log(`✓ Verified all ${REQUIRED_EXTENSION_FILES.length} manifest files.`);

  if (fs.existsSync(DIST_DIR)) {
    fs.rmSync(DIST_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(path.join(DIST_DIR, "icons"), { recursive: true });

  const universalEntries = [];
  for (const file of REQUIRED_EXTENSION_FILES) {
    const src = path.resolve(ROOT_DIR, file);
    const dest = path.resolve(DIST_DIR, file);
    const data = fs.readFileSync(src);
    fs.writeFileSync(dest, data);
    universalEntries.push({ path: file, data });
  }
  console.log("✓ Populated clean unpacked bundle in apps/extension/dist/");

  // 1. Universal Developer & Live Evaluator ZIP -> apps/web/public/braindrop-extension.zip
  fs.mkdirSync(path.dirname(WEB_PUBLIC_ZIP), { recursive: true });
  const universalZipBuf = buildPkzipBuffer(universalEntries);
  fs.writeFileSync(WEB_PUBLIC_ZIP, universalZipBuf);
  console.log(
    `✓ Built universal download ZIP: ${WEB_PUBLIC_ZIP} (${universalZipBuf.length} bytes, ${universalEntries.length} files)`
  );

  // 2. Chrome Web Store Production-Only ZIP -> apps/extension/dist/braindrop-chrome-web-store.zip
  const storeManifest = {
    ...manifest,
    host_permissions: (manifest.host_permissions || []).filter(
      (origin) =>
        !origin.includes("localhost") && !origin.includes("127.0.0.1")
    ),
  };
  const storeManifestBuf = Buffer.from(
    `${JSON.stringify(storeManifest, null, 2)}\n`,
    "utf8"
  );
  const storeEntries = universalEntries.map((entry) =>
    entry.path === "manifest.json"
      ? { path: "manifest.json", data: storeManifestBuf }
      : entry
  );
  const storeZipBuf = buildPkzipBuffer(storeEntries);
  fs.writeFileSync(STORE_READY_ZIP, storeZipBuf);
  console.log(
    `✓ Built Chrome Web Store ZIP:   ${STORE_READY_ZIP} (${storeZipBuf.length} bytes, 0 localhost permissions)\n`
  );
}

packageExtension();
