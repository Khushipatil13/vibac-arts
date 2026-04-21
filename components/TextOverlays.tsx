"use client";

import { motion } from "framer-motion";
import { memo } from "react";

type TextOverlaysProps = {
  progress: number;
};

const MESSAGES = [
  "UNLEASH COLOR",
  "FEEL THE FLOW",
  "CREATE WITHOUT LIMITS",
  "VIBAC ARTS"
];

const WINDOWS: Array<{ start: number; end: number }> = [
  { start: 0.06, end: 0.24 },
  { start: 0.28, end: 0.46 },
  { start: 0.52, end: 0.72 },
  { start: 0.78, end: 0.96 }
];

function getOpacity(index: number, progress: number): number {
  const { start, end } = WINDOWS[index];
  const span = end - start;
  const fadeInEnd = start + span * 0.25;
  const fadeOutStart = start + span * 0.75;

  if (progress < start || progress > end) return 0;
  if (progress <= fadeInEnd) return (progress - start) / (fadeInEnd - start);
  if (progress >= fadeOutStart) return (end - progress) / (end - fadeOutStart);
  return 1;
}

function TextOverlays({ progress }: TextOverlaysProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
      {MESSAGES.map((text, index) => {
        const opacity = Math.max(0, Math.min(1, getOpacity(index, progress)));
        const isBrandLine = text === "VIBAC ARTS";
        return (
          <motion.h2
            key={text}
            style={{
              opacity,
              transform: `translateY(${(1 - opacity) * 24}px)`,
              textShadow: "0 8px 28px rgba(0,0,0,0.28)"
            }}
            className={`absolute px-4 text-center text-5xl font-black uppercase tracking-tight drop-shadow-[0_10px_20px_rgba(0,0,0,0.35)] sm:text-7xl md:text-9xl ${
              isBrandLine ? "text-black" : "text-white"
            }`}
          >
            {text}
          </motion.h2>
        );
      })}
    </div>
  );
}

export default memo(TextOverlays);
