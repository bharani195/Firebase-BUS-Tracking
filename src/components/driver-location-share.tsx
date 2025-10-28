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
const DRIVER_LOCATION_API_KEY = process.env.NEXT_PUBLIC_DRIVER_LOCATION_API_KEY;

type DriverLocationShareProps = {
  busId: string;
  className?: string;
};

type LocationError = Error & { shouldStop?: boolean };

export function DriverLocationShare({ busId, className }: DriverLocationShareProps) {
  const [sharing, setSharing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPing, setLastPing] = useState<number | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const lastSentRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const trimmedBusId = useMemo(() => busId.trim(), [busId]);
  const canShareLocation = Boolean(trimmedBusId);

  const cleanupWatch = useCallback(() => {
    if (typeof navigator !== "undefined" && navigator.geolocation && watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    watchIdRef.current = null;
  }, []);

  const clearRemoteLocation = useCallback(() => {
    if (!trimmedBusId) {
      return;
    }

    const params = new URLSearchParams({ busId: trimmedBusId });
    if (DRIVER_LOCATION_API_KEY) {
      params.set("apiKey", DRIVER_LOCATION_API_KEY);
    }

    fetch(`/api/bus-locations?${params.toString()}`, { method: "DELETE" }).catch((err) => {
      console.error("Failed to clear remote bus location", err);
    });
  }, [trimmedBusId]);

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

  const sendLocation = useCallback(
    async (coords: GeolocationCoordinates, { force = false }: { force?: boolean } = {}) => {
      if (!trimmedBusId) {
        throw Object.assign(new Error("A bus ID is required to share your location."), { shouldStop: true });
      }

      const now = Date.now();
      if (!force && now - lastSentRef.current < MIN_UPDATE_INTERVAL_MS) {
        return;
      }

      lastSentRef.current = now;

      const payload: Record<string, unknown> = {
        busId: trimmedBusId,
        latitude: coords.latitude,
        longitude: coords.longitude,
        timestamp: new Date().toISOString(),
      };

      if (DRIVER_LOCATION_API_KEY) {
        payload.apiKey = DRIVER_LOCATION_API_KEY;
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const response = await fetch("/api/bus-locations", {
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
            typeof data?.error === "string"
              ? data.error
              : `Failed to update location (status ${response.status}).`;
          const error: LocationError = Object.assign(new Error(message), {
            shouldStop: response.status === 401 || response.status === 403,
          });
          throw error;
        }

        setLastPing(now);
        setError(null);
      } catch (err) {
        const locationError = err as LocationError;
        console.error("Failed to publish driver location", locationError);
        throw locationError;
      }
    },
    [trimmedBusId],
  );

  const handleGeoError = useCallback(
    (geoError: GeolocationPositionError) => {
      if (geoError.code === geoError.PERMISSION_DENIED) {
        setError("Location permission denied. Enable GPS access to share your route.");
        stopSharing();
        return;
      }

      if (geoError.code === geoError.POSITION_UNAVAILABLE) {
        setError("Location signal unavailable. Move to an open area and try again.");
        return;
      }

      if (geoError.code === geoError.TIMEOUT) {
        console.warn("GPS timeout while sharing location", geoError);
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
      setError("Assign a bus ID to your profile before enabling live tracking.");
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
      (error) => {
        handleGeoError(error);
        if (error.code === error.PERMISSION_DENIED) {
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

  const statusLabel = sharing ? "Live" : "Offline";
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
          id="location-sharing"
          checked={sharing}
          disabled={pending || !canShareLocation}
          onCheckedChange={onToggleChange}
        />
        <Label htmlFor="location-sharing" className="font-medium">
          Share Location
        </Label>
        <span className={cn("text-sm font-semibold", statusClass)}>{statusLabel}</span>
      </div>
      <p className="text-xs text-muted-foreground">{lastPingLabel}</p>
      {error && <p className="text-xs text-destructive max-w-xs text-right">{error}</p>}
      {!error && !canShareLocation && (
        <p className="text-xs text-muted-foreground max-w-xs text-right">
          Ask your administrator to assign a bus ID to enable live GPS updates.
        </p>
      )}
      {!error && DRIVER_LOCATION_API_KEY === undefined && (
        <p className="text-[11px] text-amber-500 max-w-xs text-right">
          Tip: Set NEXT_PUBLIC_DRIVER_LOCATION_API_KEY to protect the upload endpoint.
        </p>
      )}
    </div>
  );
}
