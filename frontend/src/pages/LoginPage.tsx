import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const DEMO_ACCOUNTS = [
  { label: "Citizen", email: "citizen@civiceye.demo", role: "Report & Track" },
  { label: "Admin", email: "admin@civiceye.demo", role: "Triage & Dispatch" },
  { label: "Field Tech", email: "worker1@civiceye.demo", role: "Field Operations" },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefilledEmail = (location.state as { email?: string } | null)?.email || "";

  const [email, setEmail] = useState(prefilledEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      if (user.role_name === "admin") navigate("/admin");
      else if (user.role_name === "worker") navigate("/worker");
      else navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("DemoPass123!");
    setError(null);
  };

  const isMissingAccount = error?.toLowerCase().includes("no account found");

  return (
    <div className="min-h-[calc(100vh-4rem)] grid lg:grid-cols-2">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(37,99,235,0.32),transparent_50%),radial-gradient(circle_at_bottom_left,_rgba(20,184,166,0.22),transparent_45%)]" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-teal-300 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" /> CivicEye Smart City Command
          </span>
          <h2 className="mt-6 text-4xl font-extrabold tracking-tight leading-tight">
            Every Civic Issue Visible. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-300">
              Every Resolution Accountable.
            </span>
          </h2>
          <p className="mt-4 text-slate-300 text-sm max-w-md leading-relaxed">
            Sign in to submit geotagged infrastructure reports, preview AI severity triage, or manage municipal
            dispatch and field operations in real time.
          </p>
        </div>

        <div className="relative z-10 space-y-4">
          {[
            "Role-based access for Citizens, Municipal Admins & Field Workers",
            "Automatic NLP triage, explainable severity & duplicate detection",
            "Live WebSocket status notifications & PostGIS hotspot analytics",
          ].map((item) => (
            <div key={item} className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
              <span>{item}</span>
            </div>
          ))}
          <div className="pt-4 border-t border-white/10 flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Protected by bcrypt hashing, JWT tokens, and immutable audit logging.
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex items-center justify-center px-4 py-12 bg-slate-50 dark:bg-navy-950">
        <div className="w-full max-w-md glass-card p-8 shadow-lg">
          {/* Tab Switcher */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 mb-6">
            <div className="text-center py-2 rounded-lg bg-white dark:bg-navy-800 shadow-sm text-xs font-semibold text-navy-900 dark:text-white">
              Sign In
            </div>
            <Link
              to="/register"
              state={{ email }}
              className="text-center py-2 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Create Account
            </Link>
          </div>

          <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
          <p className="text-sm text-slate-500 mt-1">Sign in to your CivicEye account or try a demo role below.</p>

          {error && (
            <div className="mt-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 space-y-2">
              <div>{error}</div>
              {isMissingAccount && (
                <Link
                  to="/register"
                  state={{ email }}
                  className="inline-flex items-center gap-1 font-semibold text-electric-600 dark:text-teal-400 hover:underline"
                >
                  Create a new account with {email} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium">Password</label>
                <Link to="/forgot-password" className="text-xs text-electric-500 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 disabled:opacity-60 text-white font-semibold text-sm transition-colors shadow-sm"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-3">
              <UserCheck className="w-3.5 h-3.5 text-teal-500" /> Instant Demo Portals (Password: DemoPass123!)
            </div>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-electric-500 hover:bg-electric-500/5 transition-colors"
                >
                  <div className="text-xs font-semibold">{acc.label}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{acc.role}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
