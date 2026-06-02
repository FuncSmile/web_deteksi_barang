"use client";

import type { ModelInfo } from "@/types/detection";
import { ConnectionStatus } from "./ConnectionStatus";

interface StatsPanelProps {
  wsStatus: "connecting" | "connected" | "disconnected" | "error";
  fps: number;
  totalObjects: number;
  sessionTime: string;
  modelInfo: ModelInfo | null;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-xs text-[#6b7280]">{label}</span>
      <span className="text-xs font-mono text-white">{value}</span>
    </div>
  );
}

export function StatsPanel({ wsStatus, fps, totalObjects, sessionTime, modelInfo }: StatsPanelProps) {
  return (
    <div className="px-4 py-3">
      <p className="text-xs font-semibold tracking-wider text-[#9ca3af] uppercase mb-2">
        Statistik Sistem
      </p>

      <div className="flex items-center justify-between py-1.5">
        <span className="text-xs text-[#6b7280]">Status</span>
        <ConnectionStatus status={wsStatus} />
      </div>
      <Row label="FPS" value={fps.toFixed(1)} />
      <Row label="Detected" value={`${totalObjects} objek`} />
      <Row label="Session" value={sessionTime} />

      {modelInfo && (
        <>
          <div className="border-t border-[#2a2a2a] mt-2 pt-2">
            <p className="text-xs font-semibold tracking-wider text-[#9ca3af] uppercase mb-1">
              Model Info
            </p>
          </div>
          <Row label="Classes" value={modelInfo.classes} />
          <Row label="Conf" value={`${(modelInfo.confidence_threshold * 100).toFixed(0)}%`} />
          <Row label="Model" value={modelInfo.model_name} />
          <Row label="Device" value={modelInfo.device} />
        </>
      )}
    </div>
  );
}
