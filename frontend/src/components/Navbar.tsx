import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, LogOut, MapPin, Menu, Moon, PlusCircle, Shield, Sun, Wrench, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { NotificationBell } from "./NotificationBell";

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const navLinkClass = (path: string) =>
    `text-sm font-medium px-3 py-1.5 rounded-lg transition-colors ${location.pathname === path
      ? "bg-electric-500/10 text-electric-600 dark:text-teal-400"
      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-navy-950/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-navy-900 via-electric-500 to-teal-500 flex items-center justify-center text-white shadow-sm">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight text-navy-900 dark:text-white">CivicEye</span>
            <span className="hidden sm:inline-block ml-2 text-[11px] font-medium px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-400">
              Smart City AI
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <Link to="/map" className={navLinkClass("/map")}>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4" /> City Map
            </span>
          </Link>
          <Link to="/track" className={navLinkClass("/track")}>
            Track ID
          </Link>
          {user?.role_name === "citizen" && (
            <>
              <Link to="/dashboard" className={navLinkClass("/dashboard")}>
                Dashboard
              </Link>
              <Link to="/report" className={navLinkClass("/report")}>
                <span className="inline-flex items-center gap-1.5">
                  <PlusCircle className="w-4 h-4" /> Report Issue
                </span>
              </Link>
            </>
          )}
          {user?.role_name === "admin" && (
            <Link to="/admin" className={navLinkClass("/admin")}>
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-4 h-4" /> Admin Center
              </span>
            </Link>
          )}
          {user?.role_name === "worker" && (
            <Link to="/worker" className={navLinkClass("/worker")}>
              <span className="inline-flex items-center gap-1.5">
                <Wrench className="w-4 h-4" /> Field Tasks
              </span>
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>

          {user ? (
            <>
              <NotificationBell />
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
                <div className="text-right">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
                    {user.full_name}
                  </div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">{user.role_name}</div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Logout"
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-slate-600 dark:text-slate-300 hover:text-rose-600"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="text-sm font-medium px-3.5 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="text-sm font-semibold px-4 py-2 rounded-xl bg-electric-500 hover:bg-electric-600 text-white shadow-sm"
              >
                Report Issue
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 px-4 py-3 space-y-2 bg-white dark:bg-navy-950">
          <Link to="/map" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium">
            City Map
          </Link>
          {user ? (
            <>
              {user.role_name === "citizen" && (
                <>
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium">
                    Dashboard
                  </Link>
                  <Link to="/report" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium">
                    Report Issue
                  </Link>
                </>
              )}
              {user.role_name === "admin" && (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium">
                  Admin Center
                </Link>
              )}
              {user.role_name === "worker" && (
                <Link to="/worker" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium">
                  Field Tasks
                </Link>
              )}
              <button type="button" onClick={handleLogout} className="block py-2 text-sm font-medium text-rose-600">
                Sign Out
              </button>
            </>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm">
                Sign In
              </Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2 rounded-xl bg-electric-500 text-white text-sm font-semibold">
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
