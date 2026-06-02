"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WebSocketFrame } from "@/types/detection";

type Status = "connecting" | "connected" | "disconnected" | "error";

const WS_URL = "ws://localhost:8000/ws/detection";
const MAX_RETRIES = 3;
const RETRY_DELAY = 2000;

export function useWebSocket() {
  const [status, setStatus] = useState<Status>("disconnected");
  const [lastFrame, setLastFrame] = useState<WebSocketFrame | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const retryRef = useRef(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const activeRef = useRef(false);

  const connect = useCallback(() => {
    if (!activeRef.current) return;
    setStatus("connecting");

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      retryRef.current = 0;
      setStatus("connected");
    };

    ws.onmessage = (ev) => {
      try {
        const data: WebSocketFrame = JSON.parse(ev.data);
        setLastFrame(data);
      } catch {
        // ignore malformed
      }
    };

    ws.onclose = () => {
      if (!activeRef.current) return;
      setStatus("disconnected");
      if (retryRef.current < MAX_RETRIES) {
        retryRef.current++;
        retryTimer.current = setTimeout(connect, RETRY_DELAY);
      } else {
        setStatus("error");
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }, []);

  const start = useCallback(() => {
    activeRef.current = true;
    retryRef.current = 0;
    connect();
  }, [connect]);

  const stop = useCallback(() => {
    activeRef.current = false;
    clearTimeout(retryTimer.current);
    wsRef.current?.close();
    wsRef.current = null;
    setStatus("disconnected");
    setLastFrame(null);
  }, []);

  const reconnect = useCallback(() => {
    retryRef.current = 0;
    wsRef.current?.close();
    connect();
  }, [connect]);

  useEffect(() => {
    return () => {
      activeRef.current = false;
      clearTimeout(retryTimer.current);
      wsRef.current?.close();
    };
  }, []);

  return { status, lastFrame, start, stop, reconnect };
}
