"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface BusLocation {
  lat: number;
  lng: number;
  timestamp: number;
}

interface LeafletMapInnerProps {
  center: [number, number];
  busLocations: Record<string, BusLocation>;
  isAdminView: boolean;
  busId: string;
}

function RecenterMap({ center }: { center: [number, number] }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center);
  }, [center, map]);

  return null;
}

export default function LeafletMapInner({
  center,
  busLocations,
  isAdminView,
  busId,
}: LeafletMapInnerProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const defaultIcon = L.icon({
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
    });

    L.Marker.prototype.options.icon = defaultIcon;
    setReady(true);
  }, []);

  if (!ready) {
    return null;
  }

  return (
    <MapContainer
      key={`map-${isAdminView ? "admin" : busId}`}
      center={center}
      zoom={13}
      scrollWheelZoom
      style={{ width: "100%", height: "100%", minHeight: "400px" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <RecenterMap center={center} />
      {isAdminView
        ? Object.entries(busLocations).map(([id, location]) => (
            <Marker key={id} position={[location.lat, location.lng]}>
              <Popup>
                <strong>Bus ID:</strong> {id}
                <br />
                <strong>Last Update:</strong> {new Date(location.timestamp).toLocaleTimeString()}
              </Popup>
            </Marker>
          ))
        : busLocations[busId] && (
            <Marker position={[busLocations[busId].lat, busLocations[busId].lng]}>
              <Popup>
                <strong>Your Bus</strong>
                <br />
                <strong>Last Update:</strong> {new Date(busLocations[busId].timestamp).toLocaleTimeString()}
              </Popup>
            </Marker>
          )}
    </MapContainer>
  );
}
