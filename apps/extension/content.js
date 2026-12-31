// BrainDrop AI — Content Script
// 1. Sharp 0px archival floating "Clip to BrainDrop" action on text selection (60-30-10 compliant)
// 2. Trusted-origin direct vault bridge on BrainDrop Web App (100% private client-side clip transfer)

let clipButton = null;

const DEFAULT_TRUSTED_ORIGINS = new Set([
  "https://brain.tinonurcahya.dev",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

function isBrainDropWebOrigin() {
  const origin = window.location.origin;
  if (DEFAULT_TRUSTED_ORIGINS.has(origin)) return true;
  // Also recognize BrainDrop workspace markers on self-hosted / preview deployments
  return Boolean(
    document.querySelector('meta[property="og:site_name"][content="BrainDrop AI"]') ||
      document.title.includes("BrainDrop AI")
  );
}

function setupDirectVaultBridge() {
  if (!isBrainDropWebOrigin()) return;

  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    if (event.origin !== window.location.origin) return;

    const data = event.data;
    if (!data || data.source !== "braindrop-web") return;

    if (data.type === "BRAINDROP_REQUEST_EXTENSION_CLIPS") {
      if (typeof data.vaultToken === "string" && data.vaultToken.length >= 16) {
        chrome.runtime.sendMessage({
          type: "PAIR_VAULT_TOKEN",
          vaultToken: data.vaultToken,
          vaultOrigin: window.location.origin,
        });
      }

      chrome.runtime.sendMessage({ type: "GET_CLIPS" }, (response) => {
        const clips = Array.isArray(response?.clips) ? response.clips : [];
        window.postMessage(
          {
            source: "braindrop-extension",
            type: "BRAINDROP_EXTENSION_CLIPS_PAYLOAD",
            clips,
          },
          window.location.origin
        );

        const unsyncedIds = clips
          .filter((c) => c && c.id && !c.synced)
          .map((c) => c.id);
        if (unsyncedIds.length > 0) {
          chrome.runtime.sendMessage({
            type: "MARK_CLIPS_SYNCED",
            ids: unsyncedIds,
          });
        }
      });
    }
  });
}

setupDirectVaultBridge();

function createClipButton() {
  if (clipButton) return clipButton;

  clipButton = document.createElement("button");
  clipButton.id = "braindrop-clip-button";
  clipButton.type = "button";
  clipButton.setAttribute("aria-label", "Clip selected text to BrainDrop");

  const mark = document.createElement("span");
  mark.className = "bd-clip-mark";
  mark.textContent = "B";

  const label = document.createElement("span");
  label.textContent = "Clip to BrainDrop";

  clipButton.appendChild(mark);
  clipButton.appendChild(label);

  clipButton.addEventListener("mousedown", (e) => {
    // Prevent losing the active text selection before click fires
    e.preventDefault();
  });
  clipButton.addEventListener("click", handleClip);

  document.body.appendChild(clipButton);
  return clipButton;
}

function handleClip() {
  const selection = window.getSelection();
  const text = selection?.toString().trim();

  if (!text) return;

  let selectedHtml = "";
  try {
    const range = selection.getRangeAt(0);
    const div = document.createElement("div");
    div.appendChild(range.cloneContents());
    selectedHtml = div.innerHTML;
  } catch {
    // Plain text fallback is always available
  }

  chrome.runtime.sendMessage(
    {
      type: "CLIP_TEXT",
      text,
      selectedHtml,
      sourceUrl: window.location.href,
      sourceTitle: document.title,
    },
    (response) => {
      if (response?.success) {
        showNotification(
          response.synced
            ? "Clipped & synced to BrainDrop"
            : "Clipped locally — auto-imports when you open BrainDrop"
        );
      }
    }
  );

  hideClipButton();
}

function showNotification(message) {
  const existing = document.getElementById("braindrop-clip-toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.id = "braindrop-clip-toast";
  toast.setAttribute("role", "status");

  const dot = document.createElement("span");
  dot.className = "bd-toast-dot";

  const textSpan = document.createElement("span");
  textSpan.textContent = message;

  toast.appendChild(dot);
  toast.appendChild(textSpan);
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("is-fading");
    setTimeout(() => toast.remove(), 260);
  }, 2200);
}

function showClipButton(x, y) {
  const button = createClipButton();
  const safeX = Math.max(12, Math.min(window.scrollX + window.innerWidth - 176, x));
  const safeY = Math.max(window.scrollY + 12, y - 42);
  button.style.left = `${safeX}px`;
  button.style.top = `${safeY}px`;
  button.style.display = "inline-flex";
}

function hideClipButton() {
  if (clipButton) {
    clipButton.style.display = "none";
  }
}

document.addEventListener("mouseup", (e) => {
  if (clipButton && (e.target === clipButton || clipButton.contains(e.target))) {
    return;
  }

  setTimeout(() => {
    const selection = window.getSelection();
    const text = selection?.toString().trim();

    if (text && text.length > 5 && selection.rangeCount > 0) {
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        showClipButton(
          rect.left + window.scrollX + rect.width / 2 - 76,
          rect.top + window.scrollY
        );
      }
    } else {
      hideClipButton();
    }
  }, 10);
});

document.addEventListener("mousedown", (e) => {
  if (clipButton && e.target !== clipButton && !clipButton.contains(e.target)) {
    hideClipButton();
  }
});
