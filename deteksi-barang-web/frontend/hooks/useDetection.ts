"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useWebSocket } from "./useWebSocket";
import type { Detection, LogEntry, ModelInfo } from "@/types/detection";

const LOG_INTERVAL = 5000;
const MAX_LOG_ENTRIES = 500;

export function useDetection() {
  const ws = useWebSocket();
  const [currentDetections, setCurrentDetections] = useState<Detection[]>([]);
  const [fps, setFps] = useState(0);
  const [totalObjects, setTotalObjects] = useState(0);
  const [, setSessionStart] = useState<number | null>(null);
  const [sessionTime, setSessionTime] = useState("00:00:00");
  const [log, setLog] = useState<LogEntry[]>([]);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [cameraStatus, setCameraStatus] = useState<string>("");
  const logTimerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const logIdRef = useRef(0);
  const pendingDetectionsRef = useRef<Detection[]>([]);

  // Fetch model info on mount
  useEffect(() => {
    fetch("http://localhost:8000/health")
      .then((r) => r.json())
      .then((d) => {
        setModelInfo({
          classes: d.classes,
          confidence_threshold: 0.15,
          iou_threshold: 0.45,
          model_name: "YOLOv8",
          device: d.device,
        });
      })
      .catch(() => {});
  }, []);

  // Session timer
  useEffect(() => {
    if (ws.status !== "connected") return;
    const start = Date.now();
    setSessionStart(start);

    const t = setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      const h = Math.floor(elapsed / 3600).toString().padStart(2, "0");
      const m = Math.floor((elapsed % 3600) / 60).toString().padStart(2, "0");
      const s = (elapsed % 60).toString().padStart(2, "0");
      setSessionTime(`${h}:${m}:${s}`);
    }, 1000);

    return () => clearInterval(t);
  }, [ws.status]);

  // Log every 5 seconds
  useEffect(() => {
    logTimerRef.current = setInterval(() => {
      const dets = pendingDetectionsRef.current;
      if (dets.length === 0) return;

      const classes = [...new Set(dets.map((d) => d.class_name))];
      const entry: LogEntry = {
        id: ++logIdRef.current,
        timestamp: new Date().toLocaleTimeString(),
        classes,
        total: dets.length,
      };

      setLog((prev) => {
        const next = [entry, ...prev];
        return next.length > MAX_LOG_ENTRIES ? next.slice(0, MAX_LOG_ENTRIES) : next;
      });
    }, LOG_INTERVAL);

    return () => clearInterval(logTimerRef.current);
  }, []);

  // Process incoming frames
  useEffect(() => {
    if (!ws.lastFrame) return;
    const frame = ws.lastFrame;

    if (frame.type === "frame") {
      const dets = frame.detections ?? [];
      setCurrentDetections(dets);
      setFps(frame.fps ?? 0);
      setTotalObjects(frame.total_objects ?? 0);
      pendingDetectionsRef.current = dets;
      setCameraStatus("");
    } else if (frame.type === "status") {
      setCameraStatus(frame.message ?? "");
    }
  }, [ws.lastFrame]);

  const clearLog = useCallback(() => setLog([]), []);

  return {
    ws,
    currentDetections,
    fps,
    totalObjects,
    sessionTime,
    log,
    clearLog,
    modelInfo,
    cameraStatus,
  };
}
