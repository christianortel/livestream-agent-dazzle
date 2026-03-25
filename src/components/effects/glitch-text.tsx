type GlitchTextProps = {
  text: string;
  speed?: number;
  enableShadows?: boolean;
  enableOnHover?: boolean;
  className?: string;
};

export function GlitchText({
  text,
  speed = 1,
  enableShadows = true,
  enableOnHover = false,
  className = "",
}: GlitchTextProps) {
  const inlineStyles = {
    "--after-duration": `${speed * 3}s`,
    "--before-duration": `${speed * 2}s`,
    "--after-shadow": enableShadows ? "-5px 0 rgba(255, 72, 102, 0.8)" : "none",
    "--before-shadow": enableShadows ? "5px 0 rgba(93, 235, 255, 0.82)" : "none",
  } as React.CSSProperties;

  const hoverClass = enableOnHover ? "enable-on-hover" : "";

  return (
    <span
      className={`glitch ${hoverClass} ${className}`.trim()}
      data-text={text}
      style={inlineStyles}
    >
      {text}
    </span>
  );
}
