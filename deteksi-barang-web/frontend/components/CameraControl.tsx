"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

interface CameraControlProps {
  wsStatus: string;
  onStart: () => void;
  onStop: () => void;
  cameraStatus: string;
}

const RTSP_EXAMPLES = [
  "rtsp://admin:password@192.168.1.100:554/stream1",
  "rtsp://192.168.1.100:554/live",
  "http://192.168.1.100:8080/video",
];

export function CameraControl({ wsStatus, onStart, onStop, cameraStatus }: CameraControlProps) {
  const [camType, setCamType] = useState<"webcam" | "rtsp">("webcam");
  const [rtspUrl, setRtspUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const isConnected = wsStatus === "connected";

  async function handleTest() {
    if (!rtspUrl.trim()) {
      setError("Masukkan URL RTSP / IP terlebih dahulu");
      return;
    }
    setTesting(true);
    setError("");
    setTestResult(null);
    try {
      const res = await fetch("http://localhost:8000/camera/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: rtspUrl, type: "rtsp" }),
      });
      const data = await res.json();
      setTestResult({ ok: data.success, msg: data.message + (data.info ? ` (${data.info.width}×${data.info.height} @ ${data.info.fps}fps)` : "") });
    } catch {
      setTestResult({ ok: false, msg: "Backend tidak dapat dihubungi" });
    } finally {
      setTesting(false);
    }
  }

  async function handleStart() {
    setError("");
    setTestResult(null);
    setLoading(true);
    try {
      const body = {
        source: camType === "webcam" ? "0" : rtspUrl,
        type: camType,
      };
      const res = await fetch("http://localhost:8000/camera/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.message || "Gagal membuka kamera");
      } else {
        onStart();
      }
    } catch {
      setError("Backend tidak dapat dihubungi — pastikan server berjalan");
    } finally {
      setLoading(false);
    }
  }

  async function handleStop() {
    setLoading(true);
    setTestResult(null);
    try {
      await fetch("http://localhost:8000/camera/stop", { method: "POST" });
      onStop();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="px-4 py-3">
      <p className="text-xs font-semibold tracking-wider text-[#9ca3af] uppercase mb-3">
        Kontrol Kamera
      </p>

      {/* Camera type toggle */}
      <div className="flex rounded-lg overflow-hidden border border-[#2a2a2a] mb-3">
        {(["webcam", "rtsp"] as const).map((t) => (
          <button
            key={t}
            onClick={() => { setCamType(t); setError(""); setTestResult(null); }}
            className={`flex-1 py-1.5 text-xs font-medium transition-colors ${
              camType === t
                ? "bg-[#6366f1] text-white"
                : "bg-[#1a1a1a] text-[#6b7280] hover:text-white"
            }`}
          >
            {t === "webcam" ? "Webcam" : "RTSP / IP Cam"}
          </button>
        ))}
      </div>

      {/* RTSP URL input + test */}
      {camType === "rtsp" && (
        <div className="mb-3 space-y-2">
          <input
            type="text"
            value={rtspUrl}
            onChange={(e) => { setRtspUrl(e.target.value); setTestResult(null); }}
            placeholder="rtsp://admin:password@192.168.x.x:554/stream"
            className="w-full bg-[#111] border border-[#2a2a2a] rounded-lg px-3 py-2 text-xs text-white placeholder-[#4b5563] focus:outline-none focus:border-[#6366f1]"
          />

          {/* URL format hints */}
          <div className="space-y-0.5">
            <p className="text-[10px] text-[#4b5563]">Contoh format URL:</p>
            {RTSP_EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => setRtspUrl(ex)}
                className="block w-full text-left text-[10px] text-[#6366f1] hover:text-[#818cf8] truncate"
              >
                {ex}
              </button>
            ))}
          </div>

          {/* Test connection button */}
          <Button
            onClick={handleTest}
            disabled={testing || !rtspUrl.trim()}
            variant="outline"
            className="w-full border-[#2a2a2a] text-[#9ca3af] hover:text-white hover:border-[#6366f1] text-xs h-7 disabled:opacity-40"
          >
            {testing ? "⏳ Testing..." : "🔌 Test Koneksi"}
          </Button>

          {/* Test result */}
          {testResult && (
            <p className={`text-xs rounded px-2 py-1 ${testResult.ok ? "text-[#22c55e] bg-[#22c55e15]" : "text-[#ef4444] bg-[#ef444415]"}`}>
              {testResult.ok ? "✓ " : "✗ "}{testResult.msg}
            </p>
          )}
        </div>
      )}

      {/* Error / camera status */}
      {(error || cameraStatus) && (
        <p className="text-xs text-[#ef4444] mb-2 bg-[#ef444415] rounded px-2 py-1">
          {error || cameraStatus}
        </p>
      )}

      {/* Start / Stop buttons */}
      <div className="flex gap-2">
        <Button
          onClick={handleStart}
          disabled={loading || isConnected}
          className="flex-1 bg-[#22c55e] hover:bg-[#16a34a] text-black text-xs font-semibold h-8 disabled:opacity-40"
        >
          {loading ? "..." : "▶ Start"}
        </Button>
        <Button
          onClick={handleStop}
          disabled={loading || !isConnected}
          variant="outline"
          className="flex-1 border-[#ef4444] text-[#ef4444] hover:bg-[#ef444415] text-xs font-semibold h-8 disabled:opacity-40"
        >
          ■ Stop
        </Button>
      </div>
    </div>
  );
}
