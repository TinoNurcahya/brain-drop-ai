// BrainDrop AI — Side Panel Script (XSS-safe DOM rendering)

const container = document.getElementById("clips-container");
const searchInput = document.getElementById("search");
const clipCounter = document.getElementById("clip-counter");
const syncBtn = document.getElementById("sync-btn");

function formatTime(timestamp) {
  const diff = Date.now() - timestamp;
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

function renderEmpty(isFiltered) {
  container.textContent = "";
  const wrap = document.createElement("div");
  wrap.className = "empty";

  const title = document.createElement("div");
  title.className = "empty-title";
  title.textContent = isFiltered ? "No matching clips" : "No clips saved yet";

  const sub = document.createElement("p");
  sub.className = "empty-sub";
  sub.textContent = isFiltered
    ? "Try another keyword or clear your search filter."
    : 'Highlight any passage on a webpage and click "Clip to BrainDrop".';

  wrap.appendChild(title);
  wrap.appendChild(sub);
  container.appendChild(wrap);
}

function renderClips(clips, isFiltered) {
  if (clipCounter) {
    clipCounter.textContent = String(clips.length);
  }

  if (!clips || clips.length === 0) {
    renderEmpty(isFiltered);
    return;
  }

  container.textContent = "";

  for (const clip of clips) {
    const card = document.createElement("article");
    card.className = "clip";

    const head = document.createElement("div");
    head.className = "clip-head";

    const hasSafeHttpUrl =
      typeof clip.sourceUrl === "string" &&
      /^https?:\/\//i.test(clip.sourceUrl);

    if (hasSafeHttpUrl) {
      const link = document.createElement("a");
      link.className = "clip-source";
      link.href = clip.sourceUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = clip.sourceTitle || clip.sourceUrl;
      head.appendChild(link);
    } else {
      const span = document.createElement("span");
      span.className = "clip-source";
      span.textContent = clip.sourceTitle || "Quick Note";
      head.appendChild(span);
    }

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "clip-delete";
    delBtn.textContent = "Remove";
    delBtn.setAttribute("aria-label", "Remove clip");
    delBtn.addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "DELETE_CLIP", id: clip.id }, () => {
        loadClips(searchInput.value);
      });
    });
    head.appendChild(delBtn);

    const body = document.createElement("p");
    body.className = "clip-text";
    body.textContent = clip.text || "";

    const meta = document.createElement("div");
    meta.className = "clip-meta";

    const words = (clip.text || "").trim().split(/\s+/).filter(Boolean).length;
    const leftMeta = document.createElement("span");
    leftMeta.textContent = `${formatTime(clip.timestamp)} · ${words} words`;

    const syncTag = document.createElement("span");
    syncTag.className = `sync-dot ${clip.synced ? "is-synced" : ""}`;
    const dot = document.createElement("i");
    const statusText = document.createElement("span");
    statusText.textContent = clip.synced ? "Synced" : "Local";
    syncTag.appendChild(dot);
    syncTag.appendChild(statusText);

    meta.appendChild(leftMeta);
    meta.appendChild(syncTag);

    card.appendChild(head);
    card.appendChild(body);
    card.appendChild(meta);
    container.appendChild(card);
  }
}

function loadClips(filter = "") {
  chrome.runtime.sendMessage({ type: "GET_CLIPS" }, (response) => {
    let clips = Array.isArray(response?.clips) ? response.clips : [];
    const q = filter.trim().toLowerCase();
    if (q) {
      clips = clips.filter(
        (c) =>
          (c.text || "").toLowerCase().includes(q) ||
          (c.sourceTitle || "").toLowerCase().includes(q) ||
          (c.sourceUrl || "").toLowerCase().includes(q)
      );
    }
    renderClips(clips, Boolean(q));
  });
}

loadClips();

searchInput?.addEventListener("input", (e) => {
  loadClips(e.target.value);
});

syncBtn?.addEventListener("click", () => {
  syncBtn.disabled = true;
  syncBtn.textContent = "Syncing...";
  chrome.runtime.sendMessage({ type: "SYNC_PENDING_CLIPS" }, (res) => {
    syncBtn.disabled = false;
    const count = res?.syncedCount || 0;
    syncBtn.textContent = count > 0 ? `Synced (${count})` : "Up to date";
    loadClips(searchInput.value);
    setTimeout(() => {
      syncBtn.textContent = "Sync Pending";
    }, 1800);
  });
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.clips) {
    loadClips(searchInput.value);
  }
});
