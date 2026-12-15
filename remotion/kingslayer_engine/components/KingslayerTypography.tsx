import React from "react";
import { interpolate, random } from "remotion";
import { expoOut } from "./KingslayerFX";

export const BackSandwichMegaText: React.FC<{
  text: string;
  localFrame: number;
  color?: string;
  scaleX?: number;
  fontSize?: number;
  yOffset?: number;
  rgbSplit?: boolean;
  rainbowFever?: boolean;
}> = ({
  text,
  localFrame,
  color = "#FFFFFF",
  scaleX = 0.52,
  fontSize = 270,
  yOffset = 0,
  rgbSplit = false,
  rainbowFever = false,
}) => {
  const prog = expoOut(localFrame / 4);
  const scale = interpolate(prog, [0, 1], [1.26, 1.0]);
  const splitPx = rgbSplit && localFrame < 4 ? (4 - localFrame) * 7 : 0;

  const baseStyle: React.CSSProperties = {
    fontFamily: "KaiseiExtra, serif",
    fontSize,
    fontWeight: 800,
    whiteSpace: "nowrap",
    lineHeight: 0.95,
    letterSpacing: "-0.04em",
    transform: `scaleX(${scaleX}) scale(${scale})`,
    transformOrigin: "center center",
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transform: `translateY(${yOffset}px)`,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {splitPx > 0 && (
        <>
          <div
            style={{
              ...baseStyle,
              position: "absolute",
              color: "#FF003C",
              transform: `translateX(${-splitPx}px) scaleX(${scaleX}) scale(${scale})`,
              opacity: 0.8,
              mixBlendMode: "screen",
            }}
          >
            {text}
          </div>
          <div
            style={{
              ...baseStyle,
              position: "absolute",
              color: "#00F0FF",
              transform: `translateX(${splitPx}px) scaleX(${scaleX}) scale(${scale})`,
              opacity: 0.8,
              mixBlendMode: "screen",
            }}
          >
            {text}
          </div>
        </>
      )}
      <div
        style={{
          ...baseStyle,
          ...(rainbowFever
            ? {
                backgroundImage:
                  "linear-gradient(105deg, #FFD700 0%, #FFF6A9 18%, #FF2A85 38%, #00F0FF 58%, #A8FF00 76%, #FFD700 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter:
                  "drop-shadow(0 0 18px rgba(255,215,0,0.85)) drop-shadow(6px 6px 0px #000000)",
              }
            : {
                color,
                textShadow: "6px 6px 0px rgba(0,0,0,0.65)",
              }),
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const SkewSlamText: React.FC<{
  text: string;
  localFrame: number;
  x?: string;
  y?: string;
  angle?: number;
  skew?: number;
  fontSize?: number;
  color?: string;
}> = ({
  text,
  localFrame,
  x = "65%",
  y = "58%",
  angle = -8,
  skew = -24,
  fontSize = 165,
  color = "#FFFFFF",
}) => {
  const prog = expoOut(localFrame / 3);
  const scale = interpolate(prog, [0, 1], [1.32, 1.0]);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) rotate(${angle}deg) skewX(${skew}deg) scaleX(0.54) scale(${scale})`,
        fontFamily: "KaiseiExtra, serif",
        fontSize,
        color,
        whiteSpace: "nowrap",
        lineHeight: 0.9,
        textShadow: "5px 5px 0px #000000, -2px -2px 0px #E60012",
        pointerEvents: "none",
      }}
    >
      {text}
    </div>
  );
};

export const BlackRibbonVerticalText: React.FC<{
  text: string;
  localFrame: number;
  left?: string;
  top?: string;
  ribbonColor?: string;
  textColor?: string;
  baseSize?: number;
}> = ({
  text,
  localFrame,
  left = "50%",
  top = "50%",
  ribbonColor = "#060608",
  textColor = "#FFFFFF",
  baseSize = 36,
}) => {
  const prog = expoOut(localFrame / 4);
  const clipBottom = interpolate(prog, [0, 1], [100, 0]);
  const chars = Array.from(text);

  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        transform: "translate(-50%, -50%)",
        backgroundColor: ribbonColor,
        padding: "16px 10px",
        borderTop: "3px solid #E60012",
        borderBottom: "3px solid #E60012",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        clipPath: `inset(0% 0% ${clipBottom}% 0%)`,
        boxShadow: "0 0 24px rgba(0,0,0,0.92)",
        pointerEvents: "none",
      }}
    >
      {chars.map((ch, i) => {
        const sizeMod = 0.84 + random(`rs-${text}-${i}`) * 0.36;
        const xOff = (random(`rx-${text}-${i}`) - 0.5) * 8;
        return (
          <span
            key={i}
            style={{
              fontFamily: "KaiseiBold, serif",
              fontSize: Math.round(baseSize * sizeMod),
              color: textColor,
              lineHeight: 1.04,
              display: "inline-block",
              transform: `translateX(${xOff}px) scaleX(0.74)`,
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};

// FIXED v2: Kingslayer 0:42-0:45 — Bold radial/clock-face dual circular typography tightly framing giant face close-up
export const DualRingCircularText: React.FC<{
  outerText: string;
  innerText: string;
  frame: number;
  cx?: number;
  cy?: number;
  outerR?: number;
  innerR?: number;
}> = ({
  outerText,
  innerText,
  frame,
  cx = 640,
  cy = 360,
  outerR = 310,
  innerR = 235,
}) => {
  const rotOuter = frame * 1.1;
  const rotInner = -frame * 1.6;
  const outerChars = Array.from(`${outerText}${outerText}`);
  const innerChars = Array.from(`${innerText}${innerText}`);

  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 1280 720"
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <g transform={`rotate(${rotOuter}, ${cx}, ${cy})`}>
        {outerChars.map((ch, i) => {
          const deg = (i / outerChars.length) * 360;
          const rad = (deg * Math.PI) / 180;
          const x = cx + Math.cos(rad) * outerR;
          const y = cy + Math.sin(rad) * outerR;
          return (
            <text
              key={`o-${i}`}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#FF0A24"
              stroke="#000000"
              strokeWidth="3"
              paintOrder="stroke"
              fontFamily="KaiseiExtra, serif"
              fontSize="48"
              transform={`rotate(${deg + 90}, ${x}, ${y})`}
            >
              {ch}
            </text>
          );
        })}
      </g>
      <g transform={`rotate(${rotInner}, ${cx}, ${cy})`}>
        {innerChars.map((ch, i) => {
          const deg = (i / innerChars.length) * 360;
          const rad = (deg * Math.PI) / 180;
          const x = cx + Math.cos(rad) * innerR;
          const y = cy + Math.sin(rad) * innerR;
          return (
            <text
              key={`i-${i}`}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#FFFFFF"
              stroke="#000000"
              strokeWidth="2.5"
              paintOrder="stroke"
              fontFamily="KaiseiExtra, serif"
              fontSize="40"
              transform={`rotate(${deg + 90}, ${x}, ${y})`}
            >
              {ch}
            </text>
          );
        })}
      </g>
    </svg>
  );
};

export const WideTrackLine: React.FC<{
  text: string;
  localFrame: number;
  y?: string;
  color?: string;
}> = ({ text, localFrame, y = "52%", color = "#FFFFFF" }) => {
  const tracking = interpolate(expoOut(localFrame / 18), [0, 1], [18, 46]);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: y,
        transform: "translateY(-50%)",
        textAlign: "center",
        fontFamily: "KaiseiBold, serif",
        fontSize: 32,
        color,
        letterSpacing: `${tracking}px`,
        textShadow: "0 0 12px rgba(0,0,0,0.95)",
        whiteSpace: "nowrap",
        pointerEvents: "none",
      }}
    >
      {text}
    </div>
  );
};

// FIXED v2: Kingslayer 1:10-1:11 / 2:31-2:32 — Overlapping cluster on left-bottom, leaving right open for inverted face!
export const StampRepeatText: React.FC<{
  word: string;
  localFrame: number;
}> = ({ word, localFrame }) => {
  const stamps = [
    { t: 0, x: "20%", y: "22%", size: 155, color: "#55555A", rot: -4 },
    { t: 4, x: "26%", y: "46%", size: 175, color: "#D60015", rot: -2 },
    { t: 8, x: "18%", y: "68%", size: 145, color: "#888890", rot: 3 },
    { t: 12, x: "38%", y: "80%", size: 165, color: "#FFFFFF", rot: -3 },
    { t: 16, x: "24%", y: "34%", size: 130, color: "#FF0A24", rot: 2 },
  ];

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {stamps.map((s, idx) => {
        if (localFrame < s.t) return null;
        const sf = localFrame - s.t;
        const sc = interpolate(expoOut(sf / 3), [0, 1], [1.35, 1]);
        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              left: s.x,
              top: s.y,
              transform: `translate(-50%, -50%) rotate(${s.rot}deg) scaleX(0.62) scale(${sc})`,
              fontFamily: "KaiseiExtra, serif",
              fontSize: s.size,
              color: s.color,
              whiteSpace: "nowrap",
              textShadow: "5px 5px 0px #000000",
            }}
          >
            {word}
          </div>
        );
      })}
    </div>
  );
};

export const SlitCutinWindow: React.FC<{
  children: React.ReactNode;
  widthPct?: number;
  label?: string;
}> = ({ children, widthPct = 30, label }) => {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "#000000",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          position: "relative",
          width: `${widthPct}%`,
          height: "100%",
          overflow: "hidden",
          borderLeft: "2px solid #E60012",
          borderRight: "2px solid #E60012",
        }}
      >
        {children}
        {label && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "KaiseiExtra, serif",
              fontSize: 88,
              color: "#FF0A24",
              transform: "scaleX(0.58)",
              textShadow: "4px 4px 0px #000000",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </div>
        )}
      </div>
    </div>
  );
};
