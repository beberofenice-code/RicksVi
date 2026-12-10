// Crisp DOM overlay layer rendered ABOVE <ThreeCanvas> so WebGL Bokeh DOF & Bloom never blur UI/text.
//   - <PopCaptions>: Rick's Clips bold uppercase 1–3 word captions with active yellow (#FFD23F) highlight & pop-in
//   - <StampOverlay>: Big comic pop-up stamps ("£946!", "FRYSCRAPER!", "37 FLOORS", etc.)
//   - <FlashOverlay>: White flash punch right after the hook line
//   - <CameraHUD>: Optional diegetic news/dashcam/CCTV HUD
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { WordTiming } from "../characters/types";

export interface CaptionChunk {
  words: WordTiming[];
  s: number;
  e: number;
}

export interface ComicStamp {
  text: string;
  subtext?: string;
  startFrame: number;
  endFrame: number;
  color?: string;
  tiltDeg?: number;
  topPct?: number;
}

/** Group word timings into punchy 1–3 word Rick's Clips chunks. */
export function groupCaptionChunks(words: WordTiming[], maxWords = 3, maxChars = 16): CaptionChunk[] {
  const chunks: CaptionChunk[] = [];
  let buf: WordTiming[] = [];
  const flush = () => {
    if (!buf.length) return;
    chunks.push({
      words: [...buf],
      s: buf[0].s,
      e: buf[buf.length - 1].e,
    });
    buf = [];
  };

  for (const w of words) {
    const nextText = [...buf, w].map((x) => x.w).join(" ");
    const gap = buf.length ? w.s - buf[buf.length - 1].e : 0;
    const prevEnd = buf.length ? /[.!?,;:—]$/.test(buf[buf.length - 1].w) : false;
    if (buf.length >= maxWords || nextText.length > maxChars || gap > 0.28 || prevEnd) {
      flush();
    }
    buf.push(w);
  }
  flush();
  return chunks;
}

export const PopCaptions: React.FC<{
  words?: WordTiming[];
  enabled?: boolean;
  staticText?: string;
  staticHighlightIndex?: number;
  bottomPct?: number;
}> = ({ words = [], enabled = true, staticText, staticHighlightIndex = -1, bottomPct = 17.5 }) => {
  const f = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  if (!enabled) return null;

  const k = width / 720;
  const fontSize = Math.round(52 * k);
  const strokePx = Math.round(13 * k);

  let renderedWords: { text: string; active: boolean }[] = [];
  let popScale = 1.0;

  if (staticText) {
    renderedWords = staticText.split(/\s+/).map((w, i) => ({
      text: w.toUpperCase(),
      active: i === staticHighlightIndex,
    }));
  } else {
    const chunks = groupCaptionChunks(words, 3, 16);
    if (!chunks.length) return null;
    const t = f / fps;
    const activeChunk = chunks.find((c) => t >= c.s && t < c.e + 0.08);
    if (!activeChunk) return null;
    const ageF = Math.max(0, (t - activeChunk.s) * fps);
    popScale = ageF < 3.5 ? 1.12 - 0.12 * (ageF / 3.5) : 1.0;
    renderedWords = activeChunk.words.map((w) => ({
      text: w.w.toUpperCase(),
      active: t >= w.s && t < w.e + 0.04,
    }));
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          bottom: `${bottomPct}%`,
          left: Math.round(24 * k),
          right: Math.round(24 * k),
          display: "flex",
          justifyContent: "center",
          flexWrap: "wrap",
          gap: Math.round(12 * k),
          transform: `scale(${popScale.toFixed(3)})`,
        }}
      >
        {renderedWords.map((rw, idx) => (
          <span
            key={idx}
            style={{
              fontFamily: "'Montserrat', 'Poppins', 'Inter', 'Arial Black', sans-serif",
              fontWeight: 900,
              fontSize,
              lineHeight: 1.05,
              color: rw.active ? "#FFD23F" : "#FFFFFF",
              WebkitTextStroke: `${strokePx}px #08080C`,
              paintOrder: "stroke fill",
              letterSpacing: "-0.02em",
              textShadow: `0 ${Math.round(5 * k)}px ${Math.round(14 * k)}px rgba(0,0,0,0.82)`,
            }}
          >
            {rw.text}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const StampOverlay: React.FC<{ stamps: ComicStamp[] }> = ({ stamps }) => {
  const f = useCurrentFrame();
  const { width } = useVideoConfig();
  const active = stamps.find((s) => f >= s.startFrame && f < s.endFrame);
  if (!active) return null;

  const k = width / 720;
  const age = f - active.startFrame;
  const scale = age < 5 ? 0.55 + 0.58 * (age / 5) : age < 9 ? 1.13 - 0.13 * ((age - 5) / 4) : 1.0;
  const tilt = active.tiltDeg ?? -4;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: `${active.topPct ?? 14}%`,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          transform: `scale(${scale.toFixed(3)}) rotate(${tilt}deg)`,
        }}
      >
        <div
          style={{
            fontFamily: "'Montserrat', 'Arial Black', sans-serif",
            fontWeight: 900,
            fontSize: Math.round(68 * k),
            color: active.color ?? "#FFD23F",
            WebkitTextStroke: `${Math.round(14 * k)}px #0b0b10`,
            paintOrder: "stroke fill",
            textShadow: `0 ${Math.round(8 * k)}px ${Math.round(20 * k)}px rgba(0,0,0,0.75)`,
            letterSpacing: "0.02em",
          }}
        >
          {active.text}
        </div>
        {active.subtext && (
          <div
            style={{
              marginTop: Math.round(4 * k),
              padding: `${Math.round(4 * k)}px ${Math.round(14 * k)}px`,
              backgroundColor: "rgba(12,12,18,0.82)",
              border: `${Math.round(2 * k)}px solid rgba(255,210,63,0.85)`,
              borderRadius: Math.round(8 * k),
              fontFamily: "'Montserrat', sans-serif",
              fontWeight: 800,
              fontSize: Math.round(22 * k),
              color: "#ffffff",
              letterSpacing: "0.08em",
            }}
          >
            {active.subtext}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

export const FlashOverlay: React.FC<{ flashFrames: number[]; durationFrames?: number }> = ({
  flashFrames,
  durationFrames = 7,
}) => {
  const f = useCurrentFrame();
  let opacity = 0;
  for (const ff of flashFrames) {
    const df = f - ff;
    if (df >= 0 && df < durationFrames) {
      opacity = Math.max(opacity, (1 - df / durationFrames) * 0.92);
    }
  }
  if (opacity <= 0.01) return null;
  return <AbsoluteFill style={{ pointerEvents: "none", backgroundColor: "#ffffff", opacity }} />;
};

export const CameraHUD: React.FC<{
  enabled?: boolean;
  label?: string;
  timestamp?: string;
}> = ({ enabled = false, label = "EASTCHEAP  CAM-04", timestamp = "2013/09/02  13:14:" }) => {
  const f = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  if (!enabled) return null;

  const k = width / 720;
  const sec = String(Math.floor(f / fps) % 60).padStart(2, "0");
  const blink = Math.floor(f / 15) % 2 === 0;
  const pad = Math.round(26 * k);
  const br = Math.round(22 * k);
  const bw = `${Math.max(2, Math.round(3 * k))}px solid rgba(255,255,255,0.72)`;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        fontFamily: "'JetBrains Mono', 'DejaVu Sans Mono', monospace",
        color: "#f4f7fb",
      }}
    >
      <div style={{ position: "absolute", top: pad, left: pad, width: br, height: br, borderTop: bw, borderLeft: bw }} />
      <div style={{ position: "absolute", top: pad, right: pad, width: br, height: br, borderTop: bw, borderRight: bw }} />
      <div style={{ position: "absolute", bottom: pad, left: pad, width: br, height: br, borderBottom: bw, borderLeft: bw }} />
      <div style={{ position: "absolute", bottom: pad, right: pad, width: br, height: br, borderBottom: bw, borderRight: bw }} />
      <div
        style={{
          position: "absolute",
          top: Math.round(40 * k),
          left: Math.round(44 * k),
          display: "flex",
          alignItems: "center",
          gap: Math.round(8 * k),
          fontSize: Math.round(18 * k),
          fontWeight: 800,
          textShadow: "0 2px 6px rgba(0,0,0,0.9)",
        }}
      >
        <div
          style={{
            width: Math.round(12 * k),
            height: Math.round(12 * k),
            borderRadius: "50%",
            backgroundColor: blink ? "#ff2c2c" : "#5a1414",
            boxShadow: blink ? "0 0 10px #ff2c2c" : "none",
          }}
        />
        <span>REC</span>
      </div>
      <div
        style={{
          position: "absolute",
          top: Math.round(40 * k),
          right: Math.round(44 * k),
          fontSize: Math.round(16 * k),
          fontWeight: 700,
          textShadow: "0 2px 6px rgba(0,0,0,0.9)",
        }}
      >
        {label}
      </div>
      <div
        style={{
          position: "absolute",
          bottom: Math.round(40 * k),
          left: Math.round(44 * k),
          fontSize: Math.round(17 * k),
          fontWeight: 700,
          textShadow: "0 2px 6px rgba(0,0,0,0.9)",
        }}
      >
        {timestamp}
        {sec}
      </div>
    </AbsoluteFill>
  );
};
