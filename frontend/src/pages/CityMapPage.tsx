import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import mapboxgl from "mapbox-gl";
import { ArrowRight, Crosshair, Filter, Layers, MapPin, RotateCcw, Search } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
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
  const { theme } = useTheme();
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [locality, setLocality] = useState("");
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [selected, setSelected] = useState<GeoFeature | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapboxRef = useRef<mapboxgl.Map | null>(null);
  const leafletRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || "";

  const queryParams = new URLSearchParams();
  if (category) queryParams.set("category_slug", category);
  if (priority) queryParams.set("priority", priority);
  if (statusFilter) queryParams.set("status", statusFilter);
  if (locality) queryParams.set("locality", locality);

  const { data, isLoading } = useQuery({
    queryKey: ["map-complaints", category, priority, statusFilter, locality],
    queryFn: () =>
      apiFetch<{ features: GeoFeature[]; metadata: { total: number; contains_demo_data: boolean } }>(
        `/map/complaints?${queryParams.toString()}`
      ),
  });

  const features = data?.features || [];

  // Initialize Mapbox (if token provided) OR Leaflet OpenStreetMap/Carto street map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapboxToken) {
      mapboxgl.accessToken = mapboxToken;
      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: theme === "dark" ? "mapbox://styles/mapbox/dark-v11" : "mapbox://styles/mapbox/streets-v12",
        center: [77.212, 28.618],
        zoom: 12.5,
      });
      mapboxRef.current = map;
      return () => {
        map.remove();
        mapboxRef.current = null;
      };
    }

    const map = L.map(mapContainerRef.current, {
      center: [28.618, 77.212],
      zoom: 13,
      zoomControl: true,
    });

    const tileUrl =
      theme === "dark"
        ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

    const tiles = L.tileLayer(tileUrl, {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    leafletRef.current = map;
    tileLayerRef.current = tiles;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      leafletRef.current = null;
      tileLayerRef.current = null;
      layerGroupRef.current = null;
    };
  }, [mapboxToken]);

  // Update Leaflet basemap tiles when light/dark theme toggles
  useEffect(() => {
    const map = leafletRef.current;
    if (!map || mapboxToken) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const tileUrl =
      theme === "dark"
        ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
    tileLayerRef.current = L.tileLayer(tileUrl, {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);
  }, [theme, mapboxToken]);

  // Render markers & heatmap circles
  useEffect(() => {
    if (mapboxToken) {
      const map = mapboxRef.current;
      if (!map) return;
      features.forEach((f) => {
        const el = document.createElement("div");
        el.className = "w-4 h-4 rounded-full border-2 border-white cursor-pointer shadow";
        el.style.backgroundColor = PRIORITY_COLORS[f.properties.priority] || "#2563EB";
        el.onclick = () => setSelected(f);
        new mapboxgl.Marker(el).setLngLat(f.geometry.coordinates).addTo(map);
      });
      return;
    }

    const map = leafletRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds: L.LatLngTuple[] = [];

    features.forEach((f) => {
      const [lon, lat] = f.geometry.coordinates;
      const color = PRIORITY_COLORS[f.properties.priority] || "#2563EB";
      bounds.push([lat, lon]);

      if (showHeatmap) {
        L.circle([lat, lon], {
          radius: 450,
          color: color,
          weight: 0,
          fillColor: color,
          fillOpacity: 0.22,
        }).addTo(group);
      }

      const marker = L.circleMarker([lat, lon], {
        radius: f.properties.priority === "critical" ? 10 : 8,
        color: "#FFFFFF",
        weight: 2.5,
        fillColor: color,
        fillOpacity: 0.95,
      });

      marker.bindTooltip(
        `<div style="font-size:12px;"><strong>${f.properties.tracking_code}</strong><br/>${f.properties.title}</div>`,
        { direction: "top", offset: [0, -6] }
      );
      marker.on("click", () => {
        setSelected(f);
        map.flyTo([lat, lon], 15, { duration: 0.6 });
      });

      marker.addTo(group);
    });

    if (bounds.length > 0 && !selected) {
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
    }
  }, [features, showHeatmap, mapboxToken]);

  const focusFeature = (f: GeoFeature) => {
    setSelected(f);
    const [lon, lat] = f.geometry.coordinates;
    if (leafletRef.current) {
      leafletRef.current.flyTo([lat, lon], 15, { duration: 0.6 });
    } else if (mapboxRef.current) {
      mapboxRef.current.flyTo({ center: [lon, lat], zoom: 15 });
    }
  };

  const resetView = () => {
    setSelected(null);
    if (leafletRef.current && features.length > 0) {
      const bounds: L.LatLngTuple[] = features.map((f) => [f.geometry.coordinates[1], f.geometry.coordinates[0]]);
      leafletRef.current.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
    }
  };

  const centerOnMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude, longitude } = pos.coords;
      if (leafletRef.current) {
        leafletRef.current.flyTo([latitude, longitude], 14, { duration: 0.8 });
      } else if (mapboxRef.current) {
        mapboxRef.current.flyTo({ center: [longitude, latitude], zoom: 14 });
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Smart City Intelligence Map</h1>
          <p className="text-sm text-slate-500">
            Interactive street-level geospatial view of civic reports, severity clusters, and hotspots.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data?.metadata.contains_demo_data && (
            <span className="text-xs px-3 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-medium">
              Includes Seeded Demonstration Coordinates
            </span>
          )}
          <span className="text-xs px-3 py-1 rounded-full bg-electric-500/10 text-electric-600 dark:text-teal-400 font-semibold">
            {features.length} Active Pins
          </span>
        </div>
      </div>

      {/* Filters Bar */}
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

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
        >
          <option value="">All Statuses</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="assigned">Assigned</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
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
          onClick={centerOnMyLocation}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-navy-800"
        >
          <Crosshair className="w-3.5 h-3.5 text-teal-500" /> Near Me
        </button>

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
        {/* Interactive Street Map */}
        <div className="glass-card overflow-hidden lg:col-span-2 flex flex-col">
          <div ref={mapContainerRef} className="w-full h-[500px] z-10" />
          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs bg-white/70 dark:bg-navy-900/70">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-semibold text-slate-500">Severity Legend:</span>
              {(["critical", "high", "medium", "low"] as PriorityLevel[]).map((lvl) => (
                <span key={lvl} className="inline-flex items-center gap-1.5 capitalize">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PRIORITY_COLORS[lvl] }} />
                  {lvl}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={resetView}
              className="inline-flex items-center gap-1 text-electric-500 font-medium hover:underline"
            >
              <RotateCcw className="w-3 h-3" /> Fit All Pins
            </button>
          </div>
        </div>

        {/* Popup / Detail Sidebar */}
        <div className="glass-card p-5 space-y-4 h-[545px] flex flex-col">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <MapPin className="w-4 h-4 text-electric-500" />
              {selected ? selected.properties.tracking_code : "City Issue Explorer"}
            </h2>
            {selected && (
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-xs text-slate-500 hover:text-electric-500"
              >
                All Pins
              </button>
            )}
          </div>

          {selected ? (
            <div className="space-y-4 text-xs flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="text-base font-bold leading-snug">{selected.properties.title}</div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={selected.properties.priority} />
                  <StatusBadge status={selected.properties.status} />
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Severity Score</span>
                    <span className="font-bold">{selected.properties.severity_score}/100</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-teal-500 via-amber-500 to-rose-600"
                      style={{ width: `${selected.properties.severity_score}%` }}
                    />
                  </div>
                </div>

                <div className="text-slate-600 dark:text-slate-300 space-y-1.5 pt-1">
                  <div>
                    <span className="text-slate-500">Category:</span> {selected.properties.category_name}
                  </div>
                  {selected.properties.address && (
                    <div>
                      <span className="text-slate-500">Address:</span> {selected.properties.address}
                    </div>
                  )}
                  {selected.properties.landmark && (
                    <div>
                      <span className="text-slate-500">Landmark:</span> {selected.properties.landmark}
                    </div>
                  )}
                  {selected.properties.ward_or_zone && (
                    <div>
                      <span className="text-slate-500">Zone:</span> {selected.properties.ward_or_zone}
                    </div>
                  )}
                  <div>
                    <span className="text-slate-500">Coordinates:</span>{" "}
                    <span className="font-mono">
                      {selected.geometry.coordinates[1].toFixed(4)}, {selected.geometry.coordinates[0].toFixed(4)}
                    </span>
                  </div>
                </div>
              </div>

              <Link
                to={`/complaints/${selected.properties.id}`}
                className="w-full py-2.5 px-4 rounded-xl bg-electric-500 hover:bg-electric-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5"
              >
                View Full Timeline & Details <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
              <p className="text-xs text-slate-500">
                {isLoading
                  ? "Loading geospatial markers..."
                  : "Click any pin on the street map or select an issue below to fly to its location:"}
              </p>
              {features.map((f) => (
                <button
                  key={f.properties.id}
                  type="button"
                  onClick={() => focusFeature(f)}
                  className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-electric-500/60 hover:bg-slate-50/70 dark:hover:bg-navy-950/60 text-xs transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-electric-500">{f.properties.tracking_code}</span>
                    <PriorityBadge priority={f.properties.priority} />
                  </div>
                  <div className="font-semibold mt-1 line-clamp-1">{f.properties.title}</div>
                  <div className="text-slate-500 mt-0.5">
                    {f.properties.category_name} • {f.properties.ward_or_zone}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
