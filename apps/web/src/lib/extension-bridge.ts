/**
 * BrainDrop AI — Private Browser Extension ↔ Web Vault Bridge
 * Transfers web clips directly between Chrome Extension storage (chrome.storage.local)
 * and the user's browser vault via same-window postMessage on the BrainDrop origin.
 * Zero serverless cold-start loss and zero multi-user privacy leakage.
 */

const VAULT_TOKEN_STORAGE_KEY = "braindrop_vault_sync_token";

export interface ExtensionBridgedClip {
  id: string;
  text: string;
  sourceUrl?: string;
  sourceTitle?: string;
  tags?: string[];
  summary?: string;
  createdAt?: string;
  timestamp?: number;
}

function generateRandomVaultToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `bdv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 16)}`;
}

export function getOrCreateVaultSyncToken(): string {
  if (typeof window === "undefined") return "";
  try {
    let existing = window.localStorage.getItem(VAULT_TOKEN_STORAGE_KEY);
    if (!existing || existing.length < 16) {
      existing = generateRandomVaultToken();
      window.localStorage.setItem(VAULT_TOKEN_STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return "";
  }
}

/**
 * Announces this browser's private vault token & origin to the installed BrainDrop extension
 * and requests any clips stored in chrome.storage.local directly over postMessage.
 */
export function requestClipsFromExtensionBridge(
  timeoutMs = 550
): Promise<ExtensionBridgedClip[]> {
  if (typeof window === "undefined") return Promise.resolve([]);

  const vaultToken = getOrCreateVaultSyncToken();

  return new Promise((resolve) => {
    let settled = false;

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      window.removeEventListener("message", onMessage);
      resolve([]);
    }, timeoutMs);

    function onMessage(event: MessageEvent) {
      if (event.source !== window) return;
      const data = event.data;
      if (
        !data ||
        data.source !== "braindrop-extension" ||
        data.type !== "BRAINDROP_EXTENSION_CLIPS_PAYLOAD"
      ) {
        return;
      }

      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);

      const clips = Array.isArray(data.clips)
        ? (data.clips as ExtensionBridgedClip[])
        : [];
      resolve(clips);
    }

    window.addEventListener("message", onMessage);

    window.postMessage(
      {
        source: "braindrop-web",
        type: "BRAINDROP_REQUEST_EXTENSION_CLIPS",
        vaultToken,
        vaultOrigin: window.location.origin,
      },
      window.location.origin
    );
  });
}
