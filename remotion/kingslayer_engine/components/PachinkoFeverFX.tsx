import React from "react";
import { Img, interpolate, random } from "remotion";
import { expoOut } from "./KingslayerFX";

// User Direction (Intro): Analog Radio/TV Static Noise Transition on guitar hits
export const RadioNoiseOverlay: React.FC<{
  frame: number;
  intensity?: number;
}> = ({ frame, intensity = 1 }) => {
  if (intensity <= 0.01) return null;
  const bands = 42;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
        opacity: intensity,
        mixBlendMode: "screen",
      }}
    >
      {/* Horizontal analog static snow bars */}
      {Array.from({ length: bands }).map((_, i) => {
        const y = (i / bands) * 100 + (random(`rny-${frame}-${i}`) - 0.5) * 2;
        const h = 0.6 + random(`rnh-${frame}-${i}`) * 2.8;
        const bright = random(`rnb-${frame}-${i}`);
        const bg =
          bright > 0.72
            ? "#FFFFFF"
            : bright > 0.45
            ? "#A8A8B4"
            : bright > 0.25
            ? "#44444C"
            : "#FF003C";
        const op = 0.25 + random(`rno-${frame}-${i}`) * 0.7;
        const xOff = (random(`rnx-${frame}-${i}`) - 0.5) * 18;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${xOff}%`,
              top: `${y}%`,
              width: "120%",
              height: `${h}%`,
              backgroundColor: bg,
              opacity: op,
            }}
          />
        );
      })}
      {/* Fine scanline grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(0,0,0,0.45) 0px, rgba(0,0,0,0.45) 2px, transparent 2px, transparent 4px)",
        }}
      />
    </div>
  );
};

// User Direction (Chorus): Authentic Pachinko/Slot 777 Reel Spin & Lock-in (L -> C -> R)
export const SlotReel777Overlay: React.FC<{
  localFrame: number;
  opacity?: number;
}> = ({ localFrame, opacity = 0.95 }) => {
  // Reel stop timings: Left at f=6, Center at f=12, Right at f=18 (high tempo!)
  const stops = [6, 12, 18];
  const symbols = ["7", "BAR", "★", "7", "♠", "7", "♦"];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        opacity,
        pointerEvents: "none",
      }}
    >
      {stops.map((stopF, idx) => {
        const locked = localFrame >= stopF;
        const lockAge = Math.max(0, localFrame - stopF);
        const slamScale = locked
          ? interpolate(expoOut(lockAge / 4), [0, 1], [1.28, 1.0])
          : 1.0;
        const spinSym = symbols[Math.floor((localFrame * 3 + idx * 2) % symbols.length)];

        return (
          <div
            key={idx}
            style={{
              width: 240,
              height: 330,
              background: locked
                ? "linear-gradient(180deg, #1A0800 0%, #3A0018 50%, #1A0800 100%)"
                : "linear-gradient(180deg, #06060A 0%, #1A1A24 50%, #06060A 100%)",
              border: locked ? "5px solid #FFD700" : "3px solid #666674",
              boxShadow: locked
                ? "0 0 36px rgba(255,215,0,0.9), inset 0 0 28px rgba(255,0,90,0.75)"
                : "inset 0 0 24px rgba(0,0,0,0.9)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              transform: `scale(${slamScale}) skewX(-8deg)`,
            }}
          >
            <div
              style={{
                fontFamily: "AntonDisplay, RubikWet, sans-serif",
                fontSize: locked ? 250 : 180,
                lineHeight: 1,
                ...(locked
                  ? {
                      backgroundImage:
                        "linear-gradient(180deg, #FFF7B2 0%, #FFD700 32%, #FF0055 68%, #00F0FF 100%)",
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      filter:
                        "drop-shadow(0 0 18px rgba(255,215,0,0.95)) drop-shadow(5px 5px 0px #000000)",
                    }
                  : {
                      color: "#FFFFFF",
                      opacity: 0.7,
                      filter: "blur(3px)",
                    }),
              }}
            >
              {locked ? "7" : spinSym}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// User Direction (Chorus): High-grade Pachinko Rainbow Fever Cut-in Slash Band
export const RainbowCutinSlash: React.FC<{
  localFrame: number;
  charSrc: string;
  label?: string;
}> = ({ localFrame, charSrc, label = "FEVER 777" }) => {
  const prog = expoOut(localFrame / 4);
  const slideX = interpolate(prog, [0, 1], [-1280, 0]);

  return (
    <div
      style={{
        position: "absolute",
        left: -80,
        right: -80,
        top: "50%",
        height: 230,
        transform: `translateY(-50%) rotate(-6deg) translateX(${slideX}px)`,
        background:
          "linear-gradient(90deg, #FF0055 0%, #FFD700 22%, #00F0FF 48%, #B400FF 74%, #FFD700 100%)",
        padding: "8px 0",
        boxShadow: "0 0 42px rgba(255,215,0,0.85), 0 0 80px rgba(255,0,85,0.65)",
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          backgroundColor: "#08040C",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Img
          src={charSrc}
          style={{
            position: "absolute",
            height: 1650,
            objectFit: "contain",
            transform: "translateY(480px) scale(1.25)",
            filter: "contrast(1.22) saturate(1.3)",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 120,
            fontFamily: "AntonDisplay, KaiseiExtra, sans-serif",
            fontSize: 112,
            letterSpacing: "0.06em",
            backgroundImage:
              "linear-gradient(180deg, #FFFFFF 0%, #FFD700 45%, #FF2A85 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            filter: "drop-shadow(4px 4px 0px #000000)",
            transform: "skewX(-16deg)",
          }}
        >
          {label}
        </div>
      </div>
    </div>
  );
};

// User Direction (Chorus): High-tempo Gold Coins & Prism Shards Dopamine Particle Shower
export const GoldCoinPrismShower: React.FC<{
  frame: number;
  count?: number;
}> = ({ frame, count = 28 }) => {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 1280 720"
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {Array.from({ length: count }).map((_, i) => {
        const speed = 14 + random(`cs-${i}`) * 22;
        const startX = random(`cx-${i}`) * 1280;
        const startY = random(`cy-${i}`) * 720;
        const y = (startY + frame * speed) % 820 - 50;
        const x = startX + Math.sin(frame * 0.2 + i) * 28;
        const r = 10 + random(`cr-${i}`) * 20;
        const flip = Math.cos(frame * 0.35 + i * 1.7);
        const isPrism = i % 3 === 0;
        const fill = isPrism
          ? i % 6 === 0
            ? "#00F0FF"
            : "#FF0080"
          : "#FFD700";

        return (
          <g key={i} transform={`translate(${x}, ${y})`}>
            {isPrism ? (
              <polygon
                points={`0,${-r} ${r * 0.5},0 0,${r} ${-r * 0.5},0`}
                fill={fill}
                opacity="0.88"
              />
            ) : (
              <g transform={`scale(${Math.max(0.22, Math.abs(flip))}, 1)`}>
                <circle
                  cx={0}
                  cy={0}
                  r={r}
                  fill="#FFD700"
                  stroke="#FFF6A9"
                  strokeWidth="2.5"
                />
                <circle
                  cx={0}
                  cy={0}
                  r={r * 0.65}
                  fill="none"
                  stroke="#B87400"
                  strokeWidth="2"
                />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
};

// High-grade Holographic Rainbow Glow Rim & Gold Corner Frame (Pachinko Jackpot Mode)
export const FeverRainbowFrame: React.FC<{ frame: number }> = ({ frame }) => {
  const hue = (frame * 14) % 360;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        boxShadow: `inset 0 0 42px hsla(${hue}, 100%, 55%, 0.72), inset 0 0 12px #FFD700`,
        border: "4px solid rgba(255, 215, 0, 0.85)",
      }}
    />
  );
};
