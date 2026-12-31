import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildStoreZipArchive } from "../../packages/core/src/utils/zip-archive.ts";
import {
  detectOnDeviceAI,
  runChromeLocalPrompt,
} from "../../packages/ai-logic/src/detector.ts";

describe("Portable PKZIP Archive Builder & Chrome 138+ Built-in AI Runner", () => {
  it("builds a valid PKZIP archive with local headers, central directory, and EOCD signature", () => {
    const zip = buildStoreZipArchive([
      { path: "README.md", content: "# Portable BrainDrop Vault\n" },
      { path: "notes/01-gemini-nano.md", content: "On-device silicon note." },
    ]);

    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    // First 4 bytes must be PKZIP Local File Header signature 0x04034b50
    assert.equal(view.getUint32(0, true), 0x04034b50);

    // Last 22 bytes must start with End of Central Directory signature 0x06054b50
    const eocdOffset = zip.byteLength - 22;
    assert.equal(view.getUint32(eocdOffset, true), 0x06054b50);
    // Entry count in EOCD must equal 2
    assert.equal(view.getUint16(eocdOffset + 8, true), 2);

    const rawDecoded = new TextDecoder().decode(zip);
    assert.ok(rawDecoded.includes("notes/01-gemini-nano.md"));
    assert.ok(rawDecoded.includes("On-device silicon note."));
  });

  it("supports Chrome 138+ global LanguageModel with attested expectedOutputs", async () => {
    const prevDescriptor = (globalThis as any).LanguageModel;
    let receivedOptions: any = null;
    let destroyed = false;

    (globalThis as any).LanguageModel = {
      availability: async () => "available",
      create: async (opts: any) => {
        receivedOptions = opts;
        return {
          prompt: async (input: string) => `Nano synthesis: ${input}`,
          destroy: () => {
            destroyed = true;
          },
        };
      },
    };

    try {
      const capability = await detectOnDeviceAI();
      assert.equal(capability.nanoStatus, "available");
      assert.equal(capability.apiGeneration, "chrome-138-global");

      const output = await runChromeLocalPrompt("Test local silicon", {
        outputLanguage: "en",
      });
      assert.equal(output, "Nano synthesis: Test local silicon");
      assert.deepEqual(receivedOptions?.expectedOutputs, [
        { type: "text", languages: ["en"] },
      ]);
      assert.equal(destroyed, true);
    } finally {
      if (prevDescriptor === undefined) {
        delete (globalThis as any).LanguageModel;
      } else {
        (globalThis as any).LanguageModel = prevDescriptor;
      }
    }
  });
});
