import React, { useState, useEffect } from 'react';
import {
  Settings,
  Github,
  Key,
  Save,
  CheckCircle2,
  AlertCircle,
  Lock,
  Globe,
  Bell,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export const SettingsPage: React.FC = () => {
  const { user, isGitHubConnected, refreshUser } = useAuth();
  const [publicProfile, setPublicProfile] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [oauthConfigured, setOauthConfigured] = useState<boolean | null>(null);
  const [aiStatus, setAiStatus] = useState<{ configured: boolean; model?: string } | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadSettings = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [settingsRes, oauthRes, healthRes] = await Promise.allSettled([
          api.users.getSettings(),
          api.auth.getGitHubAuthUrl(),
          api.health(),
        ]);

        if (!mounted) return;

        if (settingsRes.status === 'fulfilled' && settingsRes.value.data?.data) {
          const s = settingsRes.value.data.data;
          setPublicProfile(Boolean(s.publicProfile));
          setEmailAlerts(Boolean(s.emailNotifications));
        } else {
          setError('Unable to load settings from backend.');
        }

        if (oauthRes.status === 'fulfilled' && oauthRes.value.data?.data?.configured) {
          setOauthConfigured(true);
        } else {
          setOauthConfigured(false);
        }

        if (healthRes.status === 'fulfilled' && healthRes.value.data?.aiEngine) {
          setAiStatus({
            configured: Boolean(healthRes.value.data.aiEngine.configured),
            model: healthRes.value.data.aiEngine.model,
          });
        } else {
          setAiStatus({ configured: false });
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    loadSettings();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedSuccess(false);
    setIsSaving(true);
    try {
      const payload = {
        publicProfile,
        emailNotifications: emailAlerts,
      };
      const res = await api.users.updateSettings(payload);
      if (res.data?.data) {
        setPublicProfile(Boolean(res.data.data.publicProfile));
        setEmailAlerts(Boolean(res.data.data.emailNotifications));
      }
      await refreshUser();
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to save preferences.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleGitHubOAuth = async () => {
    setError(null);
    try {
      const res = await api.auth.getGitHubAuthUrl();
      if (res.data?.data?.configured && res.data?.data?.url) {
        window.location.href = res.data.data.url;
      } else {
        setError(
          'GitHub OAuth is not configured on this server. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET on the backend.'
        );
      }
    } catch (err: any) {
      setError(
        err.response?.data?.error?.message ||
          'GitHub OAuth is not configured on this server. Public repository imports remain available via URL.'
      );
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 text-center space-y-3">
        <RefreshCw className="w-7 h-7 text-proof-emerald animate-spin mx-auto" />
        <p className="text-xs font-mono text-slate-400">Loading settings from database...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-1 pb-5 border-b border-surface-border">
        <div className="text-xs font-medium text-zinc-500">System / Settings</div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          Settings
        </h1>
        <p className="text-sm text-zinc-400">
          Manage persisted workspace preferences and inspect live service integration status.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-proof-rose/10 border border-proof-rose/30 flex items-start gap-2 text-xs font-mono text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-proof-rose" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Real GitHub OAuth Integration Status */}
        <Card className="p-6 bg-surface-card border-surface-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-surface-elevated border border-surface-border flex items-center justify-center text-slate-300">
                <Github className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">GitHub OAuth Integration</h3>
                <p className="text-xs text-slate-400">
                  Public repositories can always be imported via URL without OAuth.
                </p>
              </div>
            </div>

            <Badge variant={isGitHubConnected ? 'emerald' : 'neutral'} size="md">
              {isGitHubConnected ? 'Connected' : oauthConfigured ? 'Available' : 'Not Configured'}
            </Badge>
          </div>

          <div className="p-3 rounded-lg bg-surface-base border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
            <span className="text-slate-300">
              {isGitHubConnected
                ? `Linked GitHub account: @${user?.githubUsername}`
                : oauthConfigured
                ? 'OAuth credentials configured on backend.'
                : 'GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET not set on backend. Using unauthenticated/server-token REST API mode.'}
            </span>

            {oauthConfigured && !isGitHubConnected && (
              <Button type="button" size="sm" variant="secondary" onClick={handleGitHubOAuth}>
                Connect GitHub
              </Button>
            )}
          </div>
        </Card>

        {/* Backend-Managed Analysis Engine Status */}
        <Card className="p-6 bg-surface-card border-surface-border space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-surface-elevated border border-surface-border flex items-center justify-center text-proof-cyan">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Deep Analysis Service</h3>
                <p className="text-xs text-slate-400">
                  Managed strictly by server environment configuration. Browser-supplied API keys are disabled for security.
                </p>
              </div>
            </div>
            <Badge variant={aiStatus?.configured ? 'emerald' : 'neutral'} size="sm">
              {aiStatus?.configured ? 'Ready' : 'Unavailable'}
            </Badge>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 p-3 rounded-lg bg-surface-base border border-surface-border">
            <Lock className="w-3.5 h-3.5 shrink-0 text-proof-emerald" />
            <span>
              {aiStatus?.configured
                ? 'Server-managed credentials are active for deep repository analysis and interview evaluation. Keys are never sent to the browser.'
                : 'Deep analysis is not currently configured on this server. Static analysis and code evidence remain available.'}
            </span>
          </div>
        </Card>

        {/* Profile & Notifications Preferences */}
        <Card className="p-6 bg-surface-card border-surface-border space-y-4">
          <h3 className="text-sm font-semibold text-white">Privacy & Communication Preferences</h3>

          <div className="space-y-3">
            <label className="flex items-center justify-between p-3 rounded-lg bg-surface-base border border-surface-border cursor-pointer">
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4 text-slate-400" />
                <div>
                  <div className="text-xs font-semibold text-white">Public Profile Preference</div>
                  <div className="text-[11px] text-slate-400">
                    Stores your default visibility preference. Individual proof reports always remain private until explicitly shared.
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={publicProfile}
                onChange={(e) => setPublicProfile(e.target.checked)}
                className="rounded border-surface-border text-proof-emerald focus:ring-proof-emerald"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-lg bg-surface-base border border-surface-border cursor-pointer">
              <div className="flex items-center gap-3">
                <Bell className="w-4 h-4 text-slate-400" />
                <div>
                  <div className="text-xs font-semibold text-white">Analysis Notification Preference</div>
                  <div className="text-[11px] text-slate-400">
                    Persists your preference for future analysis completion notifications.
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="rounded border-surface-border text-proof-emerald focus:ring-proof-emerald"
              />
            </label>
          </div>
        </Card>

        {/* Save Changes Button */}
        <div className="flex items-center justify-between">
          {savedSuccess ? (
            <span className="text-xs font-mono text-proof-emerald flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Preferences persisted to database
            </span>
          ) : (
            <span />
          )}

          <Button type="submit" size="md" isLoading={isSaving} icon={<Save className="w-4 h-4" />}>
            Save Preferences
          </Button>
        </div>
      </form>
    </div>
  );
};
