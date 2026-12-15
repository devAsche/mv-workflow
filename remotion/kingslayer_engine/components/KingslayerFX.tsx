import React from "react";
import { interpolate, random } from "remotion";

export const expoOut = (t: number): number => {
  const c = Math.max(0, Math.min(1, t));
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
};

export const beatBounce = (
  frame: number,
  fps: number,
  bpm = 136,
  strength = 0.038
): number => {
  const framesPerBeat = (60 / bpm) * fps;
  const phase = frame % framesPerBeat;
  const decay = Math.max(0, 1 - phase / 5);
  return 1 + strength * decay * decay;
};

// NEW: L2 Massive Organic Crimson/Black Silhouette behind character (gives Kingslayer's extreme screen density)
export const BackOrganicSilhouette: React.FC<{
  frame: number;
  primaryColor?: string;
  secondaryColor?: string;
  opacity?: number;
}> = ({
  frame,
  primaryColor = "#0A0204",
  secondaryColor = "#E60012",
  opacity = 0.92,
}) => {
  const sway = Math.sin(frame * 0.09) * 3.5;
  const scale = 1 + Math.sin(frame * 0.14) * 0.03;
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 1280 720"
      style={{
        position: "absolute",
        inset: 0,
        opacity,
        pointerEvents: "none",
      }}
    >
      <g transform={`translate(640 360) rotate(${sway}) scale(${scale}) translate(-640 -360)`}>
        {/* Massive sweeping dark gothic/casino ribbon-cloak shapes with cutouts */}
        <path
          d="M 110,690 C 40,460 150,150 380,60 C 490,20 570,110 640,150 C 710,110 830,10 960,80 C 1180,195 1230,490 1120,700 C 960,640 840,560 640,610 C 450,560 280,660 110,690 Z"
          fill={primaryColor}
        />
        <path
          d="M 180,610 C 120,420 220,190 420,120 C 520,85 590,170 640,210 C 700,165 810,85 910,145 C 1090,245 1130,460 1030,630 C 890,560 770,500 640,540 C 510,500 350,570 180,610 Z"
          fill={secondaryColor}
          opacity="0.72"
        />
        {/* Sharp organic hole cutouts & floating shards (cards/spades/coins silhouettes) */}
        <ellipse cx="290" cy="300" rx="52" ry="22" fill="#000000" transform="rotate(-28 290 300)" />
        <ellipse cx="990" cy="280" rx="64" ry="26" fill="#000000" transform="rotate(24 990 280)" />
        <polygon points="210,180 285,130 250,235" fill={secondaryColor} />
        <polygon points="1040,160 1140,220 1015,245" fill={secondaryColor} />
        <polygon points="140,490 245,445 190,555" fill="#000000" />
        <polygon points="1070,460 1175,520 1045,565" fill="#000000" />
      </g>
    </svg>
  );
};

// FIXED v2: Kingslayer 0:20-0:23 — Dynamic non-uniform glowing white 4-point stars bursting on deep crimson/black
export const StarDiamondBg: React.FC<{
  frame: number;
  inverted?: boolean;
  bgColor?: string;
  starColor?: string;
}> = ({
  frame,
  inverted = false,
  bgColor = "#B80012",
  starColor = "#FFFFFF",
}) => {
  const pulse = 1 + 0.06 * Math.sin(frame * 0.55);
  const stars = [
    { x: 110, y: 120, s: 115, r: -10 },
    { x: 250, y: 360, s: 145, r: 8 },
    { x: 130, y: 590, s: 105, r: -14 },
    { x: 340, y: 170, s: 78, r: 12 },
    { x: 380, y: 540, s: 95, r: -6 },
    { x: 940, y: 160, s: 88, r: -12 },
    { x: 1030, y: 340, s: 150, r: 6 },
    { x: 1150, y: 120, s: 110, r: 15 },
    { x: 920, y: 560, s: 108, r: -8 },
    { x: 1150, y: 590, s: 125, r: 10 },
    { x: 520, y: 90, s: 65, r: 0 },
    { x: 760, y: 630, s: 72, r: 0 },
    { x: 60, y: 310, s: 68, r: 22 },
    { x: 1220, y: 360, s: 76, r: -18 },
  ];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: bgColor,
        overflow: "hidden",
        transform: inverted ? "rotate(180deg)" : undefined,
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1280 720"
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <radialGradient id="crimsonCore" cx="50%" cy="50%" r="68%">
            <stop offset="0%" stopColor="#140004" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#B80012" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FF0A24" stopOpacity="0.85" />
          </radialGradient>
          <filter id="starGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="1280" height="720" fill="url(#crimsonCore)" />
        {/* Organic dark splat shapes behind stars */}
        <BackOrganicSilhouette frame={frame} primaryColor="#120003" secondaryColor="#78000A" opacity={0.85} />
        <g filter="url(#starGlow)">
          {stars.map((st, idx) => {
            const j = pulse * (0.94 + 0.12 * Math.sin(frame * 0.35 + idx));
            const sx = st.s * j * 1.15;
            const sy = st.s * j * 0.72;
            const d = `M ${st.x} ${st.y - sy} Q ${st.x + sx * 0.1} ${st.y - sy * 0.12} ${st.x + sx} ${st.y} Q ${st.x + sx * 0.1} ${st.y + sy * 0.12} ${st.x} ${st.y + sy} Q ${st.x - sx * 0.1} ${st.y + sy * 0.12} ${st.x - sx} ${st.y} Q ${st.x - sx * 0.1} ${st.y - sy * 0.12} ${st.x} ${st.y - sy} Z`;
            return (
              <path
                key={idx}
                d={d}
                fill={starColor}
                transform={`rotate(${st.r + Math.sin(frame * 0.1 + idx) * 2}, ${st.x}, ${st.y})`}
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
};

// FIXED v2: Kingslayer 2:00-2:08 — Thick sculptural crimson diamond/star-spikes & organic ink burst (not thin sunburst lines!)
export const RadialSpikeBurst: React.FC<{
  frame: number;
  spikeColor?: string;
  count?: number;
  innerRadius?: number;
  outerRadius?: number;
  speed?: number;
}> = ({
  frame,
  spikeColor = "#E60012",
  count = 14,
  innerRadius = 110,
  outerRadius = 640,
  speed = 0.35,
}) => {
  const rot = frame * speed;
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="-640 -360 1280 720"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
      }}
    >
      <g transform={`rotate(${rot})`}>
        {/* Bold sculpted curved-edge diamond spikes */}
        {Array.from({ length: count }).map((_, i) => {
          const angle = (i / count) * Math.PI * 2 + (random(`ang-${i}`) - 0.5) * 0.18;
          const rOut = outerRadius * (0.62 + 0.48 * random(`ro-${i}`));
          const rMid = rOut * 0.42;
          const halfW = 0.12 + 0.08 * random(`hw-${i}`);
          const x0 = Math.cos(angle) * (innerRadius * 0.4);
          const y0 = Math.sin(angle) * (innerRadius * 0.4);
          const xL = Math.cos(angle - halfW) * rMid;
          const yL = Math.sin(angle - halfW) * rMid;
          const xTip = Math.cos(angle) * rOut;
          const yTip = Math.sin(angle) * rOut;
          const xR = Math.cos(angle + halfW) * rMid;
          const yR = Math.sin(angle + halfW) * rMid;
          const d = `M ${x0},${y0} Q ${xL},${yL} ${xTip},${yTip} Q ${xR},${yR} ${x0},${y0} Z`;
          return <path key={i} d={d} fill={spikeColor} />;
        })}
        {/* Floating bold 4-point diamond stars & ink drops around the perimeter */}
        {Array.from({ length: 16 }).map((_, i) => {
          const ang = (i / 16) * Math.PI * 2 + 0.15;
          const dist = 240 + random(`fd-${i}`) * 290;
          const sz = 24 + random(`fs-${i}`) * 46;
          const cx = Math.cos(ang) * dist;
          const cy = Math.sin(ang) * dist;
          const d = `M ${cx} ${cy - sz} Q ${cx + sz * 0.16} ${cy - sz * 0.16} ${cx + sz * 0.7} ${cy} Q ${cx + sz * 0.16} ${cy + sz * 0.16} ${cx} ${cy + sz} Q ${cx - sz * 0.16} ${cy + sz * 0.16} ${cx - sz * 0.7} ${cy} Q ${cx - sz * 0.16} ${cy - sz * 0.16} ${cx} ${cy - sz} Z`;
          return (
            <path
              key={`st-${i}`}
              d={d}
              fill={spikeColor}
              transform={`rotate(${(ang * 180) / Math.PI}, ${cx}, ${cy})`}
            />
          );
        })}
      </g>
    </svg>
  );
};

export const VerticalGlitchOverlay: React.FC<{
  frame: number;
  intensity?: number;
}> = ({ frame, intensity = 1 }) => {
  const strips = Math.floor(36 * intensity);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {Array.from({ length: strips }).map((_, i) => {
        const x = random(`gx-${frame}-${i}`) * 100;
        const w = 0.3 + random(`gw-${frame}-${i}`) * 2.6;
        const y = random(`gy-${frame}-${i}`) * 80;
        const h = 15 + random(`gh-${frame}-${i}`) * 85;
        const colorPick = random(`gc-${frame}-${i}`);
        const bg =
          colorPick < 0.5
            ? "#FF0A24"
            : colorPick < 0.72
            ? "#FFFFFF"
            : colorPick < 0.88
            ? "#00F0FF"
            : "#39FF14";
        const op = (0.35 + random(`go-${frame}-${i}`) * 0.6) * intensity;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              width: `${w}%`,
              height: `${h}%`,
              backgroundColor: bg,
              opacity: op,
              mixBlendMode: colorPick < 0.72 ? "screen" : "lighten",
            }}
          />
        );
      })}
    </div>
  );
};

export const InkSplatterOverlay: React.FC<{
  frame: number;
  color?: string;
  opacity?: number;
}> = ({ frame, color = "#D90018", opacity = 0.85 }) => {
  const seed = Math.floor(frame / 2);
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 1280 720"
      style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity }}
    >
      {Array.from({ length: 26 }).map((_, i) => {
        const edge = i % 4;
        const rx =
          edge === 0
            ? random(`ix-${seed}-${i}`) * 240
            : edge === 1
            ? 1040 + random(`ix-${seed}-${i}`) * 240
            : random(`ix-${seed}-${i}`) * 1280;
        const ry =
          edge === 2
            ? random(`iy-${seed}-${i}`) * 140
            : edge === 3
            ? 580 + random(`iy-${seed}-${i}`) * 140
            : random(`iy-${seed}-${i}`) * 720;
        const r = 6 + random(`ir-${seed}-${i}`) * 32;
        const stretch = 1.6 + random(`is-${seed}-${i}`) * 3.4;
        const rot = random(`ia-${seed}-${i}`) * 360;
        return (
          <ellipse
            key={i}
            cx={rx}
            cy={ry}
            rx={r * stretch}
            ry={r * 0.42}
            fill={color}
            transform={`rotate(${rot}, ${rx}, ${ry})`}
          />
        );
      })}
    </svg>
  );
};

export const WhiteFlash: React.FC<{ active: boolean; opacity?: number }> = ({
  active,
  opacity = 1,
}) => {
  if (!active) return null;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "#FFFFFF",
        opacity,
        pointerEvents: "none",
      }}
    />
  );
};

// FIXED v2: Massive full-width razor-spiked title logo spanning 85% across lower-mid frame (Kingslayer 0:12)
export const CustomSpikedTitleLogo: React.FC<{
  localFrame: number;
  subtitle?: string;
}> = ({ localFrame, subtitle = "music : DOLLは眠らない   /   movie : Ashley" }) => {
  const prog = expoOut(localFrame / 6);
  const scale = interpolate(prog, [0, 1], [1.32, 1]);
  const shakeX = localFrame < 4 ? (random(`lx-${localFrame}`) - 0.5) * 18 : 0;
  const shakeY = localFrame < 4 ? (random(`ly-${localFrame}`) - 0.5) * 14 : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 36,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        transform: `translate(${shakeX}px, ${shakeY}px) scale(${scale})`,
        pointerEvents: "none",
      }}
    >
      <div style={{ position: "relative", transform: "skewX(-22deg) rotate(-3.5deg)" }}>
        {/* Razor crimson & black jagged wing blades spanning full width */}
        <svg
          width="1240"
          height="320"
          viewBox="0 0 1240 320"
          style={{
            position: "absolute",
            left: -130,
            top: -35,
            overflow: "visible",
          }}
        >
          <polygon
            points="0,205 260,125 990,85 1240,120 960,210 180,250"
            fill="#000000"
            opacity="0.92"
          />
          <polygon
            points="25,180 340,110 1080,95 1210,130 890,192 95,215"
            fill="#E60012"
            opacity="0.95"
          />
          {/* Sharp white razor glint line cutting through logo */}
          <polygon
            points="10,165 1220,122 1040,136 90,174"
            fill="#FFFFFF"
            opacity="0.85"
          />
        </svg>

        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "baseline",
            gap: 12,
            filter:
              "drop-shadow(10px 10px 0px #000000) drop-shadow(-4px -3px 0px #E60012)",
          }}
        >
          <span
            style={{
              fontFamily: "KaiseiExtra, serif",
              fontSize: 255,
              color: "#FFFFFF",
              letterSpacing: "-0.07em",
              display: "inline-block",
              transform: "scaleX(0.76)",
              transformOrigin: "right bottom",
              lineHeight: 0.92,
              WebkitTextStroke: "3px #000000",
            }}
          >
            脳内
          </span>
          <span
            style={{
              fontFamily: "RubikWet, AntonDisplay, sans-serif",
              fontSize: 270,
              color: "#FFFFFF",
              WebkitTextStroke: "6px #E60012",
              letterSpacing: "-0.02em",
              display: "inline-block",
              transform: "scaleX(0.84)",
              transformOrigin: "left bottom",
              lineHeight: 0.92,
              textShadow: "0 0 32px rgba(255,0,60,0.95)",
            }}
          >
            777
          </span>
        </div>
      </div>

      <div
        style={{
          marginTop: 14,
          padding: "4px 24px",
          backgroundColor: "rgba(0,0,0,0.88)",
          borderLeft: "4px solid #E60012",
          borderRight: "4px solid #E60012",
          fontFamily: "ShipporiAntique, serif",
          fontSize: 17,
          letterSpacing: "0.3em",
          color: "#FFFFFF",
        }}
      >
        {subtitle}
      </div>
    </div>
  );
};
