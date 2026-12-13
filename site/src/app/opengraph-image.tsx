import { ImageResponse } from "next/og";

export const alt = "Onboard: repository answers that cite a file and line, or abstain.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraph() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#141715", color: "#E6E9E2", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 44, fontWeight: 700 }}>
          <svg width="64" height="64" viewBox="0 0 32 32"><path d="M2 27 L12 11 L17 18 L21 13 L30 27 Z" fill="#4C5E4F" /><path d="M12 11 L17 18 L14.5 21.5 L9 15.8 Z" fill="#A3D98C" /><path d="M21 13 V4.5 L26 6.5 L21 8.5" fill="none" stroke="#A3D98C" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" /><circle cx="21" cy="13" r="1.9" fill="#E6E9E2" /></svg>
          Onboard
        </div>
        <div style={{ display: "flex", fontSize: 64, fontWeight: 700, lineHeight: 1.1, maxWidth: 980 }}>Ask a repository how to start. Every answer cites a file and line.</div>
        <svg width="1056" height="120" viewBox="0 0 1056 120"><path d="M0 120 L140 50 L250 90 L400 20 L560 80 L700 40 L860 95 L1056 30 L1056 120 Z" fill="#354038" /><path d="M0 120 L180 85 L330 110 L520 70 L700 105 L900 75 L1056 100 L1056 120 Z" fill="#1E231E" /></svg>
      </div>
    ),
    size,
  );
}
