import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  FolderGit2,
  Award,
  FileCode2,
  CheckCircle2,
  Search,
  ExternalLink,
  ChevronRight,
  Cpu,
  Activity,
  ArrowRight,
  AlertCircle,
  FileText,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRepo } from '../context/RepoContext';
import { api } from '../services/api';
import { VerificationReport } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const {
    repositories,
    activeRepo,
    activeSkills,
    reposError,
    importRepository,
    selectRepository,
    isLoading,
    isLoadingDetails,
  } = useRepo();

  const [repoInput, setRepoInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [skillStats, setSkillStats] = useState<{
    totalSkills: number;
    totalVerifiedSkills: number;
    totalCitations: number;
  } | null>(null);
  const [reports, setReports] = useState<VerificationReport[]>([]);
  const [aiHealth, setAiHealth] = useState<{ configured: boolean; model?: string } | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    const loadDashboardTelemetry = async () => {
      setDataError(null);
      const [statsRes, reportsRes, healthRes] = await Promise.allSettled([
        api.skills.getStats(),
        api.reports.list(),
        api.health(),
      ]);

      if (!mounted) return;

      if (statsRes.status === 'fulfilled' && statsRes.value.data?.data) {
        setSkillStats(statsRes.value.data.data);
      }
      if (reportsRes.status === 'fulfilled' && Array.isArray(reportsRes.value.data?.data)) {
        setReports(reportsRes.value.data.data);
      }
      if (healthRes.status === 'fulfilled' && healthRes.value.data?.aiEngine) {
        setAiHealth({
          configured: Boolean(healthRes.value.data.aiEngine.configured),
          model: healthRes.value.data.aiEngine.model,
        });
      } else {
        setDataError('Unable to verify deep analysis availability.');
      }
    };

    loadDashboardTelemetry();
    return () => {
      mounted = false;
    };
  }, [repositories.length, activeRepo?._id, activeSkills.length]);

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
  const verifiedSkillsTotal = skillStats?.totalVerifiedSkills ?? 0;
  const totalCitations = skillStats?.totalCitations ?? 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-lg bg-surface-card border border-surface-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Welcome back, {user?.name || 'Developer'}
            </h1>
            <Badge variant="emerald" size="sm" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
              Authenticated
            </Badge>
          </div>
          <p className="text-sm text-slate-400">
            Import real GitHub repositories to inspect architecture, extract line-level evidence, and generate proof reports.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <NavLink to="/repositories">
            <Button size="sm" variant="primary" icon={<FolderGit2 className="w-4 h-4" />}>
              Import Repository
            </Button>
          </NavLink>
        </div>
      </div>

      {/* Backend Errors */}
      {(reposError || dataError) && (
        <div className="p-3 rounded-lg bg-proof-rose/10 border border-proof-rose/30 flex items-start gap-2 text-xs font-mono text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-proof-rose" />
          <span>{reposError || dataError}</span>
        </div>
      )}

      {/* Quick Analyze Bar */}
      <Card className="p-4 bg-surface-card border-surface-border">
        <form onSubmit={handleQuickImport} className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Import any public GitHub repo (e.g. expressjs/express or https://github.com/owner/repo)..."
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
            icon={<ArrowRight className="w-4 h-4" />}
          >
            Import Repo
          </Button>
        </form>
        {importError && (
          <p className="mt-2 text-xs font-mono text-proof-rose">{importError}</p>
        )}
      </Card>

      {/* Summary KPI Metrics (100% Real Persisted Data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
              Verified Skills
            </span>
            <div className="text-2xl font-bold text-white font-mono">
              {verifiedSkillsTotal}
            </div>
            <span className="text-[11px] text-proof-emerald flex items-center gap-1 font-mono">
              <CheckCircle2 className="w-3 h-3" /> All Repos · MongoDB
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-proof-emerald/10 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald">
            <Award className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
              Imported Repos
            </span>
            <div className="text-2xl font-bold text-white font-mono">
              {repositories.length}
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              GitHub Repositories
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
              {totalCitations}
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
              Deep Analysis
            </span>
            <div className="text-sm font-bold text-white font-mono flex items-center gap-1.5 pt-1">
              <span>{aiHealth === null ? 'Checking...' : aiHealth.configured ? 'Ready' : 'Unavailable'}</span>
            </div>
            <span className={`text-[11px] font-mono ${aiHealth?.configured ? 'text-proof-emerald' : 'text-amber-400'}`}>
              {aiHealth === null ? 'Checking server status' : aiHealth.configured ? 'Insights & interviews ready' : 'Server configuration required'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-surface-elevated border border-surface-border flex items-center justify-center text-proof-cyan">
            <Activity className="w-5 h-5" />
          </div>
        </Card>
      </div>

      {/* Main Grid: Repositories & Active Verified Skills */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-proof-cyan" />
              Your GitHub Repositories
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
              title="No Repositories Imported Yet"
              description="Import a real public GitHub repository to run static analysis, extract line-level code evidence, and generate verified skill reports."
              actionLabel="Import First Repository"
              onAction={() => navigate('/repositories')}
            />
          ) : (
            <div className="space-y-3">
              {repositories.slice(0, 6).map((repo) => (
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
                        <span className="font-semibold text-white font-mono text-sm truncate">
                          {repo.fullName}
                        </span>
                        <Badge variant="neutral" size="sm">
                          {repo.primaryLanguage || 'Unknown'}
                        </Badge>
                        {repo.analysisStatus === 'completed' ? (
                          <Badge variant="emerald" size="sm">
                            Analyzed
                          </Badge>
                        ) : (
                          <Badge variant="cyan" size="sm" icon={<Clock className="w-3 h-3" />}>
                            {repo.analysisStatus || 'Not Analyzed'}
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
                        Inspect
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Active Repository Verified Skills */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-proof-emerald" />
              Active Repo Skills
            </h2>
            <NavLink
              to="/skills"
              className="text-xs font-mono text-proof-emerald hover:underline flex items-center gap-1"
            >
              View All <ChevronRight className="w-3 h-3" />
            </NavLink>
          </div>

          <Card className="p-4 space-y-4">
            {isLoadingDetails ? (
              <div className="text-center py-6 space-y-2">
                <p className="text-xs font-mono text-slate-400">
                  Loading verified skills{activeRepo ? ` for ${activeRepo.fullName}` : ''}...
                </p>
              </div>
            ) : activeSkills.length === 0 ? (
              <div className="text-center py-6 space-y-2">
                <p className="text-xs font-mono text-slate-400">
                  No verified skills recorded yet for {activeRepo ? activeRepo.fullName : 'the active repository'}.
                </p>
                <NavLink to={activeRepo ? `/repositories/${activeRepo._id}/analysis` : '/repositories'}>
                  <Button variant="outline" size="sm" className="text-xs">
                    {activeRepo ? 'Open Repository Analysis' : 'Import & Run Static Analysis'}
                  </Button>
                </NavLink>
              </div>
            ) : (
              <>
                <div className="text-xs font-mono text-slate-400 truncate">
                  {activeRepo ? `From ${activeRepo.fullName}:` : 'From scanned source files:'}
                </div>
                {activeSkills.slice(0, 4).map((skill) => (
                  <div
                    key={skill._id}
                    className="p-3 rounded-lg bg-surface-base border border-surface-border space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-200 truncate">
                        {skill.skillName}
                      </span>
                      <Badge variant="emerald" size="sm">
                        {Math.round(skill.confidenceScore * 100)}%
                      </Badge>
                    </div>
                    <ProgressBar value={skill.confidenceScore * 100} color="emerald" />
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pt-1">
                      <span className="capitalize">{skill.category}</span>
                      <span className="text-slate-400 truncate max-w-[140px]">
                        {skill.evidenceList?.[0]?.filePath || 'manifest'}
                      </span>
                    </div>
                  </div>
                ))}
                <NavLink to="/skills" className="block pt-2">
                  <Button variant="outline" size="sm" className="w-full text-xs">
                    Inspect Line Citations
                  </Button>
                </NavLink>
              </>
            )}
          </Card>
        </div>
      </div>

      {/* Latest Persisted Proof Reports */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-proof-indigo" />
            Generated Proof Reports ({reports.length})
          </h2>
          <NavLink to="/reports" className="text-xs font-mono text-proof-cyan hover:underline">
            Manage Reports
          </NavLink>
        </div>

        <Card className="overflow-hidden p-0 border-surface-border">
          {reports.length === 0 ? (
            <div className="p-6 text-center text-xs font-mono text-slate-400">
              No Developer Proof Reports generated yet. Analyze a repository and generate your first report on the{' '}
              <NavLink to="/reports" className="text-proof-cyan hover:underline">
                Proof Report page
              </NavLink>
              .
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-surface-base border-b border-surface-border text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Repository</th>
                    <th className="py-3 px-4">Code-Verified</th>
                    <th className="py-3 px-4">Manifest-Detected</th>
                    <th className="py-3 px-4">Visibility</th>
                    <th className="py-3 px-4">Generated</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border text-slate-300">
                  {reports.slice(0, 10).map((report) => (
                    <tr key={report._id} className="hover:bg-surface-elevated/40 transition-colors">
                      <td className="py-3 px-4 font-semibold text-white">
                        {report.repositoryDetails?.fullName || 'Repository'}
                      </td>
                      <td className="py-3 px-4 text-proof-emerald">
                        {report.verificationCategories?.codeVerified?.length ?? 0} skills
                      </td>
                      <td className="py-3 px-4 text-proof-cyan">
                        {report.verificationCategories?.manifestDetected?.length ?? 0} items
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={report.isPublic ? 'emerald' : 'neutral'} size="sm">
                          {report.isPublic ? 'Public' : 'Private'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-slate-400">
                        {new Date(report.generatedAt || report.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <NavLink to={`/reports/${report._id}`}>
                          <Button size="sm" variant="ghost" className="text-xs">
                            View <ExternalLink className="w-3 h-3 shrink-0" />
                          </Button>
                        </NavLink>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
