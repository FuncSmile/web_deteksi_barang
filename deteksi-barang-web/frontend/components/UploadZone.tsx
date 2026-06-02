"use client";

import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { classColor } from "./ClassBadge";
import type { Detection } from "@/types/detection";

const MAX_SIZE = 10 * 1024 * 1024; // 10MB
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

interface UploadResult {
  detections: Detection[];
  total_objects: number;
  image_base64: string;
}

export function UploadZone() {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setError("");
    setResult(null);

    if (!ACCEPT.includes(file.type)) {
      setError("Format tidak didukung — gunakan JPG, PNG, atau WEBP");
      return;
    }
    if (file.size > MAX_SIZE) {
      setError("File terlalu besar — maksimal 10MB");
      return;
    }

    setLoading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("confidence", "0.15");

      const res = await fetch("http://localhost:8000/detect/image", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Deteksi gagal");
      } else {
        setResult(data);
      }
    } catch {
      setError("Backend tidak dapat dihubungi — pastikan server berjalan");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.image_base64;
    a.download = "deteksi-hasil.jpg";
    a.click();
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`relative cursor-pointer rounded-xl border-2 border-dashed transition-colors flex flex-col items-center justify-center py-12 gap-3
          ${dragging ? "border-[#6366f1] bg-[#6366f115]" : "border-[#2a2a2a] hover:border-[#6366f1] bg-[#111]"}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
        {loading ? (
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 border-2 border-[#6366f1] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-[#9ca3af]">Mendeteksi...</p>
          </div>
        ) : (
          <>
            <svg className="w-10 h-10 text-[#4b5563]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-sm font-medium text-[#9ca3af]">
              Drag & drop atau <span className="text-[#6366f1]">klik untuk upload</span>
            </p>
            <p className="text-xs text-[#4b5563]">JPG, PNG, WEBP · maks 10MB</p>
          </>
        )}
      </div>

      {error && (
        <div className="bg-[#ef444415] border border-[#ef44441a] rounded-lg px-4 py-2 text-sm text-[#ef4444]">
          {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="flex flex-col gap-3">
          <div className="relative rounded-xl overflow-hidden border border-[#2a2a2a] bg-[#0f0f0f]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={result.image_base64} alt="Hasil deteksi" className="w-full object-contain max-h-[60vh]" />
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-[#9ca3af]">
              <span className="font-bold text-white">{result.total_objects}</span> objek terdeteksi
            </p>
            <Button
              onClick={handleDownload}
              size="sm"
              className="bg-[#6366f1] hover:bg-[#4f46e5] text-white text-xs h-7"
            >
              ↓ Download
            </Button>
          </div>

          {result.detections.length > 0 && (
            <div className="bg-[#111] rounded-xl border border-[#2a2a2a] divide-y divide-[#1f1f1f]">
              {result.detections.map((d, i) => {
                const color = classColor(d.class_id);
                return (
                  <div key={i} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                    <span className="flex-1 text-sm text-white">{d.class_name}</span>
                    <span
                      className="text-xs font-mono"
                      style={{ color: d.confidence >= 0.7 ? "#22c55e" : "#f59e0b" }}
                    >
                      {(d.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
