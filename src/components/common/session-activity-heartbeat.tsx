"use client";

import { useEffect, useRef } from "react";
import { pingSessionActivity } from "@/actions/session-action";
import { SESSION_HEARTBEAT_INTERVAL_MS } from "@/lib/session-policy";

export function SessionActivityHeartbeat() {
  const inFlightRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const ping = async () => {
      if (cancelled || inFlightRef.current) {
        return;
      }

      inFlightRef.current = true;
      try {
        await pingSessionActivity();
      } catch {
        // Heartbeat failure must never break the dashboard UI.
      } finally {
        inFlightRef.current = false;
      }
    };

    const handleFocus = () => {
      void ping();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void ping();
      }
    };

    void ping();
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void ping();
      }
    }, SESSION_HEARTBEAT_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, []);

  return null;
}
