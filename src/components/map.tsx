"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";

type BusLocation = {
  lat: number;
  lng: number;
  timestamp: number;
};

type StudentLocation = {
  studentId: string;
  lat: number;
  lng: number;
  timestamp: number;
  busId?: string | null;
};

type MapComponentProps = {
  isAdminView?: boolean;
  busId?: string;
  studentId?: string;
};

type LeafletModule = typeof import("leaflet");
type LeafletMap = import("leaflet").Map;
type LeafletLayerGroup = import("leaflet").LayerGroup;
type LeafletMarker = import("leaflet").Marker;
type LeafletPolyline = import("leaflet").Polyline;
type LeafletDivIcon = import("leaflet").DivIcon;

const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const defaultCenter: [number, number] = [28.6139, 77.209];
const POLL_INTERVAL_MS = 5000;
const TRAIL_LENGTH = 8;
const STALE_THRESHOLD_MS = 90_000;

export default function MapComponent({ isAdminView = false, busId = "bus_01", studentId }: MapComponentProps) {
  const [busLocations, setBusLocations] = useState<Record<string, BusLocation>>({});
  const [center, setCenter] = useState<[number, number]>(defaultCenter);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [studentLocation, setStudentLocation] = useState<StudentLocation | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<LeafletModule | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersLayerRef = useRef<LeafletLayerGroup | null>(null);
  const iconsRef = useRef<{ fresh: LeafletDivIcon; stale: LeafletDivIcon } | null>(null);
  const markersRef = useRef<Record<string, LeafletMarker>>({});
  const trailsRef = useRef<Record<string, [number, number][]>>({});
  const polylinesRef = useRef<Record<string, LeafletPolyline>>({});
  const studentMarkerRef = useRef<LeafletMarker | null>(null);
  const studentLineRef = useRef<LeafletPolyline | null>(null);
  const studentDistanceMarkerRef = useRef<LeafletMarker | null>(null);
  const studentIconsRef = useRef<Record<string, LeafletDivIcon>>({});

  useEffect(() => {
    let cancelled = false;

    async function initialiseLeaflet() {
      try {
        const leafletModule = await import("leaflet");
        await import("leaflet/dist/leaflet.css");

        if (cancelled) {
          return;
        }

        const leaflet: LeafletModule =
          (leafletModule as unknown as { default?: LeafletModule }).default ?? (leafletModule as LeafletModule);

        leafletRef.current = leaflet;

        if (!iconsRef.current) {
          iconsRef.current = {
            fresh: createBusIcon(leaflet, false),
            stale: createBusIcon(leaflet, true),
          };
        }

        if (!containerRef.current || mapRef.current) {
          setMapReady(Boolean(mapRef.current));
          return;
        }

        const mapInstance = leaflet.map(containerRef.current, {
          center: defaultCenter,
          zoom: 13,
          zoomControl: true,
        });

        leaflet
          .tileLayer(TILE_URL, {
            attribution: TILE_ATTRIBUTION,
            maxZoom: 19,
          })
          .addTo(mapInstance);

        const markersLayer = leaflet.layerGroup().addTo(mapInstance);

        mapRef.current = mapInstance;
        markersLayerRef.current = markersLayer;
        setMapReady(true);
      } catch (error) {
        console.error("Failed to load Leaflet:", error);
        if (!cancelled) {
          setErrorMessage("Unable to load map library right now.");
          setIsLoading(false);
        }
      }
    }

    initialiseLeaflet();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      Object.values(markersRef.current).forEach((marker) => marker.remove());
      Object.values(polylinesRef.current).forEach((polyline) => polyline.remove());
      markersRef.current = {};
      polylinesRef.current = {};
      trailsRef.current = {};
      markersLayerRef.current = null;
      leafletRef.current = null;
      iconsRef.current = null;
      studentIconsRef.current = {};
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadLocations(initialLoad: boolean) {
      try {
        const queryParam = isAdminView ? "" : `?busId=${encodeURIComponent(busId)}`;
        const response = await fetch(`/api/bus-locations${queryParam}`, { cache: "no-store" });

        if (!response.ok) {
          throw new Error(`Server returned ${response.status}`);
        }

        const payload = await response.json();

        if (!payload?.success || !Array.isArray(payload.data)) {
          throw new Error(payload?.error || "Unexpected response shape");
        }

        if (!active) {
          return;
        }

        const mapped: Record<string, BusLocation> = {};
        for (const entry of payload.data) {
          if (!entry?.busId || typeof entry.latitude !== "number" || typeof entry.longitude !== "number") {
            continue;
          }

          mapped[entry.busId] = {
            lat: entry.latitude,
            lng: entry.longitude,
            timestamp: entry.timestamp ? new Date(entry.timestamp).getTime() : Date.now(),
          };
        }

        setBusLocations(mapped);
        setErrorMessage(null);

        if (Object.keys(mapped).length > 0) {
          if (isAdminView) {
            const locations = Object.values(mapped);
            const avgLat = locations.reduce((acc, loc) => acc + loc.lat, 0) / locations.length;
            const avgLng = locations.reduce((acc, loc) => acc + loc.lng, 0) / locations.length;
            setCenter([avgLat, avgLng]);
          } else if (mapped[busId]) {
            setCenter([mapped[busId].lat, mapped[busId].lng]);
          }
        } else if (initialLoad) {
          setCenter(defaultCenter);
        }
      } catch (error) {
        console.error("Error fetching bus locations:", error);
        if (initialLoad) {
          setBusLocations({});
          setErrorMessage("Unable to load bus location data right now.");
        }
      } finally {
        if (initialLoad && active) {
          setIsLoading(false);
        }
      }
    }

    loadLocations(true);
    const interval = setInterval(() => loadLocations(false), POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [busId, isAdminView]);

  // Poll for student location when a studentId is provided (client-side only)
  useEffect(() => {
    let active = true;

    const resolvedStudentId = studentId?.trim();

    if (!resolvedStudentId) {
      setStudentLocation(null);
      return;
    }

    const studentIdForFetch: string = resolvedStudentId;

    async function loadStudentLocation(initial: boolean) {
      try {
        const response = await fetch(`/api/student-locations?studentId=${encodeURIComponent(studentIdForFetch)}`, {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(`Server returned ${response.status}`);
        }

        const payload = await response.json();
        if (!payload?.success || !Array.isArray(payload.data)) {
          throw new Error(payload?.error || "Unexpected response shape");
        }

        if (!active) return;

        const item = payload.data[0];
        if (!item || typeof item.latitude !== "number" || typeof item.longitude !== "number" || !item.studentId) {
          setStudentLocation(null);
          return;
        }

        setStudentLocation({
          studentId: String(item.studentId),
          lat: item.latitude,
          lng: item.longitude,
          timestamp: item.timestamp ? new Date(item.timestamp).getTime() : Date.now(),
          busId: item.busId ?? null,
        });
      } catch (err) {
        console.error("Error fetching student location:", err);
        if (initial) {
          setStudentLocation(null);
        }
      }
    }

    loadStudentLocation(true);
    const interval = setInterval(() => loadStudentLocation(false), POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [studentId]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) {
      return;
    }

    const currentZoom = mapRef.current.getZoom();
    mapRef.current.setView(center, currentZoom, { animate: false });
  }, [center, mapReady]);

  useEffect(() => {
    const leaflet = leafletRef.current;
    const markersLayer = markersLayerRef.current;
    const icons = iconsRef.current;

    if (!leaflet || !markersLayer || !icons) {
      return;
    }

    const idsToRender = isAdminView
      ? Object.keys(busLocations)
      : busLocations[busId]
        ? [busId]
        : [];

    const now = Date.now();

    // Remove stale markers not present in new data
    Object.keys(markersRef.current).forEach((id) => {
      if (!idsToRender.includes(id)) {
        markersRef.current[id].remove();
        delete markersRef.current[id];
        polylinesRef.current[id]?.remove();
        delete polylinesRef.current[id];
        delete trailsRef.current[id];
      }
    });

    idsToRender.forEach((id) => {
      const location = busLocations[id];
      if (!location) {
        return;
      }

      const isStale = now - location.timestamp > STALE_THRESHOLD_MS;
      const icon = isStale ? icons.stale : icons.fresh;

      let marker = markersRef.current[id];

      if (!marker) {
        marker = leaflet
          .marker([location.lat, location.lng], { icon })
          .bindPopup(
            isAdminView
              ? `<strong>Bus ID:</strong> ${id}<br/><strong>Last Update:</strong> ${new Date(location.timestamp).toLocaleTimeString()}`
              : `<strong>Your Bus</strong><br/><strong>Last Update:</strong> ${new Date(location.timestamp).toLocaleTimeString()}`,
          );

        marker.addTo(markersLayer);
        markersRef.current[id] = marker;
      } else {
        marker.setLatLng([location.lat, location.lng]);
        marker.setIcon(icon);
        marker.setPopupContent(
          isAdminView
            ? `<strong>Bus ID:</strong> ${id}<br/><strong>Last Update:</strong> ${new Date(location.timestamp).toLocaleTimeString()}`
            : `<strong>Your Bus</strong><br/><strong>Last Update:</strong> ${new Date(location.timestamp).toLocaleTimeString()}`,
        );
      }

      const trailPoints = trailsRef.current[id] ?? [];
      trailPoints.push([location.lat, location.lng]);
      if (trailPoints.length > TRAIL_LENGTH) {
        trailPoints.shift();
      }
      trailsRef.current[id] = trailPoints;

      if (!polylinesRef.current[id]) {
        polylinesRef.current[id] = leaflet
          .polyline(trailPoints, { color: "#facc15", weight: 3, opacity: 0.6 })
          .addTo(markersLayer);
      } else {
        polylinesRef.current[id].setLatLngs(trailPoints);
      }
    });
  }, [busLocations, isAdminView, busId]);

  // Render student marker, line, and distance label
  useEffect(() => {
    const leaflet = leafletRef.current;
    const markersLayer = markersLayerRef.current;

    if (!leaflet || !markersLayer) return;

    // remove existing student overlays if no student location
    if (!studentLocation) {
      if (studentMarkerRef.current) {
        studentMarkerRef.current.remove();
        studentMarkerRef.current = null;
      }
      if (studentLineRef.current) {
        studentLineRef.current.remove();
        studentLineRef.current = null;
      }
      if (studentDistanceMarkerRef.current) {
        studentDistanceMarkerRef.current.remove();
        studentDistanceMarkerRef.current = null;
      }
      return;
    }

    // create or update student marker
    const sLatLng: [number, number] = [studentLocation.lat, studentLocation.lng];

    const studentVariant = pickStudentVariant(studentLocation.studentId);
    let studentIcon = studentIconsRef.current[studentVariant.id];

    if (!studentIcon) {
      studentIcon = createStudentIcon(leaflet, studentVariant);
      studentIconsRef.current[studentVariant.id] = studentIcon;
    }

    if (!studentMarkerRef.current) {
      studentMarkerRef.current = leaflet.marker(sLatLng, { icon: studentIcon }).addTo(markersLayer);
    } else {
      studentMarkerRef.current.setIcon(studentIcon);
      studentMarkerRef.current.setLatLng(sLatLng);
    }

    const isSelf = studentId && studentLocation.studentId === studentId;
    const popupLabel = isSelf ? "Your location" : `Student: ${studentLocation.studentId}`;
    const lastUpdated = new Date(studentLocation.timestamp).toLocaleTimeString();
    studentMarkerRef.current.bindPopup(`<strong>${popupLabel}</strong><br/><span>Last update: ${lastUpdated}</span>`);

    // draw line between student and the selected bus (if available)
    const bus = busLocations[busId];
    if (bus) {
      const busLatLng: [number, number] = [bus.lat, bus.lng];

      if (!studentLineRef.current) {
        studentLineRef.current = leaflet
          .polyline([sLatLng, busLatLng], { color: studentVariant.lineColor, weight: 2, dashArray: "6 4" })
          .addTo(markersLayer);
      } else {
        studentLineRef.current.setLatLngs([sLatLng, busLatLng]);
        studentLineRef.current.setStyle({ color: studentVariant.lineColor });
      }

      // distance marker at midpoint
      const distanceMeters = computeDistanceMeters(sLatLng[0], sLatLng[1], busLatLng[0], busLatLng[1]);
      const label = formatDistance(distanceMeters);
      const midLat = (sLatLng[0] + busLatLng[0]) / 2;
      const midLng = (sLatLng[1] + busLatLng[1]) / 2;

      const labelIcon = leaflet.divIcon({
        className: "distance-label",
        html: `<div class="distance-label__bubble" style="--distance-chip-bg:${studentVariant.chipBg};--distance-chip-fg:${studentVariant.chipFg};">${label}</div>`,
        iconSize: [80, 28],
        iconAnchor: [40, 14],
      });

      if (!studentDistanceMarkerRef.current) {
        studentDistanceMarkerRef.current = leaflet.marker([midLat, midLng], { icon: labelIcon, interactive: false }).addTo(markersLayer);
      } else {
        studentDistanceMarkerRef.current.setLatLng([midLat, midLng]);
        studentDistanceMarkerRef.current.setIcon(labelIcon);
      }
    } else {
      // no bus available — remove line/label
      if (studentLineRef.current) {
        studentLineRef.current.remove();
        studentLineRef.current = null;
      }
      if (studentDistanceMarkerRef.current) {
        studentDistanceMarkerRef.current.remove();
        studentDistanceMarkerRef.current = null;
      }
    }
  }, [studentLocation, busLocations, busId]);

  function toRad(deg: number) {
    return (deg * Math.PI) / 180;
  }

  function computeDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
    // Haversine
    const R = 6371000; // meters
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  }

  function formatDistance(meters: number) {
    if (meters < 1000) return `${meters} m`;
    return `${(meters / 1000).toFixed(1)} km`;
  }

  const hasLocations = Object.keys(busLocations).length > 0;

  return (
    <div className="relative h-full w-full rounded-lg overflow-hidden">
      <div ref={containerRef} className="h-full w-full min-h-[400px] bg-muted" />

      {!mapReady && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-secondary/80">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Loading map assets...</p>
          </div>
        </div>
      )}

      {mapReady && isLoading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-secondary/60">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Loading bus locations...</p>
          </div>
        </div>
      )}

      {mapReady && errorMessage && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-secondary/80">
          <div className="text-center px-4">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-2" />
            <p className="text-muted-foreground">{errorMessage}</p>
          </div>
        </div>
      )}

      {mapReady && !isLoading && !errorMessage && !hasLocations && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="rounded-full bg-background/90 px-4 py-2 text-sm text-muted-foreground shadow-lg border">
            No bus location data available.
          </div>
        </div>
      )}
    </div>
  );
}

function createBusIcon(leaflet: LeafletModule, isStale: boolean): LeafletDivIcon {
  return leaflet.divIcon({
    className: "bus-marker-wrapper",
    html: `
      <div class="bus-marker${isStale ? " bus-marker--stale" : ""}">
        <div class="bus-marker__body">
          <span class="bus-marker__window"></span>
          <span class="bus-marker__window"></span>
          <span class="bus-marker__window"></span>
        </div>
        <div class="bus-marker__wheels">
          <span></span>
          <span></span>
        </div>
      </div>
    `,
    iconSize: [48, 48],
    iconAnchor: [24, 34],
    popupAnchor: [0, -28],
  });
}

type StudentIconVariant = {
  id: string;
  className: string;
  lineColor: string;
  chipBg: string;
  chipFg: string;
};

const STUDENT_ICON_VARIANTS: StudentIconVariant[] = [
  {
    id: "crimson",
    className: "student-pin student-pin--crimson",
    lineColor: "#ef4444",
    chipBg: "rgba(239,68,68,0.92)",
    chipFg: "#ffffff",
  },
  {
    id: "emerald",
    className: "student-pin student-pin--emerald",
    lineColor: "#10b981",
    chipBg: "rgba(16,185,129,0.9)",
    chipFg: "#052e16",
  },
  {
    id: "amber",
    className: "student-pin student-pin--amber",
    lineColor: "#f59e0b",
    chipBg: "rgba(245,158,11,0.9)",
    chipFg: "#422006",
  },
  {
    id: "sapphire",
    className: "student-pin student-pin--sapphire",
    lineColor: "#0ea5e9",
    chipBg: "rgba(14,165,233,0.92)",
    chipFg: "#082f49",
  },
  {
    id: "violet",
    className: "student-pin student-pin--violet",
    lineColor: "#8b5cf6",
    chipBg: "rgba(139,92,246,0.9)",
    chipFg: "#1e1b4b",
  },
  {
    id: "rose",
    className: "student-pin student-pin--rose",
    lineColor: "#e11d48",
    chipBg: "rgba(225,29,72,0.92)",
    chipFg: "#fff5f7",
  },
  {
    id: "slate",
    className: "student-pin student-pin--slate",
    lineColor: "#475569",
    chipBg: "rgba(71,85,105,0.92)",
    chipFg: "#f8fafc",
  },
  {
    id: "lime",
    className: "student-pin student-pin--lime",
    lineColor: "#84cc16",
    chipBg: "rgba(132,204,22,0.9)",
    chipFg: "#1a2e05",
  },
];

function pickStudentVariant(studentId: string): StudentIconVariant {
  const hash = hashStudentId(studentId);
  return STUDENT_ICON_VARIANTS[hash % STUDENT_ICON_VARIANTS.length];
}

function hashStudentId(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function createStudentIcon(leaflet: LeafletModule, variant: StudentIconVariant): LeafletDivIcon {
  return leaflet.divIcon({
    className: "student-pin-wrapper",
    html: `
      <div class="${variant.className}">
        <div class="student-pin__pulse"></div>
        <div class="student-pin__body">
          <svg class="student-pin__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="12" cy="6.5" r="4.2" fill="currentColor"></circle>
            <path d="M6 21v-4.5a3.5 3.5 0 0 1 3.5-3.5h5a3.5 3.5 0 0 1 3.5 3.5V21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
          </svg>
        </div>
      </div>
    `,
    iconSize: [48, 58],
    iconAnchor: [24, 52],
    popupAnchor: [0, -38],
  });
}
