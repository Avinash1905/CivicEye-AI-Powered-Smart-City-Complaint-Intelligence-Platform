import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { Navbar } from "./components/Navbar";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { CitizenDashboard } from "./pages/CitizenDashboard";
import { ReportIssuePage } from "./pages/ReportIssuePage";
import { ComplaintDetailPage } from "./pages/ComplaintDetailPage";
import { CityMapPage } from "./pages/CityMapPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { FieldWorkerDashboard } from "./pages/FieldWorkerDashboard";
import { TrackComplaintPage } from "./pages/TrackComplaintPage";

const queryClient = new QueryClient();

export const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/map" element={<CityMapPage />} />
                <Route path="/track" element={<TrackComplaintPage />} />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute roles={["citizen", "admin", "worker"]}>
                      <CitizenDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/report"
                  element={
                    <ProtectedRoute roles={["citizen", "admin", "worker"]}>
                      <ReportIssuePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/complaints/:id"
                  element={
                    <ProtectedRoute roles={["citizen", "admin", "worker"]}>
                      <ComplaintDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute roles={["admin"]}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/worker"
                  element={
                    <ProtectedRoute roles={["worker"]}>
                      <FieldWorkerDashboard />
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
