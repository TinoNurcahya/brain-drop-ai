// BrainDrop AI — Popup Script (MV3)

document.addEventListener("DOMContentLoaded", () => {
  const saveBtn = document.getElementById("save-btn");
  const panelBtn = document.getElementById("panel-btn");
  const textarea = document.getElementById("quick-clip");
  const clipCount = document.getElementById("clip-count");
  const noteCount = document.getElementById("note-count");
  const endpointSelect = document.getElementById("endpoint-select");
  const statusLine = document.getElementById("status-line");
  const openVaultLink = document.getElementById("open-vault-link");

  function setStatus(message) {
    if (statusLine) statusLine.textContent = message;
  }

  function updateVaultLink(endpoint) {
    const base = endpoint || "https://brain.tinonurcahya.dev";
    if (openVaultLink) {
      openVaultLink.href = `${base}/notes`;
    }
  }

  function refreshStats() {
    chrome.storage.local.get(["clips", "vaultBaseUrl"], (result) => {
      const clips = Array.isArray(result.clips) ? result.clips : [];
      const today = new Date().toDateString();
      const todayClips = clips.filter(
        (c) => new Date(c.timestamp).toDateString() === today
      );
      clipCount.textContent = String(todayClips.length);
      noteCount.textContent = String(clips.length);

      const savedEndpoint = result.vaultBaseUrl || "";
      if (endpointSelect) {
        endpointSelect.value = savedEndpoint;
      }
      updateVaultLink(savedEndpoint);
    });
  }

  refreshStats();

  // Persist user-selected sync target (Auto / Production / Localhost)
  endpointSelect?.addEventListener("change", () => {
    const nextUrl = endpointSelect.value;
    chrome.runtime.sendMessage(
      { type: "SET_VAULT_ENDPOINT", vaultBaseUrl: nextUrl },
      () => {
        updateVaultLink(nextUrl);
        setStatus(
          nextUrl
            ? `Sync target set to ${nextUrl.replace(/^https?:\/\//, "")}`
            : "Sync target set to Auto (Live -> Localhost)"
        );
      }
    );
  });

  // Save quick note with active tab provenance when available
  saveBtn?.addEventListener("click", async () => {
    const text = textarea.value.trim();
    if (!text) return;

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    let sourceUrl = "";
    let sourceTitle = "Quick Note";
    try {
      const [activeTab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (activeTab?.url && /^https?:\/\//i.test(activeTab.url)) {
        sourceUrl = activeTab.url;
        sourceTitle = activeTab.title || "Quick Note";
      }
    } catch {
      // Optional provenance
    }

    chrome.runtime.sendMessage(
      {
        type: "CLIP_TEXT",
        text,
        sourceUrl,
        sourceTitle,
      },
      (response) => {
        saveBtn.disabled = false;
        if (response?.success) {
          textarea.value = "";
          saveBtn.textContent = "Saved";
          setStatus(
            response.synced
              ? `Synced to ${(response.endpoint || "").replace(/^https?:\/\//, "")}`
              : "Stored locally — click Sync in /capture when online"
          );
          refreshStats();
          setTimeout(() => {
            saveBtn.textContent = "Save to Local Vault";
          }, 1500);
        } else {
          saveBtn.textContent = "Save to Local Vault";
          setStatus("Could not save clip.");
        }
      }
    );
  });

  // Open persistent Chrome Side Panel for current tab
  panelBtn?.addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "OPEN_SIDE_PANEL" }, () => {
      window.close();
    });
  });
});
