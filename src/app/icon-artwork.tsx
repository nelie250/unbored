export interface AppIconArtworkProps {
  size: number;
  /** How much of the square the sparkle mark should cover. */
  contentScale?: number;
}

/** Shared on-brand app icon artwork used by the generated PNG routes. */
export function AppIconArtwork({
  size,
  contentScale = 0.68,
}: AppIconArtworkProps) {
  const markSize = Math.round(size * contentScale);
  const glowSize = Math.round(size * 0.72);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        overflow: "hidden",
        background:
          "linear-gradient(145deg, #0f766e 0%, #115e59 55%, #134e4a 100%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -Math.round(size * 0.22),
          right: -Math.round(size * 0.22),
          width: glowSize,
          height: glowSize,
          borderRadius: size,
          background: "rgba(255, 255, 255, 0.10)",
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -Math.round(size * 0.26),
          left: -Math.round(size * 0.18),
          width: Math.round(size * 0.58),
          height: Math.round(size * 0.58),
          borderRadius: size,
          background: "rgba(45, 212, 191, 0.22)",
          display: "flex",
        }}
      />
      <svg width={markSize} height={markSize} viewBox="0 0 64 64" fill="none">
        <path
          d="M27 5l5.2 14.8L47 25l-14.8 5.2L27 45l-5.2-14.8L7 25l14.8-5.2L27 5z"
          fill="#ffffff"
        />
        <path
          d="M48 38l2.7 6.8L57.5 47l-6.8 2.7L48 56.5l-2.7-6.8L38.5 47l6.8-2.7L48 38z"
          fill="#99f6e4"
        />
      </svg>
    </div>
  );
}
