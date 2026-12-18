import React from "react";
import { Link } from "react-router-dom";

export const Footer: React.FC = () => (
  <footer className="border-t border-slate-200 dark:border-slate-800 py-10 mt-auto">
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
);
