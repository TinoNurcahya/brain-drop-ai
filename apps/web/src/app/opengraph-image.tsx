import { ImageResponse } from "next/og";

export const alt = "BrainDrop AI — Your Second Brain, On-Device";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          backgroundColor: "#FFFCF8",
          color: "#12110E",
          border: "1px solid #E5E0D6",
        }}
      >
        {/* Top Archival Brand Mark */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  backgroundColor: "#12110E",
                  color: "#FFFCF8",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "Georgia, serif",
                  fontSize: "28px",
                }}
              >
                B
              </div>
              <div style={{ display: "flex", gap: "4px" }}>
                <div
                  style={{
                    width: "12px",
                    height: "5px",
                    backgroundColor: "#E7E72B",
                  }}
                />
                <div
                  style={{
                    width: "12px",
                    height: "5px",
                    backgroundColor: "#12110E",
                  }}
                />
                <div
                  style={{
                    width: "12px",
                    height: "5px",
                    backgroundColor: "#ACA79E",
                  }}
                />
              </div>
            </div>

            <span
              style={{
                fontFamily: "Georgia, serif",
                fontSize: "28px",
                color: "#12110E",
              }}
            >
              BrainDrop AI
            </span>
          </div>

          <span
            style={{
              fontFamily: "monospace",
              fontSize: "18px",
              color: "#57544D",
            }}
          >
            brain.tinonurcahya.dev
          </span>
        </div>

        {/* Center Editorial Thesis */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "24px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontFamily: "Georgia, serif",
              fontSize: "72px",
              lineHeight: 1.06,
              letterSpacing: "-0.025em",
              color: "#12110E",
            }}
          >
            Your second brain, kept private on local silicon.
          </div>
          <div
            style={{
              fontSize: "26px",
              lineHeight: 1.45,
              color: "#57544D",
              maxWidth: "880px",
            }}
          >
            Chrome Built-in Gemini Nano · Sanitized Hybrid Cloud Synthesis ·
            Sovereign IndexedDB Vault & Leitner Recall Deck.
          </div>
        </div>

        {/* Bottom Hairline Telemetry Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            paddingTop: "24px",
            borderTop: "1px solid #E5E0D6",
            fontFamily: "monospace",
            fontSize: "18px",
            color: "#57544D",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "12px",
                height: "12px",
                backgroundColor: "#E7E72B",
                border: "1px solid #12110E",
              }}
            />
            <span style={{ color: "#12110E" }}>
              On-Device First · 0 Unmasked PII Bytes
            </span>
          </div>
          <span>Capture · Notes · Graph · Flashcards · Telemetry</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
