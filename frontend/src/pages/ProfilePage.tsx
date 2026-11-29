import React, { useState } from 'react';
import {
  User,
  ShieldCheck,
  Github,
  Award,
  FolderGit2,
  Share2,
  Download,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Calendar,
  Layers,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRepo } from '../context/RepoContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';

export const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const { repositories, activeSkills } = useRepo();
  const [copied, setCopied] = useState(false);

  const handleShare = () => {
    navigator.clipboard.writeText(`https://repoproof.ai/u/${user?.githubUsername || 'alexrivera-dev'}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Profile Header Card */}
      <Card className="p-6 bg-surface-card border-surface-border">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <img
              src={
                user?.avatarUrl ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
              }
              alt={user?.name || 'Developer'}
              className="w-20 h-20 rounded-full border-2 border-proof-emerald object-cover shadow-glow"
            />
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-white">{user?.name || 'Alex Rivera'}</h1>
                <Badge variant="emerald" size="md" icon={<ShieldCheck className="w-4 h-4" />}>
                  Verified Developer
                </Badge>
                {user?.isDemo && (
                  <Badge variant="amber" size="md">
                    Simulated Demo Profile
                  </Badge>
                )}
              </div>
              <p className="text-xs font-mono text-slate-400 flex items-center gap-2">
                <Github className="w-3.5 h-3.5" />
                @{user?.githubUsername || 'alexrivera-dev'} &bull;
                <span className="text-proof-cyan">Staff Level Engineer</span>
              </p>
              <p className="text-xs text-slate-300 max-w-xl pt-1">
                {user?.bio ||
                  'Distributed Systems Engineer & Typescript Architect. Specializing in high-throughput event processing and clean modular boundaries.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <Button
              size="sm"
              variant="secondary"
              onClick={handleShare}
              icon={<Share2 className="w-3.5 h-3.5" />}
            >
              {copied ? 'Profile Link Copied!' : 'Share Profile'}
            </Button>
            <Button
              size="sm"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={() => window.print()}
            >
              Download PDF Proof
            </Button>
          </div>
        </div>
      </Card>

      {/* Verified Skills Matrix & Portfolio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Verified Skills Matrix */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-proof-emerald" />
            Verified Competency Matrix
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {activeSkills.map((skill) => (
              <Card key={skill._id} className="p-4 space-y-3 bg-surface-card border-surface-border">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-sm text-white">
                    {skill.skillName}
                  </span>
                  <Badge variant="emerald" size="sm">
                    {Math.round(skill.confidenceScore * 100)}%
                  </Badge>
                </div>

                <ProgressBar value={skill.confidenceScore * 100} color="emerald" />

                <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
                  <span className="capitalize">{skill.category}</span>
                  <span className="text-slate-300">
                    {skill.evidenceList?.[0]?.filePath || 'source file'}
                  </span>
                </div>
              </Card>
            ))}
          </div>

          {/* Verified Repositories Portfolio */}
          <div className="pt-4 space-y-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-proof-cyan" />
              Proof of Work Repositories
            </h2>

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
                          {repo.primaryLanguage}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-400 pt-1">
                        {repo.description}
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
          </div>
        </div>

        {/* Right Col: Credential Verification Summary */}
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-proof-indigo" />
            Verification Credentials
          </h2>

          <Card className="p-5 space-y-4 bg-surface-card border-surface-border">
            <div className="text-xs font-mono space-y-2 text-slate-300">
              <div className="flex justify-between py-1.5 border-b border-surface-border">
                <span className="text-slate-400">Total Code Citations:</span>
                <span className="font-bold text-white">12 Citations</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-surface-border">
                <span className="text-slate-400">Verification Rate:</span>
                <span className="font-bold text-proof-emerald">94% High Confidence</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-surface-border">
                <span className="text-slate-400">Analysis Standard:</span>
                <span className="font-bold text-white">Static AST & Gemini 1.5</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-surface-border">
                <span className="text-slate-400">Public Status:</span>
                <span className="text-proof-emerald font-semibold">Publicly Verifiable</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-surface-base border border-surface-border text-xs text-slate-400 leading-relaxed font-mono">
              Shareable link for recruiters:
              <div className="mt-1.5 p-2 rounded bg-obsidian-900 border border-surface-border text-slate-300 truncate">
                https://repoproof.ai/u/{user?.githubUsername || 'alexrivera-dev'}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
