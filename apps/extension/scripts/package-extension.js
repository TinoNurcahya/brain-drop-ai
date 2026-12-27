/**
 * BrainDrop AI — Chrome MV3 Extension Packager
 * Validates manifest files, builds dist/, and writes the canonical download bundle
 * directly to apps/web/public/braindrop-extension.zip (zero duplicate zip in apps/extension).
 */
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.resolve(ROOT_DIR, "dist");
const WEB_PUBLIC_ZIP = path.resolve(
  ROOT_DIR,
  "../web/public/braindrop-extension.zip"
);
const MANIFEST_PATH = path.resolve(ROOT_DIR, "manifest.json");

function packageExtension() {
  console.log("=== Packaging BrainDrop AI Chrome MV3 Extension ===");

  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error("manifest.json not found in extension directory!");
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  console.log(`Extension: ${manifest.name} (v${manifest.version})`);

  const requiredFiles = [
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

  for (const file of requiredFiles) {
    const fullPath = path.resolve(ROOT_DIR, file);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Missing required extension file: ${file}`);
    }
  }
  console.log("✓ All manifest files verified successfully.");

  if (fs.existsSync(DIST_DIR)) {
    fs.rmSync(DIST_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.mkdirSync(path.join(DIST_DIR, "icons"), { recursive: true });

  for (const file of requiredFiles) {
    const src = path.resolve(ROOT_DIR, file);
    const dest = path.resolve(DIST_DIR, file);
    fs.copyFileSync(src, dest);
  }
  console.log("✓ Copied all assets to apps/extension/dist/");

  const webPublicDir = path.dirname(WEB_PUBLIC_ZIP);
  if (!fs.existsSync(webPublicDir)) {
    fs.mkdirSync(webPublicDir, { recursive: true });
  }
  if (fs.existsSync(WEB_PUBLIC_ZIP)) {
    fs.unlinkSync(WEB_PUBLIC_ZIP);
  }

  if (process.platform === "win32") {
    execSync(
      `powershell -NoProfile -Command "$ProgressPreference = 'SilentlyContinue'; Compress-Archive -Path '${DIST_DIR}\\*' -DestinationPath '${WEB_PUBLIC_ZIP}' -Force"`,
      { stdio: "inherit" }
    );
  } else {
    execSync(`zip -r "${WEB_PUBLIC_ZIP}" .`, {
      cwd: DIST_DIR,
      stdio: "inherit",
    });
  }

  const zipStat = fs.statSync(WEB_PUBLIC_ZIP);
  console.log(
    `✓ Extension packaged into: ${WEB_PUBLIC_ZIP} (${zipStat.size} bytes)`
  );
  console.log("\n[Ready for Evaluators] Load unpacked extension from:");
  console.log(`  Folder: ${DIST_DIR}`);
  console.log(`  Web Download Zip: ${WEB_PUBLIC_ZIP}\n`);
}

packageExtension();
