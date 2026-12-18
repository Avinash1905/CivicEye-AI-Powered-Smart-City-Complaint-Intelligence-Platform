import React, { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import mapboxgl from "mapbox-gl";
import { Filter, Layers, MapPin, Search } from "lucide-react";
import { apiFetch } from "../services/api";
import { PriorityBadge, StatusBadge } from "../components/StatusBadge";
import type { ComplaintStatus, PriorityLevel } from "../types";

interface GeoFeature {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: {
    id: string;
    tracking_code: string;
    title: string;
    status: ComplaintStatus;
    priority: PriorityLevel;
    severity_score: number;
    category_slug: string;
    category_name: string;
    address?: string;
    landmark?: string;
    ward_or_zone?: string;
    is_demo_data: boolean;
  };
}

const PRIORITY_COLORS: Record<PriorityLevel, string> = {
  low: "#64748B",
  medium: "#0EA5E9",
  high: "#F59E0B",
  critical: "#E11D48",
};

export const CityMapPage: React.FC = () => {
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [locality, setLocality] = useState("");
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [selected, setSelected] = useState<GeoFeature | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);

  const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || "";

  const queryParams = new URLSearchParams();
  if (category) queryParams.set("category_slug", category);
  if (priority) queryParams.set("priority", priority);
  if (locality) queryParams.set("locality", locality);

  const { data } = useQuery({
    queryKey: ["map-complaints", category, priority, locality],
    queryFn: () =>
      apiFetch<{ features: GeoFeature[]; metadata: { total: number; contains_demo_data: boolean } }>(
        `/map/complaints?${queryParams.toString()}`
      ),
  });

  const features = data?.features || [];

  useEffect(() => {
    if (!mapboxToken || !mapContainerRef.current) return;
    mapboxgl.accessToken = mapboxToken;
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [77.212, 28.618],
      zoom: 12,
    });
    mapRef.current = map;
    return () => map.remove();
  }, [mapboxToken]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapboxToken) return;
    features.forEach((f) => {
      const el = document.createElement("div");
      el.className = "w-4 h-4 rounded-full border-2 border-white cursor-pointer shadow";
      el.style.backgroundColor = PRIORITY_COLORS[f.properties.priority] || "#2563EB";
      el.onclick = () => setSelected(f);
      new mapboxgl.Marker(el).setLngLat(f.geometry.coordinates).addTo(map);
    });
  }, [features, mapboxToken]);

  // Compute normalized 2D projection for interactive SVG fallback when Mapbox token is omitted
  const lats = features.map((f) => f.geometry.coordinates[1]);
  const lons = features.map((f) => f.geometry.coordinates[0]);
  const minLat = lats.length ? Math.min(...lats) - 0.005 : 28.59;
  const maxLat = lats.length ? Math.max(...lats) + 0.005 : 28.65;
  const minLon = lons.length ? Math.min(...lons) - 0.005 : 77.18;
  const maxLon = lons.length ? Math.max(...lons) + 0.005 : 77.25;

  const project = (lon: number, lat: number) => {
    const x = ((lon - minLon) / Math.max(0.0001, maxLon - minLon)) * 88 + 6;
    const y = (1 - (lat - minLat) / Math.max(0.0001, maxLat - minLat)) * 84 + 8;
    return { x, y };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Smart City Intelligence Map</h1>
          <p className="text-sm text-slate-500">
            Interactive geospatial view of civic reports, severity clusters, and hotspots.
          </p>
        </div>
        {data?.metadata.contains_demo_data && (
          <span className="text-xs px-3 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-medium">
            Includes Seeded Demonstration Coordinates
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap items-center gap-3">
        <Filter className="w-4 h-4 text-slate-400" />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
        >
          <option value="">All Categories</option>
          <option value="potholes">Potholes & Roads</option>
          <option value="waterlogging">Waterlogging</option>
          <option value="garbage_accumulation">Garbage Accumulation</option>
          <option value="water_leakage">Water Leakage</option>
          <option value="drainage_sewage">Drainage & Sewage</option>
          <option value="broken_streetlights">Broken Streetlights</option>
        </select>

        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
        >
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            placeholder="Filter by locality, landmark, or zone..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowHeatmap((h) => !h)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border ${
            showHeatmap ? "bg-electric-500 text-white border-electric-500" : "border-slate-200 dark:border-slate-700"
          }`}
        >
          <Layers className="w-3.5 h-3.5" /> {showHeatmap ? "Heatmap On" : "Heatmap Off"}
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="glass-card overflow-hidden lg:col-span-2 relative min-h-[460px]">
          {mapboxToken ? (
            <div ref={mapContainerRef} className="w-full h-[460px]" />
          ) : (
            <div className="w-full h-[460px] bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 relative p-4">
              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>Interactive GeoJSON Vector Plot (Set VITE_MAPBOX_ACCESS_TOKEN for Mapbox tiles)</span>
                <span>{features.length} markers</span>
              </div>
              <svg viewBox="0 0 100 100" className="w-full h-[400px]">
                {/* Grid lines */}
                {[20, 40, 60, 80].map((pos) => (
                  <g key={pos} stroke="rgba(148,163,184,0.12)" strokeWidth="0.3">
                    <line x1={pos} y1="0" x2={pos} y2="100" />
                    <line x1="0" y1={pos} x2="100" y2={pos} />
                  </g>
                ))}
                {features.map((f) => {
                  const { x, y } = project(f.geometry.coordinates[0], f.geometry.coordinates[1]);
                  const color = PRIORITY_COLORS[f.properties.priority] || "#2563EB";
                  return (
                    <g key={f.properties.id} onClick={() => setSelected(f)} className="cursor-pointer">
                      {showHeatmap && <circle cx={x} cy={y} r="9" fill={color} opacity="0.22" />}
                      <circle cx={x} cy={y} r="2.3" fill={color} stroke="#FFFFFF" strokeWidth="0.6" />
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        {/* Popup / Detail Sidebar */}
        <div className="glass-card p-5 space-y-4">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <MapPin className="w-4 h-4 text-electric-500" />
            {selected ? selected.properties.tracking_code : "Select a Marker"}
          </h2>

          {selected ? (
            <div className="space-y-3 text-xs">
              <div className="text-base font-bold">{selected.properties.title}</div>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={selected.properties.priority} />
                <StatusBadge status={selected.properties.status} />
              </div>
              <div className="text-slate-500 space-y-1 pt-2">
                <div>Category: {selected.properties.category_name}</div>
                <div>Severity: {selected.properties.severity_score}/100</div>
                {selected.properties.landmark && <div>Landmark: {selected.properties.landmark}</div>}
                {selected.properties.ward_or_zone && <div>Zone: {selected.properties.ward_or_zone}</div>}
              </div>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              <p className="text-xs text-slate-500 mb-3">Click any marker on the map or pick a report below:</p>
              {features.map((f) => (
                <button
                  key={f.properties.id}
                  type="button"
                  onClick={() => setSelected(f)}
                  className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-electric-500/50 text-xs"
                >
                  <div className="font-semibold">{f.properties.title}</div>
                  <div className="text-slate-500 mt-0.5">{f.properties.tracking_code} • {f.properties.ward_or_zone}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
