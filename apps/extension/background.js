// BrainDrop AI — Extension Background Service Worker (Manifest V3)
// Supports configurable vault endpoint (Production live URL, Localhost dev, or custom)

const DEFAULT_ENDPOINTS = [
  "https://brain.tinonurcahya.dev",
  "http://localhost:3000",
];

function normalizeBaseUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  return rawUrl.trim().replace(/\/+$/, "");
}

function getStoredEndpoint() {
  return new Promise((resolve) => {
    chrome.storage.local.get(["vaultBaseUrl"], (res) => {
      resolve(normalizeBaseUrl(res.vaultBaseUrl || ""));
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

// Push a clip to the active BrainDrop web app endpoint with automatic fallback
async function syncToWebApp(clip) {
  const preferred = await getStoredEndpoint();
  const candidates = preferred
    ? [preferred]
    : DEFAULT_ENDPOINTS;

  for (const baseUrl of candidates) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${baseUrl}/api/clips`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clip),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        return { synced: true, endpoint: baseUrl };
      }
    } catch {
      // Try next candidate or stay safely queued in chrome.storage.local
    }
  }

  return { synced: false, endpoint: preferred || DEFAULT_ENDPOINTS[0] };
}

function saveClipRecord(clip) {
  return new Promise((resolve) => {
    chrome.storage.local.get(["clips"], (result) => {
      const clips = Array.isArray(result.clips) ? result.clips : [];
      const next = [clip, ...clips].slice(0, 100);
      chrome.storage.local.set({ clips: next }, () => resolve(next));
    });
  });
}

function updateClipSyncStatus(clipId, synced) {
  return new Promise((resolve) => {
    chrome.storage.local.get(["clips"], (result) => {
      const clips = Array.isArray(result.clips) ? result.clips : [];
      const next = clips.map((c) => (c.id === clipId ? { ...c, synced } : c));
      chrome.storage.local.set({ clips: next }, () => resolve(next));
    });
  });
}

// Context menu click handler
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "braindrop-clip" && info.selectionText) {
    const clip = {
      id: `clip-${Date.now()}`,
      text: info.selectionText.trim(),
      sourceUrl: tab?.url || "",
      sourceTitle: tab?.title || "Web Clip",
      tags: ["web-clip"],
      timestamp: Date.now(),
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

    const clip = {
      id: `clip-${Date.now()}`,
      text,
      sourceUrl: message.sourceUrl || "",
      sourceTitle: message.sourceTitle || "Quick Note",
      selectedHtml: message.selectedHtml || "",
      tags: Array.isArray(message.tags) && message.tags.length > 0 ? message.tags : ["web-clip"],
      timestamp: Date.now(),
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
