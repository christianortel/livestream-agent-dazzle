import type { CSSProperties, HTMLAttributes } from "react";
import "@/components/effects/liquid-chrome.css";

type LiquidChromeProps = HTMLAttributes<HTMLDivElement> & {
  baseColor?: [number, number, number];
  speed?: number;
  amplitude?: number;
  frequencyX?: number;
  frequencyY?: number;
  interactive?: boolean;
};

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

function rgb(values: [number, number, number]) {
  const [r, g, b] = values.map((value) => Math.round(clamp01(value) * 255));
  return `${r}, ${g}, ${b}`;
}

function scaled(values: [number, number, number], factor: number, lift = 0) {
  return rgb([
    clamp01(values[0] * factor + lift),
    clamp01(values[1] * factor + lift),
    clamp01(values[2] * factor + lift),
  ]);
}

export function LiquidChrome({
  baseColor = [0.1, 0.1, 0.1],
  speed = 0.2,
  amplitude = 0.3,
  frequencyX = 3,
  frequencyY = 3,
  interactive = true,
  className,
  style,
  ...props
}: LiquidChromeProps) {
  const styleVars = {
    "--liquid-base": rgb(baseColor),
    "--liquid-deep": scaled(baseColor, 0.46, 0.01),
    "--liquid-mid": scaled(baseColor, 0.82, 0.035),
    "--liquid-highlight": scaled(baseColor, 1.28, 0.1),
    "--liquid-speed-slow": `${Math.max(18, 46 / Math.max(speed, 0.12))}s`,
    "--liquid-speed-medium": `${Math.max(14, 30 / Math.max(speed, 0.12))}s`,
    "--liquid-speed-fast": `${Math.max(10, 20 / Math.max(speed, 0.12))}s`,
    "--liquid-amplitude": `${20 + amplitude * 55}px`,
    "--liquid-frequency-x": `${frequencyX}`,
    "--liquid-frequency-y": `${frequencyY}`,
  } as CSSProperties;

  return (
    <div
      {...props}
      className={`liquidChrome-container ${interactive ? "liquidChrome-container--interactive" : ""} ${className ?? ""}`.trim()}
      style={{ ...styleVars, ...style }}
    >
      <div className="liquidChrome-layer liquidChrome-layer--base" />
      <div className="liquidChrome-layer liquidChrome-layer--flow liquidChrome-layer--flow-a" />
      <div className="liquidChrome-layer liquidChrome-layer--flow liquidChrome-layer--flow-b" />
      <div className="liquidChrome-layer liquidChrome-layer--flow liquidChrome-layer--flow-c" />
      <div className="liquidChrome-layer liquidChrome-layer--grain" />
    </div>
  );
}

export default LiquidChrome;
