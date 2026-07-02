import type { LucideIcon } from "lucide-react";

interface OrbProps {
  /** Kept for API compatibility; no longer rendered. */
  Icon?: LucideIcon;
  size?: number;
  ripples?: number;
  className?: string;
}

export function Orb({ size = 180, ripples = 5, className }: OrbProps) {
  return (
    <div
      className={`pointer-events-none relative grid place-items-center ${className ?? ""}`}
      style={{ width: size * 2, height: size * 2 }}
    >
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        {Array.from({ length: ripples }).map((_, i) => (
          <div
            key={i}
            className="animate-octo-ripple absolute top-0 left-0 rounded-full"
            style={{
              height: size,
              width: size,
              border: "1px solid var(--orb-ripple)",
              animationDelay: `${i * 0.625}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
