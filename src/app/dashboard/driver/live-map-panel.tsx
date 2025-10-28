"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import MapComponent from "@/components/map";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, MapPin, RefreshCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const GEO_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 5000,
  timeout: 20000,
};

const MIN_TRANSMIT_INTERVAL_MS = 4000;

type DriverLiveMapProps = {
  busId: string;
};

type ShareStatus = "idle" | "pending" | "active" | "error";

type GeoPosition = {
  coords: GeolocationCoordinates;
  timestamp: number;
};

export default function DriverLiveMapPanel({ busId }: DriverLiveMapProps) {
  const [sharing, setSharing] = useState(false);
  const [status, setStatus] = useState<ShareStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastPing, setLastPing] = useState<number | null>(null);
  const lastPositionRef = useRef<GeoPosition | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastSentRef = useRef<number>(0);
  const { toast } = useToast();

  const sendLocationUpdate = useCallback(
    async (position: GeoPosition, force = false) => {
      const now = Date.now();
      if (!force && now - lastSentRef.current < MIN_TRANSMIT_INTERVAL_MS) {
        return;
      }

      lastPositionRef.current = position;

      try {
        const response = await fetch("/api/bus-locations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            busId,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
          }),
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => null);
          const cause = typeof payload?.error === "string" ? payload.error : "Failed to publish location";
          throw new Error(cause);
        }

        lastSentRef.current = now;
        setLastPing(now);
        setStatus("active");
        setErrorMessage(null);
      } catch (error) {
        console.error("Failed to publish driver location", error);
        setStatus("error");
        setErrorMessage(error instanceof Error ? error.message : "Unexpected error while publishing location.");
        toast({
          variant: "destructive",
          title: "Location update failed",
          description: error instanceof Error ? error.message : "Please try again.",
        });
      }
    },
    [busId, toast],
  );

  const startWatch = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setErrorMessage("Geolocation is not supported on this device.");
      toast({
        variant: "destructive",
        title: "Location unavailable",
        description: "Your browser does not support GPS access.",
      });
      return;
    }

    setStatus("pending");
    setErrorMessage(null);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        sendLocationUpdate({ coords: position.coords, timestamp: position.timestamp });
      },
      (geoError) => {
        console.error("Geolocation watch error", geoError);
        setStatus("error");
        setErrorMessage(geoError.message || "Cannot access GPS location.");
        toast({
          variant: "destructive",
          title: "GPS error",
          description: geoError.message || "Please allow GPS access in your browser settings.",
        });
      },
      GEO_OPTIONS,
    );
  }, [sendLocationUpdate, toast]);

  const stopWatch = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setStatus("idle");
  }, []);

  useEffect(() => {
    if (sharing) {
      startWatch();
      return () => {
        stopWatch();
      };
    }

    stopWatch();
    return undefined;
  }, [sharing, startWatch, stopWatch]);

  const handleToggleShare = (checked: boolean) => {
    if (checked === sharing) {
      return;
    }
    if (checked) {
      if (!("geolocation" in navigator)) {
        setErrorMessage("Geolocation is not supported on this device.");
        toast({
          variant: "destructive",
          title: "Location unavailable",
          description: "Your browser does not support GPS access.",
        });
        return;
      }

      setSharing(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          sendLocationUpdate({ coords: position.coords, timestamp: position.timestamp }, true);
        },
        (geoError) => {
          console.error("Initial GPS request failed", geoError);
          setErrorMessage(geoError.message || "Unable to read GPS location.");
          toast({
            variant: "destructive",
            title: "GPS permission required",
            description: geoError.message || "Please enable GPS permissions and try again.",
          });
          setSharing(false);
        },
        GEO_OPTIONS,
      );
    } else {
      setSharing(false);
    }
  };

  const handleSendManualPing = async () => {
    if (!lastPositionRef.current) {
      if (!("geolocation" in navigator)) {
        toast({
          variant: "destructive",
          title: "Location unavailable",
          description: "Your browser does not support GPS access.",
        });
        return;
      }

      setStatus("pending");
      navigator.geolocation.getCurrentPosition(
        (position) => {
          sendLocationUpdate({ coords: position.coords, timestamp: position.timestamp }, true);
        },
        (geoError) => {
          console.error("Manual GPS ping failed", geoError);
          setStatus("error");
          setErrorMessage(geoError.message || "Unable to read GPS location.");
        },
        GEO_OPTIONS,
      );
      return;
    }

    await sendLocationUpdate(lastPositionRef.current, true);
  };

  const renderStatusBadge = () => {
    switch (status) {
      case "active":
        return <Badge variant="default">Live</Badge>;
      case "pending":
        return (
          <Badge variant="outline" className="flex items-center gap-1">
            <Loader2 className="h-3 w-3 animate-spin" />
            Connecting
          </Badge>
        );
      case "error":
        return <Badge variant="destructive">GPS Error</Badge>;
      default:
        return <Badge variant="secondary">Paused</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="font-headline text-xl flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" /> Live Route
          </h3>
          <p className="text-sm text-muted-foreground">
            Toggle sharing to broadcast your GPS location to students in real time.
          </p>
        </div>
        <div className="flex items-center gap-4">
          {renderStatusBadge()}
          <div className="flex items-center gap-2">
            <Switch id="share-location" checked={sharing} onCheckedChange={handleToggleShare} />
            <Label htmlFor="share-location">Share location</Label>
          </div>
          <Button variant="outline" size="sm" onClick={handleSendManualPing} disabled={status === "pending"}>
            <RefreshCcw className="mr-2 h-4 w-4" />
            Ping now
          </Button>
        </div>
      </div>

      {errorMessage && (
        <Alert variant="destructive">
          <AlertTitle>Location issue</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <div className="h-[50vh] min-h-[360px]">
        <MapComponent busId={busId} />
      </div>

      <div className="text-xs text-muted-foreground">
        {lastPing ? `Last update ${new Date(lastPing).toLocaleTimeString()}` : "Waiting for first GPS update..."}
      </div>
    </div>
  );
}
