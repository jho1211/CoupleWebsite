import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

const VANCOUVER = {
  lat: 49.2827,
  lng: -123.1207
};

function markerElement(visited) {
  const el = document.createElement("div");
  el.style.width = "34px";
  el.style.height = "34px";
  el.style.borderRadius = "999px";
  el.style.display = "grid";
  el.style.placeItems = "center";
  el.style.cursor = "pointer";
  el.style.boxShadow = "0 8px 20px rgba(0,0,0,0.24)";
  el.style.background = visited ? "#7c44c9" : "#ff8a3d";
  el.style.color = "#fff";
  el.style.fontWeight = "700";
  el.textContent = visited ? "✓" : "🍽";
  return el;
}

export default function MapboxMap({ restaurants, selectedId, onSelect }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  useEffect(() => {
    const token = import.meta.env.PUBLIC_MAPBOX_TOKEN || "";
    if (!containerRef.current || !token || mapRef.current) return;

    mapboxgl.accessToken = token;
    mapRef.current = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [VANCOUVER.lng, VANCOUVER.lat],
      zoom: 11
    });

    return () => {
      markersRef.current.forEach((entry) => entry.remove());
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((entry) => entry.remove());
    markersRef.current = restaurants.map((item) => {
      const el = markerElement(Boolean(item.visited));
      el.addEventListener("click", () => onSelect(item._id));

      return new mapboxgl.Marker({ element: el })
        .setLngLat([item.coordinates?.lng ?? VANCOUVER.lng, item.coordinates?.lat ?? VANCOUVER.lat])
        .addTo(map);
    });
  }, [restaurants, onSelect]);

  useEffect(() => {
    if (!selectedId) return;
    const map = mapRef.current;
    if (!map) return;

    const target = restaurants.find((item) => item._id === selectedId);
    if (!target) return;

    map.flyTo({
      center: [target.coordinates?.lng ?? VANCOUVER.lng, target.coordinates?.lat ?? VANCOUVER.lat],
      zoom: 14,
      duration: 900
    });
  }, [selectedId, restaurants]);

  if (!import.meta.env.PUBLIC_MAPBOX_TOKEN) {
    return (
      <div style={{ padding: "1rem", color: "#333" }}>
        PUBLIC_MAPBOX_TOKEN is missing. Add it to apps/web/.env to enable the interactive map.
      </div>
    );
  }

  return <div ref={containerRef} style={{ width: "100%", minHeight: 240, borderRadius: "20px" }} />;
}
