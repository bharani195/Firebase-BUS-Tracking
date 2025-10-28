"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 0,
};

const MIN_UPDATE_INTERVAL_MS = 5000;

type StudentLocationShareProps = {
  studentId: string;
  className?: string;
};

type LocationError = Error & { shouldStop?: boolean };

export function StudentLocationShare({ studentId, className }: StudentLocationShareProps) {
  const [sharing, setSharing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPing, setLastPing] = useState<number | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const lastSentRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const trimmedStudentId = useMemo(() => studentId.trim(), [studentId]);
  const canShareLocation = Boolean(trimmedStudentId);

  const cleanupWatch = useCallback(() => {
    if (typeof navigator !== "undefined" && navigator.geolocation && watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    watchIdRef.current = null;
  }, []);

  const clearRemoteLocation = useCallback(() => {
    fetch("/api/student-locations", { method: "DELETE" }).catch((err) => {
      console.error("Failed to clear student location", err);
    });
  }, []);

  const stopSharing = useCallback(
    (options?: { skipState?: boolean; skipRemote?: boolean }) => {
      cleanupWatch();
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      lastSentRef.current = 0;

      if (!options?.skipRemote) {
        clearRemoteLocation();
      }

      if (!options?.skipState && mountedRef.current) {
        setSharing(false);
        setPending(false);
      }

      setLastPing(null);
      setError(null);
    },
    [cleanupWatch, clearRemoteLocation],
  );

  useEffect(() => {
    return () => {
      mountedRef.current = false;
      stopSharing({ skipState: true });
    };
  }, [stopSharing]);

  const sendLocation = useCallback(async (coords: GeolocationCoordinates, { force = false }: { force?: boolean } = {}) => {
    if (!trimmedStudentId) {
      throw Object.assign(new Error("A student profile is required before sharing location."), { shouldStop: true });
    }

    const now = Date.now();
    if (!force && now - lastSentRef.current < MIN_UPDATE_INTERVAL_MS) {
      return;
    }

    lastSentRef.current = now;

    const payload = {
      latitude: coords.latitude,
      longitude: coords.longitude,
      timestamp: new Date().toISOString(),
    };

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch("/api/student-locations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        const message =
          typeof data?.error === "string" ? data.error : `Failed to update location (status ${response.status}).`;
        const locationError: LocationError = Object.assign(new Error(message), {
          shouldStop: response.status === 401 || response.status === 403,
        });
        throw locationError;
      }

      setLastPing(now);
      setError(null);
    } catch (err) {
      const locationError = err as LocationError;
      console.error("Failed to publish student location", locationError);
      throw locationError;
    }
  }, [trimmedStudentId]);

  const handleGeoError = useCallback(
    (geoError: GeolocationPositionError) => {
      if (geoError.code === geoError.PERMISSION_DENIED) {
        setError("Location permission denied. Allow GPS access to share your pickup point.");
        stopSharing();
        return;
      }

      if (geoError.code === geoError.POSITION_UNAVAILABLE) {
        setError("Location signal unavailable. Move to an open area and try again.");
        return;
      }

      if (geoError.code === geoError.TIMEOUT) {
        console.warn("GPS timeout while sharing student location", geoError);
        setError(null);
        return;
      }

      setError("Unable to access your GPS location.");
    },
    [stopSharing],
  );

  const startWatch = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      return;
    }

    if (watchIdRef.current !== null) {
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        void sendLocation(pos.coords).catch((err: LocationError) => {
          setError(err.message);
          if (err.shouldStop) {
            stopSharing();
          }
        });
      },
      (error) => {
        handleGeoError(error);
      },
      GEOLOCATION_OPTIONS,
    );
  }, [handleGeoError, sendLocation, stopSharing]);

  const startSharing = useCallback(() => {
    if (watchIdRef.current !== null) {
      return;
    }

    if (!canShareLocation) {
      setError("Your profile is missing an ID. Contact support before enabling tracking.");
      setSharing(false);
      return;
    }

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("This device does not support GPS location sharing.");
      setSharing(false);
      return;
    }

    setPending(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        void sendLocation(position.coords, { force: true }).catch((err: LocationError) => {
          setError(err.message);
          if (err.shouldStop) {
            stopSharing();
          }
        });

        startWatch();
        setPending(false);
      },
      (geoError) => {
        handleGeoError(geoError);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setPending(false);
          return;
        }

        startWatch();
        setPending(false);
      },
      GEOLOCATION_OPTIONS,
    );
  }, [canShareLocation, handleGeoError, sendLocation, startWatch, stopSharing]);

  const onToggleChange = useCallback(
    (checked: boolean) => {
      if (checked) {
        setSharing(true);
        startSharing();
      } else {
        setError(null);
        stopSharing();
      }
    },
    [startSharing, stopSharing],
  );

  const statusLabel = sharing ? "Sharing" : "Offline";
  const statusClass = sharing ? "text-emerald-500" : "text-muted-foreground";

  const lastPingLabel = useMemo(() => {
    if (!lastPing) {
      return sharing ? "Connecting to GPS..." : "Location sharing is off.";
    }

    const secondsAgo = Math.round((Date.now() - lastPing) / 1000);
    if (secondsAgo < 5) {
      return "Last update: just now";
    }
    if (secondsAgo < 60) {
      return `Last update: ${secondsAgo}s ago`;
    }
    const minutes = Math.floor(secondsAgo / 60);
    return `Last update: ${minutes}m ago`;
  }, [lastPing, sharing]);

  return (
    <div className={cn("flex flex-col items-end gap-1", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Switch
          id="student-location-sharing"
          checked={sharing}
          disabled={pending || !canShareLocation}
          onCheckedChange={onToggleChange}
        />
        <Label htmlFor="student-location-sharing" className="font-medium">
          Share My Location
        </Label>
        <span className={cn("text-sm font-semibold", statusClass)}>{statusLabel}</span>
      </div>
      <p className="text-xs text-muted-foreground">{lastPingLabel}</p>
      {error && <p className="text-xs text-destructive max-w-xs text-right">{error}</p>}
      {!error && !canShareLocation && (
        <p className="text-xs text-muted-foreground max-w-xs text-right">
          Your account needs a valid student ID before you can share your location.
        </p>
      )}
    </div>
  );
}
