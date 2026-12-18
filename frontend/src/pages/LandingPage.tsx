import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Brain,
  CheckCircle2,
  ChevronDown,
  Construction,
  Droplets,
  Layers,
  LightbulbOff,
  MapPin,
  ShieldCheck,
  Sparkles,
  Trash2,
  Waves,
} from "lucide-react";
import { apiFetch } from "../services/api";

interface PublicStats {
  total_complaints: number;
  resolved_complaints: number;
  active_complaints: number;
  resolution_rate_percent: number;
  avg_resolution_hours: number;
  active_field_workers: number;
  includes_demo_data: boolean;
}

const CATEGORIES = [
  { name: "Potholes & Roads", icon: Construction, desc: "Asphalt craters, road cracks, and surface hazards" },
  { name: "Garbage Accumulation", icon: Trash2, desc: "Overflowing bins and uncollected commercial waste" },
  { name: "Water Leakage", icon: Droplets, desc: "Burst supply mains and continuous pipe leaks" },
  { name: "Drainage & Sewage", icon: Waves, desc: "Blocked storm drains and manhole overflows" },
  { name: "Broken Streetlights", icon: LightbulbOff, desc: "Dark corridors and flickering public lighting" },
  { name: "Waterlogging & Floods", icon: Activity, desc: "Standing water and submerged intersections" },
];

const FAQS = [
  {
    q: "How does CivicEye classify and prioritize complaints?",
    a: "CivicEye analyzes your description, location context, and uploaded media using NLP and computer vision pipelines to suggest a category, estimate severity, and surface potential nearby duplicates for administrator review.",
  },
  {
    q: "Is my personal identity published on the public city map?",
    a: "No. Public map markers and feeds never expose your email, phone number, or personal details. Sensitive metadata is restricted to authorized municipal personnel.",
  },
  {
    q: "What happens if an AI classification is approximate?",
    a: "Citizens can review the AI preview before submitting and select any category manually. Municipal administrators can also override severity scores and categories with full audit logging.",
  },
  {
    q: "How do field workers update progress?",
    a: "Assigned technicians receive real-time notifications on their Field Worker Dashboard, navigate to the GPS pin, upload before-and-after photos, and record completion notes.",
  },
];

export const LandingPage: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const { data: stats } = useQuery({
    queryKey: ["public-stats"],
    queryFn: () => apiFetch<PublicStats>("/analytics/public-stats"),
  });

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-navy-950 via-navy-900 to-navy-800 text-white py-20 sm:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(37,99,235,0.28),transparent_45%),radial-gradient(circle_at_bottom_left,_rgba(20,184,166,0.20),transparent_40%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-teal-300 text-xs font-medium mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Making Every Civic Issue Visible. Making Every City Better.
            </div>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08]">
              AI-Powered Urban Intelligence for{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-300">
                Faster Civic Resolution
              </span>
            </h1>
            <p className="mt-6 text-lg text-slate-300 leading-relaxed max-w-2xl">
              CivicEye connects citizens, municipal administrators, and field crews in one real-time platform—combining
              geospatial mapping, computer vision, NLP triage, and predictive hotspot analytics.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/report"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white font-semibold shadow-lg shadow-blue-900/40 transition-all"
              >
                Report an Issue <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold transition-all"
              >
                <MapPin className="w-4 h-4 text-teal-300" /> Explore City Map
              </Link>
            </div>
          </motion.div>

          {/* Live Statistics */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Reports Logged", value: stats ? stats.total_complaints : "—" },
              { label: "Issues Resolved", value: stats ? stats.resolved_complaints : "—" },
              { label: "Resolution Rate", value: stats ? `${stats.resolution_rate_percent}%` : "—" },
              { label: "Avg. Resolution Time", value: stats ? `${stats.avg_resolution_hours} hrs` : "—" },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-sm">
                <div className="text-2xl sm:text-3xl font-bold text-white">{item.value}</div>
                <div className="text-xs sm:text-sm text-slate-300 mt-1">{item.label}</div>
              </div>
            ))}
          </div>
          {stats?.includes_demo_data && (
            <p className="mt-3 text-xs text-slate-400">
              * Includes clearly labeled demonstration records seeded in the database for platform preview.
            </p>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight">How CivicEye Works</h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            From citizen report to verified field resolution in four transparent stages.
          </p>
        </div>
        <div className="mt-12 grid md:grid-cols-4 gap-6">
          {[
            { step: "01", title: "Capture & Locate", desc: "Upload photos, video, or voice notes with automatic GPS & EXIF extraction." },
            { step: "02", title: "AI Triage Preview", desc: "NLP & vision services classify the issue, score severity, and check nearby duplicates." },
            { step: "03", title: "Dispatch & Track", desc: "Admins assign field technicians while citizens track every status transition live." },
            { step: "04", title: "Verify & Learn", desc: "Workers upload after-photos; predictive analytics flag recurring infrastructure hotspots." },
          ].map((s) => (
            <div key={s.step} className="glass-card p-6">
              <div className="text-xs font-bold text-electric-500 tracking-widest">STEP {s.step}</div>
              <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Issue Categories */}
      <section className="py-16 bg-slate-100/70 dark:bg-navy-900/40 border-y border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight">Supported Civic Categories</h2>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <div key={cat.name} className="glass-card p-6 flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-electric-500/10 text-electric-600 dark:text-teal-400">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{cat.name}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{cat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI Intelligence & Impact */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10 items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
            Modular AI Engine
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">
            Explainable Intelligence, Never a Black Box
          </h2>
          <p className="mt-4 text-slate-600 dark:text-slate-400 leading-relaxed">
            Every severity score, duplicate candidate, and hotspot forecast includes transparent factor breakdowns.
            Administrators retain full override control with immutable audit logs.
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            {[
              "Semantic + geospatial duplicate detection without silent auto-merging",
              "Configurable severity scoring across safety impact & cluster density",
              "Distinguished historical metrics vs. predictive maintenance forecasts",
            ].map((point) => (
              <li key={point} className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="glass-card p-5">
            <Brain className="w-7 h-7 text-electric-500" />
            <div className="mt-3 font-semibold">NLP & Vision Triage</div>
            <p className="mt-1 text-xs text-slate-500">Structured extraction with documented fallback mode</p>
          </div>
          <div className="glass-card p-5">
            <Layers className="w-7 h-7 text-teal-500" />
            <div className="mt-3 font-semibold">Spatial Clustering</div>
            <p className="mt-1 text-xs text-slate-500">GeoJSON layers, heatmaps, and nearby discovery</p>
          </div>
          <div className="glass-card p-5 col-span-2">
            <ShieldCheck className="w-7 h-7 text-emerald-500" />
            <div className="mt-3 font-semibold">Role-Based Governance & Audit Trail</div>
            <p className="mt-1 text-xs text-slate-500">
              Strict separation across Citizen, Municipal Admin, and Field Worker portals.
            </p>
          </div>
        </div>
      </section>

      {/* Demo Testimonials */}
      <section className="py-16 bg-slate-100/70 dark:bg-navy-900/40 border-y border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-bold">Platform Voices</h2>
            <span className="text-xs px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-medium">
              Illustrative Demo Testimonials
            </span>
          </div>
          <div className="mt-8 grid md:grid-cols-3 gap-6">
            {[
              {
                quote: "Reporting a flooded underpass took under 45 seconds, and I tracked the crew dispatch in real time.",
                author: "Aarav M. (Demo Citizen Persona)",
              },
              {
                quote: "Duplicate clustering lets our dispatchers merge redundant reports while keeping every citizen notified.",
                author: "Priya N. (Demo Municipal Admin)",
              },
              {
                quote: "Having exact GPS pins and before/after photo uploads on mobile cut our field turnaround time.",
                author: "Rohan K. (Demo Field Technician)",
              },
            ].map((t) => (
              <div key={t.author} className="glass-card p-6">
                <p className="text-sm text-slate-700 dark:text-slate-300 italic">"{t.quote}"</p>
                <div className="mt-4 text-xs font-semibold text-slate-500">{t.author}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 max-w-4xl mx-auto px-4 sm:px-6">
        <h2 className="text-3xl font-bold text-center">Frequently Asked Questions</h2>
        <div className="mt-10 space-y-3">
          {FAQS.map((item, idx) => (
            <div key={item.q} className="glass-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full px-6 py-4 text-left flex items-center justify-between font-medium"
              >
                <span>{item.q}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${openFaq === idx ? "rotate-180" : ""}`} />
              </button>
              {openFaq === idx && (
                <div className="px-6 pb-4 text-sm text-slate-600 dark:text-slate-400">{item.a}</div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div>
            <span className="font-semibold text-slate-900 dark:text-white">CivicEye</span> — Making Every Civic Issue Visible.
          </div>
          <div className="flex gap-6">
            <Link to="/map" className="hover:text-electric-500">City Map</Link>
            <Link to="/login" className="hover:text-electric-500">Sign In</Link>
            <Link to="/register" className="hover:text-electric-500">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
