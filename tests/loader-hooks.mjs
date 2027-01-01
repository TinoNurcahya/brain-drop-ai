import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const TESTS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TESTS_DIR, "..");

function resolveWithTsExtensions(candidateBase) {
  const candidates = [
    candidateBase,
    `${candidateBase}.ts`,
    `${candidateBase}.tsx`,
    `${candidateBase}.js`,
    path.join(candidateBase, "index.ts"),
    path.join(candidateBase, "index.tsx"),
    path.join(candidateBase, "index.js"),
  ];

  for (const file of candidates) {
    try {
      if (fs.existsSync(file) && fs.statSync(file).isFile()) {
        return pathToFileURL(file).href;
      }
    } catch {
      // Ignore stat errors
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "@braindrop/core") {
    return {
      shortCircuit: true,
      url: pathToFileURL(
        path.join(REPO_ROOT, "packages/core/src/index.ts")
      ).href,
    };
  }

  if (specifier === "@braindrop/ai-logic") {
    return {
      shortCircuit: true,
      url: pathToFileURL(
        path.join(REPO_ROOT, "packages/ai-logic/src/index.ts")
      ).href,
    };
  }

  if (specifier.startsWith("@/")) {
    const target = path.join(
      REPO_ROOT,
      "apps/web/src",
      specifier.slice(2)
    );
    const resolvedUrl = resolveWithTsExtensions(target);
    if (resolvedUrl) {
      return { shortCircuit: true, url: resolvedUrl };
    }
  }

  if (specifier === "next/server") {
    try {
      return await nextResolve(specifier, context);
    } catch {
      return await nextResolve("next/server.js", context);
    }
  }

  if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    context.parentURL?.startsWith("file:")
  ) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    if (parentDir.startsWith(REPO_ROOT)) {
      const candidate = path.resolve(parentDir, specifier);
      const resolvedUrl = resolveWithTsExtensions(candidate);
      if (resolvedUrl) {
        return { shortCircuit: true, url: resolvedUrl };
      }
    }
  }

  return nextResolve(specifier, context);
}
