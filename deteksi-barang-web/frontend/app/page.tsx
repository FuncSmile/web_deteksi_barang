"use client";

import { useState } from "react";
import { useDetection } from "@/hooks/useDetection";
import { VideoFeed } from "@/components/VideoFeed";
import { DetectionList } from "@/components/DetectionList";
import { StatsPanel } from "@/components/StatsPanel";
import { CameraControl } from "@/components/CameraControl";
import { UploadZone } from "@/components/UploadZone";
import { DetectionLog } from "@/components/DetectionLog";
import { ConnectionStatus } from "@/components/ConnectionStatus";

type Tab = "live" | "upload" | "log";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<Tab>("live");
  const {
    ws,
    currentDetections,
    fps,
    totalObjects,
    sessionTime,
    log,
    clearLog,
    modelInfo,
    cameraStatus,
  } = useDetection();

  return (
    <div className="flex flex-col h-screen bg-[#0f0f0f] text-white overflow-hidden">
      {/* ── Header ── */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-[#2a2a2a] bg-[#111] flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#6366f1] flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight">Deteksi Barang AI</h1>
            <p className="text-xs text-[#6b7280]">YOLOv8 · Real-time Detection</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {modelInfo && (
            <div className="hidden md:flex items-center gap-4 text-xs text-[#6b7280]">
              <span>{modelInfo.classes} classes</span>
              <span>conf {(modelInfo.confidence_threshold * 100).toFixed(0)}%</span>
              <span className="capitalize">{modelInfo.device}</span>
            </div>
          )}
          <ConnectionStatus status={ws.status} />
        </div>
      </header>

      {/* ── Tab bar ── */}
      <div className="flex items-center gap-1 px-6 pt-3 pb-0 flex-shrink-0">
        {([
          { id: "live",   label: "Live Detection" },
          { id: "upload", label: "Upload Gambar" },
          { id: "log",    label: "Log Deteksi" },
        ] as { id: Tab; label: string }[]).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${
              activeTab === tab.id
                ? "text-[#6366f1] border-[#6366f1] bg-[#6366f108]"
                : "text-[#6b7280] border-transparent hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="border-b border-[#2a2a2a] flex-shrink-0" />

      {/* ── Main content ── */}
      <main className="flex-1 overflow-hidden">
        {activeTab === "live" && (
          <div className="flex h-full gap-0">
            {/* Video area */}
            <div className="flex-1 p-4 overflow-hidden flex flex-col">
              <VideoFeed
                lastFrame={ws.lastFrame}
                wsStatus={ws.status}
                fps={fps}
              />
            </div>

            {/* Right sidebar */}
            <div className="w-72 flex-shrink-0 border-l border-[#2a2a2a] flex flex-col overflow-y-auto scrollbar-thin">
              {/* Detection list — fixed 516px, never shrinks */}
              <div className="flex-shrink-0">
                <DetectionList detections={currentDetections} />
              </div>

              <div className="border-t border-[#2a2a2a] flex-shrink-0">
                <StatsPanel
                  wsStatus={ws.status}
                  fps={fps}
                  totalObjects={totalObjects}
                  sessionTime={sessionTime}
                  modelInfo={modelInfo}
                />
              </div>

              <div className="border-t border-[#2a2a2a] flex-shrink-0">
                <CameraControl
                  wsStatus={ws.status}
                  onStart={ws.start}
                  onStop={ws.stop}
                  cameraStatus={cameraStatus}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "upload" && (
          <div className="h-full overflow-y-auto scrollbar-thin p-6 max-w-3xl mx-auto">
            <UploadZone />
          </div>
        )}

        {activeTab === "log" && (
          <div className="h-full overflow-y-auto scrollbar-thin p-6 max-w-4xl mx-auto">
            <DetectionLog log={log} onClear={clearLog} />
          </div>
        )}
      </main>
    </div>
  );
}
