// BrainDrop AI — Extension Background Service Worker (Manifest V3)
// Supports private per-vault token pairing + direct client bridge + configurable endpoint

const DEFAULT_ENDPOINTS = [
  "https://brain.tinonurcahya.dev",
  "http://localhost:3000",
];

function normalizeBaseUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  return rawUrl.trim().replace(/\/+$/, "");
}

function getStoredSyncConfig() {
  return new Promise((resolve) => {
    chrome.storage.local.get(["vaultBaseUrl", "vaultToken"], (res) => {
      resolve({
        vaultBaseUrl: normalizeBaseUrl(res.vaultBaseUrl || ""),
        vaultToken: typeof res.vaultToken === "string" ? res.vaultToken : "",
      });
    });
  });
}

// Enable side panel cleanly without blocking popup action
chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: false })?.catch(() => {});

// Context menu for clipping highlighted text
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "braindrop-clip",
      title: "Clip to BrainDrop",
      contexts: ["selection"],
    });
  });
});

// Push a clip to the paired BrainDrop web app endpoint (isolated via X-Vault-Token)
async function syncToWebApp(clip) {
  const { vaultBaseUrl, vaultToken } = await getStoredSyncConfig();
  if (!vaultToken || vaultToken.length < 16) {
    // Stored safely in chrome.storage.local; direct content-script bridge imports it on next vault visit
    return { synced: false, endpoint: vaultBaseUrl || DEFAULT_ENDPOINTS[0] };
  }

  const candidates = vaultBaseUrl ? [vaultBaseUrl] : DEFAULT_ENDPOINTS;

  for (const baseUrl of candidates) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${baseUrl}/api/clips`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Vault-Token": vaultToken,
        },
        body: JSON.stringify(clip),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        return { synced: true, endpoint: baseUrl };
      }
    } catch {
      // Remain safely queued in chrome.storage.local for direct client bridge transfer
    }
  }

  return { synced: false, endpoint: vaultBaseUrl || DEFAULT_ENDPOINTS[0] };
}

function saveClipRecord(clip) {
  return new Promise((resolve) => {
    chrome.storage.local.get(["clips"], (result) => {
      const clips = Array.isArray(result.clips) ? result.clips : [];
      const next = [clip, ...clips].slice(0, 200);
      chrome.storage.local.set({ clips: next }, () => resolve(next));
    });
  });
}

function updateClipSyncStatus(clipIds, synced) {
  const idSet = new Set(Array.isArray(clipIds) ? clipIds : [clipIds]);
  return new Promise((resolve) => {
    chrome.storage.local.get(["clips"], (result) => {
      const clips = Array.isArray(result.clips) ? result.clips : [];
      const next = clips.map((c) => (idSet.has(c.id) ? { ...c, synced } : c));
      chrome.storage.local.set({ clips: next }, () => resolve(next));
    });
  });
}

// Context menu click handler
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "braindrop-clip" && info.selectionText) {
    const nowIso = new Date().toISOString();
    const clip = {
      id: `clip-${Date.now()}`,
      text: info.selectionText.trim(),
      sourceUrl: tab?.url || "",
      sourceTitle: tab?.title || "Web Clip",
      tags: ["web-clip"],
      timestamp: Date.now(),
      createdAt: nowIso,
      synced: false,
    };

    await saveClipRecord(clip);
    const result = await syncToWebApp(clip);
    if (result.synced) {
      await updateClipSyncStatus(clip.id, true);
    }
  }
});

// Message bridge for popup, side panel, and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "CLIP_TEXT") {
    const text = (message.text || "").trim();
    if (!text) {
      sendResponse({ success: false, error: "Empty clip text" });
      return true;
    }

    const nowIso = new Date().toISOString();
    const clip = {
      id: `clip-${Date.now()}`,
      text,
      sourceUrl: message.sourceUrl || "",
      sourceTitle: message.sourceTitle || "Quick Note",
      selectedHtml: message.selectedHtml || "",
      tags:
        Array.isArray(message.tags) && message.tags.length > 0
          ? message.tags
          : ["web-clip"],
      timestamp: Date.now(),
      createdAt: nowIso,
      synced: false,
    };

    (async () => {
      await saveClipRecord(clip);
      const syncResult = await syncToWebApp(clip);
      if (syncResult.synced) {
        await updateClipSyncStatus(clip.id, true);
        clip.synced = true;
      }
      sendResponse({
        success: true,
        clip,
        synced: syncResult.synced,
        endpoint: syncResult.endpoint,
      });
    })();

    return true;
  }

  if (message.type === "PAIR_VAULT_TOKEN") {
    const cleanToken =
      typeof message.vaultToken === "string" ? message.vaultToken.trim() : "";
    const updates = {};
    if (cleanToken.length >= 16) {
      updates.vaultToken = cleanToken;
    }
    chrome.storage.local.get(["vaultBaseUrl"], (existing) => {
      if (
        !existing.vaultBaseUrl &&
        typeof message.vaultOrigin === "string" &&
        /^https?:\/\//i.test(message.vaultOrigin)
      ) {
        updates.vaultBaseUrl = normalizeBaseUrl(message.vaultOrigin);
      }
      chrome.storage.local.set(updates, () => {
        sendResponse({ success: true });
      });
    });
    return true;
  }

  if (message.type === "MARK_CLIPS_SYNCED") {
    const ids = Array.isArray(message.ids) ? message.ids : [];
    updateClipSyncStatus(ids, true).then(() => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.type === "GET_CLIPS") {
    chrome.storage.local.get(["clips", "vaultBaseUrl"], (result) => {
      sendResponse({
        clips: Array.isArray(result.clips) ? result.clips : [],
        vaultBaseUrl: normalizeBaseUrl(result.vaultBaseUrl || ""),
      });
    });
    return true;
  }

  if (message.type === "DELETE_CLIP") {
    chrome.storage.local.get(["clips"], (result) => {
      const clips = Array.isArray(result.clips) ? result.clips : [];
      const next = clips.filter((c) => c.id !== message.id);
      chrome.storage.local.set({ clips: next }, () => {
        sendResponse({ success: true, clips: next });
      });
    });
    return true;
  }

  if (message.type === "SYNC_PENDING_CLIPS") {
    (async () => {
      const storage = await new Promise((resolve) =>
        chrome.storage.local.get(["clips"], resolve)
      );
      const clips = Array.isArray(storage.clips) ? storage.clips : [];
      let syncedCount = 0;

      for (const clip of clips) {
        if (clip.synced) continue;
        const res = await syncToWebApp(clip);
        if (res.synced) {
          await updateClipSyncStatus(clip.id, true);
          syncedCount += 1;
        } else {
          break;
        }
      }

      sendResponse({ success: true, syncedCount });
    })();
    return true;
  }

  if (message.type === "SET_VAULT_ENDPOINT") {
    const clean = normalizeBaseUrl(message.vaultBaseUrl || "");
    chrome.storage.local.set({ vaultBaseUrl: clean }, () => {
      sendResponse({ success: true, vaultBaseUrl: clean });
    });
    return true;
  }

  if (message.type === "OPEN_SIDE_PANEL") {
    (async () => {
      try {
        let tabId = sender.tab?.id;
        if (!tabId) {
          const [activeTab] = await chrome.tabs.query({
            active: true,
            currentWindow: true,
          });
          tabId = activeTab?.id;
        }
        if (tabId && chrome.sidePanel?.open) {
          await chrome.sidePanel.open({ tabId });
        }
        sendResponse({ success: true });
      } catch {
        sendResponse({ success: false });
      }
    })();
    return true;
  }
});
