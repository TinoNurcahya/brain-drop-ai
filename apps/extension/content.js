// BrainDrop AI — Content Script
// Sharp 0px archival floating "Clip to BrainDrop" action on text selection (60-30-10 compliant)

let clipButton = null;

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
            : "Clipped locally in extension"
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
