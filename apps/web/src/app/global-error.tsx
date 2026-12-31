"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          backgroundColor: "#FFFCF8",
          color: "#12110E",
          fontFamily: "system-ui, -apple-system, sans-serif",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <div style={{ maxWidth: "460px", textAlign: "center" }}>
          <h1
            style={{
              fontFamily: "Georgia, serif",
              fontSize: "32px",
              fontWeight: 400,
              margin: "0 0 12px",
            }}
          >
            BrainDrop Vault Recovery
          </h1>
          <p
            style={{
              fontSize: "16px",
              lineHeight: 1.6,
              color: "#57544D",
              margin: "0 0 24px",
            }}
          >
            An unexpected layout error occurred. Your local IndexedDB notes and
            study cards have not been modified.
          </p>
          <div
            style={{
              display: "flex",
              gap: "12px",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              onClick={() => reset()}
              style={{
                height: "40px",
                padding: "0 20px",
                backgroundColor: "#12110E",
                color: "#FFFCF8",
                border: "1px solid #12110E",
                borderRadius: 0,
                fontSize: "14px",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Reload Workspace
            </button>
            <a
              href="/notes"
              style={{
                height: "40px",
                padding: "0 20px",
                backgroundColor: "transparent",
                color: "#12110E",
                border: "1px solid #E5E0D6",
                borderRadius: 0,
                fontSize: "14px",
                fontWeight: 500,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              Open Notes
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
