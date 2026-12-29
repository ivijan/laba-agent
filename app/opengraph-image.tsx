import { ImageResponse } from "next/og";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/product";

export const alt = `${PRODUCT_NAME} — ${PRODUCT_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{
      display: "flex", width: "100%", height: "100%", position: "relative", overflow: "hidden",
      alignItems: "center", background: "linear-gradient(125deg, #10233b 0%, #16314c 62%, #1b3854 100%)",
      color: "#f6fbff", fontFamily: "Arial, sans-serif", padding: "72px 84px",
    }}>
      <div style={{ position: "absolute", right: -80, top: -240, width: 620, height: 620, borderRadius: 310, border: "1px solid rgba(53,208,204,.28)" }} />
      <div style={{ position: "absolute", right: 12, bottom: -315, width: 570, height: 570, borderRadius: 285, border: "1px solid rgba(255,255,255,.12)" }} />
      <div style={{ display: "flex", flexDirection: "column", position: "relative", maxWidth: 980 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, color: "#35d0cc", fontSize: 24, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase" }}>
          <span style={{ width: 40, height: 3, background: "#35d0cc" }} />DORADCA SKLEPU Z GRAMI
        </div>
        <div style={{ marginTop: 38, fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{PRODUCT_NAME}</div>
        <div style={{ marginTop: 26, maxWidth: 900, color: "#35d0cc", fontSize: 52, fontWeight: 700, lineHeight: 1.08 }}>{PRODUCT_TAGLINE}</div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 44, color: "rgba(246,251,255,.72)", fontSize: 23 }}>Pomoc w wyborze gry i akcesoriów do Twojej platformy</div>
      </div>
    </div>,
    { ...size },
  );
}
