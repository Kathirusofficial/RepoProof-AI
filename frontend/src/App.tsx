import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RepoProvider } from './context/RepoContext';
import { AppLayout } from './layouts/AppLayout';

import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { RepoExplorerPage } from './pages/RepoExplorerPage';
import { RepoAnalysisDetailsPage } from './pages/RepoAnalysisDetailsPage';
import { SkillVerificationPage } from './pages/SkillVerificationPage';
import { TechnicalInterviewPage } from './pages/TechnicalInterviewPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { DeveloperReportPage } from './pages/DeveloperReportPage';
import { PublicReportPage } from './pages/PublicReportPage';

const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-obsidian-950 text-slate-100 flex items-center justify-center">
        <div className="text-center space-y-3">
          <RefreshCw className="w-7 h-7 text-proof-emerald animate-spin mx-auto" />
          <p className="text-xs font-mono text-slate-400">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <RepoProvider>
          <Routes>
            {/* Public Marketing, Auth & Public Verification Pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/verify/:token" element={<PublicReportPage />} />

            {/* Authenticated Application Shell */}
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/repositories" element={<RepoExplorerPage />} />
              <Route path="/repositories/:id/analysis" element={<RepoAnalysisDetailsPage />} />
              <Route path="/skills" element={<SkillVerificationPage />} />
              <Route path="/interview" element={<TechnicalInterviewPage />} />
              <Route path="/reports" element={<DeveloperReportPage />} />
              <Route path="/reports/:id" element={<DeveloperReportPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            {/* Catch-all route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </RepoProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
