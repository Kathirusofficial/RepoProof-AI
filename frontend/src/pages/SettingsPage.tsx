import React, { useState } from 'react';
import {
  Settings,
  Github,
  Key,
  ShieldAlert,
  Save,
  CheckCircle2,
  Trash2,
  Lock,
  Globe,
  Bell,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';

export const SettingsPage: React.FC = () => {
  const { user, isGitHubConnected, toggleGitHubConnection } = useAuth();
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [publicProfile, setPublicProfile] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Page Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-slate-400" />
          Platform Settings
        </h1>
        <p className="text-sm text-slate-400">
          Configure GitHub integration, AI reasoning credentials, and profile privacy preferences.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* GitHub Integration Card */}
        <Card className="p-6 bg-surface-card border-surface-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-surface-elevated border border-surface-border flex items-center justify-center text-slate-300">
                <Github className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">GitHub OAuth Connection</h3>
                <p className="text-xs text-slate-400">
                  Required to import repositories and parse code structures.
                </p>
              </div>
            </div>

            <Badge variant={isGitHubConnected ? 'emerald' : 'neutral'} size="md">
              {isGitHubConnected ? 'Connected' : 'Disconnected'}
            </Badge>
          </div>

          <div className="p-3 rounded-lg bg-surface-base border border-surface-border flex items-center justify-between text-xs font-mono">
            <span className="text-slate-300">
              Identity:{' '}
              <span className="text-proof-emerald">
                {isGitHubConnected ? `@${user?.githubUsername || 'alexrivera-dev'}` : 'Not connected'}
              </span>
            </span>

            <Button
              type="button"
              size="sm"
              variant={isGitHubConnected ? 'outline' : 'secondary'}
              onClick={toggleGitHubConnection}
            >
              {isGitHubConnected ? 'Disconnect' : 'Connect Account'}
            </Button>
          </div>
        </Card>

        {/* Bring Your Own Gemini API Key */}
        <Card className="p-6 bg-surface-card border-surface-border space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-proof-cyan/10 border border-proof-cyan/30 flex items-center justify-center text-proof-cyan">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Google Gemini API Key (BYOK)</h3>
              <p className="text-xs text-slate-400">
                Optional: Supply your personal Gemini API key for unlimited deep verification inferences.
              </p>
            </div>
          </div>

          <Input
            label="Gemini API Key"
            type="password"
            placeholder="AIzaSy..."
            value={geminiApiKey}
            onChange={(e) => setGeminiApiKey(e.target.value)}
          />

          <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
            <Lock className="w-3.5 h-3.5 text-proof-emerald" />
            <span>Encrypted at rest on backend. Never accessible in browser source.</span>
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
                  <div className="text-xs font-semibold text-white">Public Verification Profile</div>
                  <div className="text-[11px] text-slate-400">
                    Allow recruiters and employers to view your verified skills portfolio via shareable URL.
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
                  <div className="text-xs font-semibold text-white">Analysis Completion Alerts</div>
                  <div className="text-[11px] text-slate-400">
                    Receive email notifications when background repository scanning completes.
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
              <CheckCircle2 className="w-4 h-4" /> Preferences saved successfully
            </span>
          ) : (
            <span />
          )}

          <Button type="submit" size="md" icon={<Save className="w-4 h-4" />}>
            Save Preferences
          </Button>
        </div>
      </form>

      {/* Danger Zone */}
      <Card className="p-6 bg-surface-card border-proof-rose/20 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-proof-rose/10 border border-proof-rose/30 flex items-center justify-center text-proof-rose">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Data Privacy & Purge Zone</h3>
            <p className="text-xs text-slate-400">
              Clear cached AST trees, analyzed evidence digests, or wipe verification history.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs font-mono text-slate-400">
            Purge all analyzed repository caches and skill certificates
          </span>
          <Button variant="danger" size="sm" icon={<Trash2 className="w-3.5 h-3.5" />}>
            Purge Cache
          </Button>
        </div>
      </Card>
    </div>
  );
};
