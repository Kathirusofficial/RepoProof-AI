import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  ShieldCheck,
  Github,
  Award,
  FolderGit2,
  ExternalLink,
  Save,
  CheckCircle2,
  AlertCircle,
  FileText,
  Edit3,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Repository, VerifiedSkill } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { ProgressBar } from '../components/ui/ProgressBar';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [stats, setStats] = useState<{
    totalRepositories: number;
    totalVerifiedSkills: number;
    totalSkillsDetected: number;
    totalCitations: number;
    verificationRate: string;
  } | null>(null);
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [skills, setSkills] = useState<VerifiedSkill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const loadProfile = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.users.getProfile();
      const data = res.data?.data;
      if (data) {
        setStats(data.stats);
        setRepositories(Array.isArray(data.repositories) ? data.repositories : []);
        setSkills(Array.isArray(data.skills) ? data.skills : []);
        setEditName(data.user?.name || '');
        setEditBio(data.user?.bio || '');
        setEditAvatarUrl(data.user?.avatarUrl || '');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.error?.message || err.message || 'Failed to load profile from backend.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveMessage(null);
    setError(null);
    try {
      await api.users.updateProfile({
        name: editName.trim(),
        bio: editBio.trim(),
        avatarUrl: editAvatarUrl.trim(),
      });
      await refreshUser();
      await loadProfile();
      setIsEditing(false);
      setSaveMessage('Profile saved to database.');
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const userInitials = (user?.name || user?.email || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  if (isLoading) {
    return (
      <div className="py-20 text-center space-y-3">
        <RefreshCw className="w-7 h-7 text-proof-emerald animate-spin mx-auto" />
        <p className="text-xs font-mono text-slate-400">Loading profile from database...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-lg bg-proof-rose/10 border border-proof-rose/30 flex items-start gap-2 text-xs font-mono text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-proof-rose" />
          <span>{error}</span>
        </div>
      )}

      {saveMessage && (
        <div className="p-3 rounded-lg bg-proof-emerald/10 border border-proof-emerald/30 flex items-center gap-2 text-xs font-mono text-proof-emerald">
          <CheckCircle2 className="w-4 h-4" />
          <span>{saveMessage}</span>
        </div>
      )}

      {/* Profile Header Card */}
      <Card className="p-6 bg-surface-card border-surface-border space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-20 h-20 rounded-full border-2 border-proof-emerald object-cover shadow-glow"
              />
            ) : (
              <div className="w-20 h-20 rounded-full border-2 border-proof-emerald bg-proof-emerald/10 text-proof-emerald flex items-center justify-center text-2xl font-bold font-mono">
                {userInitials}
              </div>
            )}
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-white">{user?.name}</h1>
                <Badge variant="emerald" size="sm" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
                  {user?.role || 'developer'}
                </Badge>
              </div>
              <p className="text-xs font-mono text-slate-400 flex items-center gap-2 flex-wrap">
                <span>{user?.email}</span>
                {user?.githubUsername && (
                  <>
                    <span>&bull;</span>
                    <Github className="w-3.5 h-3.5" />
                    <span>@{user.githubUsername}</span>
                  </>
                )}
              </p>
              {user?.bio ? (
                <p className="text-xs text-slate-300 max-w-xl pt-1">{user.bio}</p>
              ) : (
                <p className="text-xs text-slate-500 italic pt-1">No bio added yet.</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setIsEditing(!isEditing)}
              icon={<Edit3 className="w-3.5 h-3.5" />}
            >
              {isEditing ? 'Cancel Edit' : 'Edit Profile'}
            </Button>
            <NavLink to="/reports">
              <Button size="sm" icon={<FileText className="w-3.5 h-3.5" />}>
                Share via Proof Report
              </Button>
            </NavLink>
          </div>
        </div>

        {isEditing && (
          <form onSubmit={handleSaveProfile} className="pt-4 border-t border-surface-border space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Display Name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
              <Input
                label="Avatar URL (optional)"
                type="url"
                placeholder="https://..."
                value={editAvatarUrl}
                onChange={(e) => setEditAvatarUrl(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-mono text-slate-400">Bio (optional)</label>
              <textarea
                rows={3}
                maxLength={500}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder="Briefly describe your engineering focus..."
                className="w-full p-3 bg-obsidian-900 border border-surface-border rounded-md text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-proof-emerald"
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" isLoading={isSaving} icon={<Save className="w-3.5 h-3.5" />}>
                Save Profile
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* Skills Matrix & Repositories */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-proof-emerald" />
            Persisted Skills ({skills.length})
          </h2>

          {skills.length === 0 ? (
            <Card className="p-6 text-center text-xs font-mono text-slate-400">
              No skills extracted yet. Import and analyze a GitHub repository to populate real evidence-backed skills.
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {skills.map((skill) => (
                <Card key={skill._id} className="p-4 space-y-3 bg-surface-card border-surface-border">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-sm text-white">{skill.skillName}</span>
                    <Badge variant="emerald" size="sm">
                      {Math.round(skill.confidenceScore * 100)}%
                    </Badge>
                  </div>
                  <ProgressBar value={skill.confidenceScore * 100} color="emerald" />
                  <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
                    <span className="capitalize">{skill.category}</span>
                    <span className="text-slate-300 truncate max-w-[160px]">
                      {skill.evidenceList?.[0]?.filePath || 'manifest'}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          )}

          <div className="pt-4 space-y-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-proof-cyan" />
              Imported Repositories ({repositories.length})
            </h2>

            {repositories.length === 0 ? (
              <Card className="p-6 text-center text-xs font-mono text-slate-400">
                No repositories imported yet.{' '}
                <NavLink to="/repositories" className="text-proof-cyan hover:underline">
                  Import a repository
                </NavLink>
                .
              </Card>
            ) : (
              <div className="space-y-3">
                {repositories.map((repo) => (
                  <Card key={repo._id} className="p-4 bg-surface-card border-surface-border">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-white font-mono">
                            {repo.fullName}
                          </span>
                          <Badge variant="neutral" size="sm">
                            {repo.primaryLanguage || 'Unknown'}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-400 pt-1">
                          {repo.description || 'No description provided on GitHub.'}
                        </p>
                      </div>

                      <a
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded bg-surface-elevated text-slate-300 hover:text-white"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Real Verification Summary */}
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-proof-indigo" />
            Account Metrics
          </h2>

          <Card className="p-5 space-y-4 bg-surface-card border-surface-border">
            <div className="text-xs font-mono space-y-2 text-slate-300">
              <div className="flex justify-between py-1.5 border-b border-surface-border">
                <span className="text-slate-400">Imported Repositories:</span>
                <span className="font-bold text-white">{stats?.totalRepositories ?? 0}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-surface-border">
                <span className="text-slate-400">Code-Verified Skills:</span>
                <span className="font-bold text-proof-emerald">{stats?.totalVerifiedSkills ?? 0}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-surface-border">
                <span className="text-slate-400">Total Code Citations:</span>
                <span className="font-bold text-white">{stats?.totalCitations ?? 0}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-surface-border">
                <span className="text-slate-400">Verification Rate:</span>
                <span className="font-bold text-proof-cyan">{stats?.verificationRate ?? 'N/A'}</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-surface-base border border-surface-border text-xs text-slate-400 leading-relaxed font-mono">
              Public sharing is controlled per report with revocable 48-character cryptographic tokens. Generate or share reports from the Proof Report module.
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
