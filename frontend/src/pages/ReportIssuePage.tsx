import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Brain, Crosshair, Mic, Upload, Video, AlertTriangle } from "lucide-react";
import { apiFetch } from "../services/api";
import type { Category, Complaint } from "../types";

interface AIPreview {
  nlp: {
    predicted_category: string;
    confidence: number;
    urgency: string;
    keywords: string[];
  };
  severity: {
    severity_score: number;
    priority: string;
    explanation: Record<string, number>;
  };
  potential_duplicates: Array<{
    tracking_code: string;
    title: string;
    distance_meters: number;
    similarity_score: number;
  }>;
}

export const ReportIssuePage: React.FC = () => {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [latitude, setLatitude] = useState<number>(28.6139);
  const [longitude, setLongitude] = useState<number>(77.209);
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [zone, setZone] = useState("Downtown District");
  const [isAnonymousPublic, setIsAnonymousPublic] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [aiPreview, setAiPreview] = useState<AIPreview | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => apiFetch<Category[]>("/complaints/categories"),
  });

  const detectGps = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
      },
      () => setError("Unable to retrieve GPS coordinates. You may enter them manually.")
    );
  };

  const runAiPreview = async () => {
    if (title.length < 3 || description.length < 5) {
      setError("Enter a brief title and description first to preview AI triage.");
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      const res = await apiFetch<AIPreview>("/ai/classify", {
        method: "POST",
        body: JSON.stringify({
          title,
          description,
          latitude,
          longitude,
          filename_hint: imageFile?.name,
        }),
      });
      setAiPreview(res);
      if (!categorySlug) setCategorySlug(res.nlp.predicted_category);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI preview failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await apiFetch<Complaint>("/complaints", {
        method: "POST",
        body: JSON.stringify({
          title,
          description,
          category_slug: categorySlug || undefined,
          latitude,
          longitude,
          address: address || undefined,
          landmark: landmark || undefined,
          ward_or_zone: zone || undefined,
          is_anonymous_public: isAnonymousPublic,
        }),
      });

      const uploads: Array<{ file: File; type: string }> = [];
      if (imageFile) uploads.push({ file: imageFile, type: "image" });
      if (videoFile) uploads.push({ file: videoFile, type: "video" });
      if (audioFile) uploads.push({ file: audioFile, type: "audio" });

      for (const item of uploads) {
        const fd = new FormData();
        fd.append("media_type", item.type);
        fd.append("file", item.file);
        await apiFetch(`/complaints/${created.id}/media`, { method: "POST", body: fd });
      }

      navigate(`/complaints/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold tracking-tight">Report a Civic Issue</h1>
      <p className="text-sm text-slate-500 mt-1">
        Provide issue details, location, and optional media. Preview AI triage before submitting.
      </p>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="mt-6 grid lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="glass-card p-6 lg:col-span-2 space-y-5">
          <div>
            <label className="block text-xs font-medium mb-1">Issue Title</label>
            <input
              type="text"
              required
              minLength={5}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Deep pothole near Central Metro Exit 2"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the hazard, traffic/safety impact, and how long it has been present..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Issue Category</label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-sm"
              >
                <option value="">Auto-detect via AI</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Ward / Zone</label>
              <input
                type="text"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-sm"
              />
            </div>
          </div>

          {/* Location */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Location & Coordinates</span>
              <button
                type="button"
                onClick={detectGps}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-electric-500 hover:underline"
              >
                <Crosshair className="w-3.5 h-3.5" /> Use My GPS
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="number"
                step="0.000001"
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value))}
                placeholder="Latitude"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 text-xs"
              />
              <input
                type="number"
                step="0.000001"
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value))}
                placeholder="Longitude"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 text-xs"
              />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street / Address"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 text-xs"
              />
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Nearby Landmark"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 text-xs"
              />
            </div>
          </div>

          {/* Media Uploads */}
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center cursor-pointer hover:border-electric-500">
              <Upload className="w-4 h-4 mx-auto text-slate-400" />
              <span className="block text-xs font-medium mt-1">Photo</span>
              <span className="block text-[11px] text-slate-400 truncate">{imageFile ? imageFile.name : "JPG, PNG, WebP"}</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
            </label>
            <label className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center cursor-pointer hover:border-electric-500">
              <Video className="w-4 h-4 mx-auto text-slate-400" />
              <span className="block text-xs font-medium mt-1">Video</span>
              <span className="block text-[11px] text-slate-400 truncate">{videoFile ? videoFile.name : "MP4, WebM"}</span>
              <input type="file" accept="video/*" className="hidden" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} />
            </label>
            <label className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center cursor-pointer hover:border-electric-500">
              <Mic className="w-4 h-4 mx-auto text-slate-400" />
              <span className="block text-xs font-medium mt-1">Voice Note</span>
              <span className="block text-[11px] text-slate-400 truncate">{audioFile ? audioFile.name : "MP3, WAV, M4A"}</span>
              <input type="file" accept="audio/*" className="hidden" onChange={(e) => setAudioFile(e.target.files?.[0] || null)} />
            </label>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={isAnonymousPublic}
              onChange={(e) => setIsAnonymousPublic(e.target.checked)}
            />
            Hide my personal identity on public city maps (recommended)
          </label>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={runAiPreview}
              disabled={analyzing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-electric-500 text-electric-600 dark:text-teal-400 text-sm font-semibold hover:bg-electric-500/10"
            >
              <Brain className="w-4 h-4" /> {analyzing ? "Analyzing..." : "Preview AI Analysis"}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 px-6 rounded-xl bg-electric-500 hover:bg-electric-600 text-white font-semibold text-sm"
            >
              {submitting ? "Submitting Complaint..." : "Submit Complaint"}
            </button>
          </div>
        </form>

        {/* AI Analysis Preview Panel */}
        <div className="glass-card p-6 space-y-4 h-fit">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Brain className="w-4 h-4 text-teal-500" /> AI Triage Preview
          </div>
          {!aiPreview ? (
            <p className="text-xs text-slate-500 leading-relaxed">
              Click <strong>Preview AI Analysis</strong> to inspect predicted category, explainable severity score,
              and nearby duplicate candidates before submitting.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">Predicted Category</div>
                <div className="font-semibold text-sm mt-0.5 capitalize">
                  {aiPreview.nlp.predicted_category.replace("_", " ")} ({Math.round(aiPreview.nlp.confidence * 100)}%)
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">Estimated Severity</div>
                <div className="font-semibold text-sm mt-0.5 capitalize">
                  {aiPreview.severity.priority} — {aiPreview.severity.severity_score}/100
                </div>
              </div>
              {aiPreview.potential_duplicates.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-3.5 h-3.5" /> Potential Nearby Duplicates
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {aiPreview.potential_duplicates.map((d) => (
                      <li key={d.tracking_code}>
                        <span className="font-mono font-semibold">{d.tracking_code}</span>: {d.title} ({d.distance_meters}m away)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
