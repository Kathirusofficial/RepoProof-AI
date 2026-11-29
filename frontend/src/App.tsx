import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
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
            <Route element={<AppLayout />}>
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
