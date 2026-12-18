"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useEffectEvent, useRef } from "react";
import { formatMinutes, timeOf, type PlacedWaypoint } from "@/lib/trip";
import type { RouteSegment } from "@/lib/types";

export type MapStop = { waypoint: PlacedWaypoint; number: number };
export type MapControls = { zoomIn: () => void; zoomOut: () => void };

const EUROPE: L.LatLngTuple = [46, 15];

function pinIcon(number: number, selected: boolean) {
  const w = selected ? 40 : 30;
  const h = selected ? 50 : 38;
  // doar cifre și culori fixe: nimic scris de utilizator nu ajunge în HTML
  return L.divIcon({
    className: "",
    iconSize: [w, h],
    iconAnchor: [w / 2, h],
    tooltipAnchor: [0, -h],
    html: `<svg width="${w}" height="${h}" viewBox="0 0 30 38" aria-hidden="true">
      <path d="M15 37C15 37 2 24 2 14a13 13 0 0 1 26 0c0 10-13 23-13 23Z" fill="${selected ? "#E8C547" : "#1F4FB5"}" stroke="#fff" stroke-width="2"/>
      <text x="15" y="19" text-anchor="middle" font-family="var(--font-plex-mono), monospace" font-size="12" font-weight="700" fill="${selected ? "#111" : "#fff"}">${number}</text>
    </svg>`,
  });
}

function tooltipFor(stop: MapStop) {
  const el = document.createElement("span");
  el.textContent = `${timeOf(stop.waypoint.startTime)} ${stop.waypoint.title}`;
  el.style.fontWeight = "700";
  return el;
}

export default function TripMap({
  stops,
  segments,
  selectedId,
  placing,
  fallback,
  onSelect,
  onMove,
  onPlace,
  onReady,
}: {
  stops: MapStop[];
  /** segmentul principal dintre fiecare două opriri consecutive */
  segments: (RouteSegment | undefined)[];
  selectedId: number | null;
  placing: boolean;
  /** unde deschidem harta dacă ziua nu are nicio oprire cu loc */
  fallback?: [number, number];
  onSelect: (id: number) => void;
  /** lipsește = pinii nu se pot muta */
  onMove?: (id: number, lat: number, lng: number) => void;
  onPlace: (lat: number, lng: number) => void;
  onReady: (controls: MapControls | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  const handleClick = useEffectEvent((e: L.LeafletMouseEvent) => {
    if (placing) onPlace(e.latlng.lat, e.latlng.lng);
  });
  const handleSelect = useEffectEvent((id: number) => onSelect(id));
  const handleMove = useEffectEvent((id: number, at: L.LatLng) => onMove?.(id, at.lat, at.lng));
  const ready = useEffectEvent((controls: MapControls | null) => onReady(controls));

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const m = L.map(el, { zoomControl: false, center: EUROPE, zoom: 4 });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    m.on("click", (e) => handleClick(e));
    map.current = m;
    ready({ zoomIn: () => m.zoomIn(), zoomOut: () => m.zoomOut() });
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(el);
    return () => {
      observer.disconnect();
      ready(null);
      m.remove();
      map.current = null;
      layer.current = null;
    };
  }, []);

  // Pinii, linia punctată și duratele.
  const editable = !!onMove;
  useEffect(() => {
    const group = layer.current;
    if (!group) return;
    group.clearLayers();

    const points = stops.map((s) => L.latLng(s.waypoint.latitude, s.waypoint.longitude));
    if (points.length > 1) {
      L.polyline(points, { color: "#1F4FB5", weight: 4, dashArray: "1 9", lineCap: "round" }).addTo(group);
    }
    segments.forEach((segment, i) => {
      const a = points[i];
      const b = points[i + 1];
      if (!segment || !a || !b) return;
      L.marker([(a.lat + b.lat) / 2, (a.lng + b.lng) / 2], {
        interactive: false,
        keyboard: false,
        icon: L.divIcon({
          className: "",
          iconSize: [90, 20],
          iconAnchor: [45, 10],
          html: `<span class="map-duration">${formatMinutes(segment.durationMin)}</span>`,
        }),
      }).addTo(group);
    });
    stops.forEach((stop, i) => {
      const on = stop.waypoint.id === selectedId;
      const marker = L.marker(points[i], {
        icon: pinIcon(stop.number, on),
        draggable: editable,
        zIndexOffset: on ? 1000 : 0,
        alt: `Oprirea ${stop.number}`,
      });
      marker.bindTooltip(tooltipFor(stop), { direction: "top", permanent: on });
      marker.on("click", () => handleSelect(stop.waypoint.id));
      marker.on("dragend", () => handleMove(stop.waypoint.id, marker.getLatLng()));
      marker.addTo(group);
    });
  }, [stops, segments, selectedId, editable]);

  // Încadrăm ziua când se schimbă opririle ei.
  const dayKey = stops.map((s) => s.waypoint.id).join(",");
  const frame = useEffectEvent(() => {
    const m = map.current;
    if (!m) return;
    if (stops.length === 0) m.setView(fallback ?? EUROPE, fallback ? 12 : 4);
    else if (stops.length === 1) m.setView([stops[0].waypoint.latitude, stops[0].waypoint.longitude], 14);
    else {
      const bounds = L.latLngBounds(stops.map((s) => [s.waypoint.latitude, s.waypoint.longitude] as L.LatLngTuple));
      m.fitBounds(bounds, { paddingTopLeft: [50, 110], paddingBottomRight: [50, 150], maxZoom: 15 });
    }
  });
  useEffect(() => {
    frame();
  }, [dayKey]);

  const focus = useEffectEvent((id: number | null) => {
    const stop = stops.find((s) => s.waypoint.id === id);
    if (stop) map.current?.panTo([stop.waypoint.latitude, stop.waypoint.longitude]);
  });
  useEffect(() => {
    focus(selectedId);
  }, [selectedId]);

  return <div ref={box} className={placing ? "size-full [&.leaflet-container]:cursor-crosshair" : "size-full"} />;
}
