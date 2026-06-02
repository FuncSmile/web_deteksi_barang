"use client";

import { useEffect, useRef } from "react";
import type { WebSocketFrame } from "@/types/detection";

interface VideoFeedProps {
  lastFrame: WebSocketFrame | null;
  wsStatus: string;
  fps: number;
}

export function VideoFeed({ lastFrame, wsStatus, fps }: VideoFeedProps) {
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (lastFrame?.type === "frame" && lastFrame.frame && imgRef.current) {
      imgRef.current.src = lastFrame.frame;
    }
  }, [lastFrame]);

  const isLive = wsStatus === "connected" && lastFrame?.type === "frame";

  return (
    <div className="relative w-full bg-[#0f0f0f] rounded-xl overflow-hidden border border-[#2a2a2a]">
      <div className="relative w-full" style={{ paddingTop: "56.25%" }}>
        {isLive ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            ref={imgRef}
            alt="Live detection feed"
            className="absolute inset-0 w-full h-full object-contain"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#4b5563]">
            <svg className="w-16 h-16 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
            </svg>
            <p className="text-sm font-medium">
              {wsStatus === "connecting" ? "Menghubungkan..." : "Kamera tidak aktif"}
            </p>
            <p className="text-xs opacity-60">Start kamera dari panel kontrol</p>
          </div>
        )}

        {/* FPS overlay */}
        {isLive && (
          <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm rounded px-2 py-0.5 text-xs font-mono text-[#22c55e]">
            {fps.toFixed(1)} FPS
          </div>
        )}
      </div>
    </div>
  );
}
