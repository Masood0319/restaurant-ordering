"use client";

import { useEffect, useRef } from "react";

/**
 * Subscribes to the authenticated SSE stream. The browser's EventSource
 * reconnects automatically if the connection drops.
 */
export function useRealtime(onEvent, { enabled = true } = {}) {
  const handlerRef = useRef(onEvent);
  handlerRef.current = onEvent;

  useEffect(() => {
    if (!enabled || typeof window === "undefined" || !("EventSource" in window)) {
      return undefined;
    }

    const source = new EventSource("/api/realtime/stream");

    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (!parsed?.event || parsed.event === "connected") return;
        handlerRef.current?.(parsed);
      } catch {
        // Ignore malformed frames and keep-alive comments.
      }
    };

    return () => source.close();
  }, [enabled]);
}
