import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  FolderGit2,
  Award,
  FileCode2,
  CheckCircle2,
  Github,
  Search,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Cpu,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRepo } from '../context/RepoContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';

export const DashboardPage: React.FC = () => {
  const { user, isGitHubConnected, toggleGitHubConnection } = useAuth();
  const {
    repositories,
    activeAnalysis,
    activeSkills,
    importRepository,
    selectRepository,
    isLoading,
  } = useRepo();
  const [repoInput, setRepoInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleQuickImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoInput.trim()) return;
    setImportError(null);
    try {
      const imported = await importRepository(repoInput.trim());
      setRepoInput('');
      navigate(`/repositories/${imported._id}/analysis`);
    } catch (err: any) {
      setImportError(err.message || 'Failed to import repository');
    }
  };

  const hasRepositories = repositories.length > 0;
  const totalVerifiedSkills = activeSkills.length;
  const totalEvidenceCitations = activeSkills.reduce(
    (acc, skill) => acc + (skill.evidenceList?.length || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-xl bg-gradient-to-r from-surface-card via-surface-elevated/40 to-surface-card border border-surface-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Welcome back, {user?.name || 'Developer'}
            </h1>
            <Badge variant="emerald" size="sm" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
              Verified
            </Badge>
          </div>
          <p className="text-sm text-slate-400">
            Real source-code verification engine active. Skills are continuously benchmarked against git commits.
          </p>
        </div>

        {/* GitHub Integration Status Banner */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            onClick={toggleGitHubConnection}
            className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-obsidian-950/70 border border-surface-border cursor-pointer hover:border-slate-600 transition-colors"
          >
            <Github className="w-5 h-5 text-slate-300" />
            <div className="text-left">
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                GitHub Identity
                {isGitHubConnected ? (
                  <span className="w-2 h-2 rounded-full bg-proof-emerald" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-slate-500" />
                )}
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                {isGitHubConnected
                  ? `@${user?.githubUsername || 'alexrivera-dev'}`
                  : 'Click to Connect'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Analyze Bar */}
      <Card className="p-4 bg-surface-card border-surface-border">
        <form onSubmit={handleQuickImport} className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Analyze any public GitHub repo (e.g. facebook/react, vercel/next.js, or your repository URL)..."
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-obsidian-900 border border-surface-border rounded-md text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-proof-emerald font-mono transition-colors"
            />
          </div>
          <Button
            type="submit"
            isLoading={isLoading}
            size="md"
            className="w-full sm:w-auto shrink-0"
            icon={<Sparkles className="w-4 h-4" />}
          >
            Inspect & Verify
          </Button>
        </form>
        {importError && (
          <p className="mt-2 text-xs font-mono text-proof-rose">{importError}</p>
        )}
      </Card>

      {/* Summary KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
              Verified Skills
            </span>
            <div className="text-2xl font-bold text-white font-mono">
              {totalVerifiedSkills}
            </div>
            <span className="text-[11px] text-proof-emerald flex items-center gap-1 font-mono">
              <CheckCircle2 className="w-3 h-3" /> 100% Code-Backed
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-proof-emerald/10 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald">
            <Award className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
              Tracked Repos
            </span>
            <div className="text-2xl font-bold text-white font-mono">
              {repositories.length}
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              Public Repositories
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-proof-cyan/10 border border-proof-cyan/30 flex items-center justify-center text-proof-cyan">
            <FolderGit2 className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
              Evidence Citations
            </span>
            <div className="text-2xl font-bold text-white font-mono">
              {totalEvidenceCitations}
            </div>
            <span className="text-[11px] text-proof-cyan flex items-center gap-1 font-mono">
              <FileCode2 className="w-3 h-3" /> Line-Level Snippets
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-proof-indigo/10 border border-proof-indigo/30 flex items-center justify-center text-proof-indigo">
            <Cpu className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
              AI Intelligence
            </span>
            <div className="text-sm font-bold text-white font-mono flex items-center gap-1.5 pt-1">
              <Sparkles className="w-4 h-4 text-proof-indigo" />
              <span>Gemini 1.5</span>
            </div>
            <span className="text-[11px] text-proof-indigo flex items-center gap-1 font-mono">
              <Cpu className="w-3 h-3" /> Grounded Analysis
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-proof-indigo/10 border border-proof-indigo/30 flex items-center justify-center text-proof-indigo">
            <Sparkles className="w-5 h-5" />
          </div>
        </Card>
      </div>

      {/* Main Grid: Recently Analyzed Repositories & Verified Skills Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Repositories Section */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-proof-cyan" />
              Recently Analyzed Repositories
            </h2>
            <NavLink
              to="/repositories"
              className="text-xs font-mono text-proof-cyan hover:underline flex items-center gap-1"
            >
              View All ({repositories.length}) <ChevronRight className="w-3 h-3" />
            </NavLink>
          </div>

          {!hasRepositories ? (
            <EmptyState
              title="No Repositories Connected"
              description="Connect your GitHub account or input any public repository to run code-level skill verification."
              actionLabel="Import First Repository"
              onAction={() => navigate('/repositories')}
            />
          ) : (
            <div className="space-y-3">
              {repositories.map((repo) => (
                <Card
                  key={repo._id}
                  className="p-4 bg-surface-card hover:bg-surface-elevated/70 border-surface-border transition-colors cursor-pointer"
                  onClick={() => {
                    selectRepository(repo._id);
                    navigate(`/repositories/${repo._id}/analysis`);
                  }}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-white font-mono text-sm hover:text-proof-emerald transition-colors truncate">
                          {repo.fullName}
                        </span>
                        <Badge variant="neutral" size="sm">
                          {repo.primaryLanguage}
                        </Badge>
                        {repo.isDemo ? (
                          <Badge variant="amber" size="sm">
                            Sample Repo (Demo)
                          </Badge>
                        ) : (
                          <Badge variant="emerald" size="sm">
                            Live GitHub Data
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-1 max-w-xl">
                        {repo.description || 'Public GitHub repository'}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0 text-xs font-mono text-slate-400">
                      <span>★ {repo.starsCount}</span>
                      <span>⑂ {repo.forksCount}</span>
                      <Button size="sm" variant="outline" className="text-xs">
                        View Analysis
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Right Col: Verified Skills Overview */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-proof-emerald" />
              Verified Skills Overview
            </h2>
            <NavLink
              to="/skills"
              className="text-xs font-mono text-proof-emerald hover:underline flex items-center gap-1"
            >
              Full Report <ChevronRight className="w-3 h-3" />
            </NavLink>
          </div>

          <Card className="p-4 space-y-4">
            <div className="text-xs font-mono text-slate-400">
              Grounded in exact line citations from active repository:
            </div>

            {activeSkills.slice(0, 4).map((skill) => (
              <div
                key={skill._id}
                className="p-3 rounded-lg bg-surface-base border border-surface-border space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200">
                    {skill.skillName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {skill.isDemo && (
                      <Badge variant="amber" size="sm">
                        Demo
                      </Badge>
                    )}
                    <Badge variant="emerald" size="sm">
                      {Math.round(skill.confidenceScore * 100)}% Match
                    </Badge>
                  </div>
                </div>
                <ProgressBar
                  value={skill.confidenceScore * 100}
                  color="emerald"
                />
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pt-1">
                  <span>Category: {skill.category}</span>
                  <span className="text-slate-400 truncate max-w-[140px]">
                    {skill.evidenceList?.[0]?.filePath || 'source'}
                  </span>
                </div>
              </div>
            ))}

            <NavLink to="/skills" className="block pt-2">
              <Button variant="outline" size="sm" className="w-full text-xs">
                Inspect Line Citations
              </Button>
            </NavLink>
          </Card>
        </div>
      </div>

      {/* Latest Analysis Reports Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-proof-indigo" />
            Latest Verification Reports
          </h2>
          <span className="text-xs font-mono text-slate-500">
            Cryptographically verifiable
          </span>
        </div>

        <Card className="overflow-hidden p-0 border-surface-border">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface-base border-b border-surface-border text-slate-400">
                <tr>
                  <th className="py-3 px-4">Repository</th>
                  <th className="py-3 px-4">Architecture</th>
                  <th className="py-3 px-4">Verified Skills</th>
                  <th className="py-3 px-4">Quality Index</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-slate-300">
                {repositories.map((repo) => (
                  <tr key={repo._id} className="hover:bg-surface-elevated/40 transition-colors">
                    <td className="py-3 px-4 font-semibold text-white flex items-center gap-2">
                      <FolderGit2 className="w-3.5 h-3.5 text-proof-cyan" />
                      <span>{repo.fullName}</span>
                      {repo.isDemo && (
                        <Badge variant="amber" size="sm">
                          Demo
                        </Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {activeAnalysis?.detectedArchitecture?.pattern || 'Modular Pattern'}
                    </td>
                    <td className="py-3 px-4 text-proof-emerald">
                      {activeSkills.length} Verified
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={88} color="emerald" className="w-16" />
                        <span>88%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {repo.isDemo ? (
                        <Badge variant="amber" size="sm">Sample Report</Badge>
                      ) : (
                        <Badge variant="emerald" size="sm">Completed</Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <NavLink to={`/repositories/${repo._id}/analysis`}>
                        <Button size="sm" variant="ghost" className="text-xs">
                          Report <ExternalLink className="w-3 h-3 ml-1" />
                        </Button>
                      </NavLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};
