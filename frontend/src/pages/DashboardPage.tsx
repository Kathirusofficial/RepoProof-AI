import React, { useState, useEffect, useMemo } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  FolderGit2,
  Award,
  FileText,
  CheckCircle2,
  Search,
  ExternalLink,
  ChevronRight,
  Activity,
  AlertCircle,
  Plus,
  ArrowRight,
  BarChart3,
  Star,
  GitFork,
  Download,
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
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';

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

  const [repoSearch, setRepoSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'pending'>('all');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const [skillStats, setSkillStats] = useState<{
    totalSkills: number;
    totalVerifiedSkills: number;
    totalCitations: number;
  } | null>(null);
  const [reports, setReports] = useState<VerificationReport[]>([]);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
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
        setAiConfigured(Boolean(healthRes.value.data.aiEngine.configured));
      } else {
        setDataError('Unable to verify analysis engine availability.');
      }
    };

    loadDashboardTelemetry();
    return () => {
      mounted = false;
    };
  }, [repositories.length, activeRepo?._id, activeSkills.length]);

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importInput.trim()) return;
    setImportError(null);
    setImporting(true);
    try {
      const imported = await importRepository(importInput.trim());
      setImportInput('');
      setIsImportModalOpen(false);
      navigate(`/repositories/${imported._id}/analysis`);
    } catch (err: any) {
      setImportError(err.message || 'Failed to import repository');
    } finally {
      setImporting(false);
    }
  };

  // Real derived metrics (zero dummy data)
  const totalRepos = repositories.length;
  const analyzedRepos = repositories.filter((r) => r.analysisStatus === 'completed').length;
  const analyzedPct = totalRepos > 0 ? Math.round((analyzedRepos / totalRepos) * 100) : 0;
  const verifiedSkillsTotal = skillStats?.totalVerifiedSkills ?? 0;
  const totalCitations = skillStats?.totalCitations ?? 0;
  const publicReportsCount = reports.filter((r) => r.isPublic).length;

  // Real aggregated language distribution across all imported repositories
  const languageBars = useMemo(() => {
    const byteTotals: Record<string, number> = {};
    let hasBytes = false;

    for (const repo of repositories) {
      if (Array.isArray(repo.languages) && repo.languages.length > 0) {
        for (const lang of repo.languages) {
          if (typeof lang.bytes === 'number' && lang.bytes > 0) {
            byteTotals[lang.name] = (byteTotals[lang.name] || 0) + lang.bytes;
            hasBytes = true;
          }
        }
      }
    }

    if (!hasBytes) {
      const counts: Record<string, number> = {};
      for (const repo of repositories) {
        const lang = repo.primaryLanguage || 'Other';
        counts[lang] = (counts[lang] || 0) + 1;
      }
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      return Object.entries(counts)
        .map(([name, val]) => ({
          name,
          percent: total > 0 ? Math.round((val / total) * 1000) / 10 : 0,
        }))
        .sort((a, b) => b.percent - a.percent)
        .slice(0, 7);
    }

    const totalBytes = Object.values(byteTotals).reduce((a, b) => a + b, 0);
    return Object.entries(byteTotals)
      .map(([name, val]) => ({
        name,
        percent: totalBytes > 0 ? Math.round((val / totalBytes) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 7);
  }, [repositories]);

  const maxBarPercent = Math.max(...languageBars.map((l) => l.percent), 1);

  // Real report timeline points for sparkline (only plotted when >= 2 persisted reports exist)
  const reportSparkline = useMemo(() => {
    if (reports.length < 2) return null;
    const chronological = [...reports]
      .sort(
        (a, b) =>
          new Date(a.generatedAt || a.createdAt).getTime() -
          new Date(b.generatedAt || b.createdAt).getTime()
      )
      .slice(-8);

    const values = chronological.map(
      (r) => r.verificationCategories?.codeVerified?.length ?? 0
    );
    const maxVal = Math.max(...values, 1);
    const width = 260;
    const height = 72;
    const padY = 8;

    const points = values.map((val, idx) => {
      const x = values.length === 1 ? width / 2 : (idx / (values.length - 1)) * width;
      const y = height - padY - (val / maxVal) * (height - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    return {
      polyline: points.join(' '),
      area: `0,${height} ${points.join(' ')} ${width},${height}`,
      count: chronological.length,
    };
  }, [reports]);

  // Filtered repository table rows
  const filteredRepos = useMemo(() => {
    return repositories.filter((repo) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'completed' && repo.analysisStatus === 'completed') ||
        (statusFilter === 'pending' && repo.analysisStatus !== 'completed');
      const q = repoSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        repo.fullName.toLowerCase().includes(q) ||
        (repo.primaryLanguage || '').toLowerCase().includes(q) ||
        (repo.owner || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [repositories, repoSearch, statusFilter]);

  const formatDate = (value?: string) => {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="space-y-6">
      {/* Page Header (Windframe Enterprise Style) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-zinc-500">Overview</div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Engineering Overview
          </h1>
          <p className="text-sm text-zinc-400">
            Monitor imported repositories, analysis coverage, verified skills, and proof reports for {user?.name || 'your workspace'}.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <NavLink to="/reports">
            <Button variant="outline" size="sm" icon={<Download className="w-3.5 h-3.5" />}>
              Reports
            </Button>
          </NavLink>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setImportError(null);
              setIsImportModalOpen(true);
            }}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            Import Repository
          </Button>
        </div>
      </div>

      {/* Backend Errors */}
      {(reposError || dataError) && (
        <div className="p-3 rounded-lg bg-proof-rose/10 border border-proof-rose/25 flex items-start gap-2 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-proof-rose" />
          <span>{reposError || dataError}</span>
        </div>
      )}

      {/* 5-Column KPI Metrics Row (100% Real Persisted Data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* KPI 1: Total Repositories */}
        <Card className="p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Total Repositories</span>
            <FolderGit2 className="w-3.5 h-3.5 text-zinc-500" />
          </div>
          <div>
            <div className="text-2xl font-semibold text-white tabular-nums tracking-tight">
              {totalRepos}
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">
              Connected via GitHub
            </div>
          </div>
        </Card>

        {/* KPI 2: Analyzed Repositories */}
        <Card className="p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Analyzed Repos</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-zinc-500" />
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold text-white tabular-nums tracking-tight">
                {analyzedRepos}
              </span>
              <span className="text-[11px] text-zinc-400 tabular-nums">{analyzedPct}%</span>
            </div>
            <ProgressBar value={analyzedPct} color="cyan" height="sm" />
          </div>
        </Card>

        {/* KPI 3: Verified Skills */}
        <Card className="p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Verified Skills</span>
            <Award className="w-3.5 h-3.5 text-zinc-500" />
          </div>
          <div>
            <div className="text-2xl font-semibold text-white tabular-nums tracking-tight">
              {verifiedSkillsTotal}
            </div>
            <div className="text-[11px] text-zinc-500 mt-1 tabular-nums">
              {totalCitations} line citations · All Repos
            </div>
          </div>
        </Card>

        {/* KPI 4: Generated Reports */}
        <Card className="p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Generated Reports</span>
            <FileText className="w-3.5 h-3.5 text-zinc-500" />
          </div>
          <div>
            <div className="text-2xl font-semibold text-white tabular-nums tracking-tight">
              {reports.length}
            </div>
            <div className="text-[11px] text-zinc-500 mt-1 tabular-nums">
              {publicReportsCount} publicly shared
            </div>
          </div>
        </Card>

        {/* KPI 5: System Status */}
        <Card className="p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Analysis Engine</span>
            <Activity className="w-3.5 h-3.5 text-zinc-500" />
          </div>
          <div>
            <div className="text-xl font-semibold text-white tracking-tight">
              {aiConfigured === null ? 'Checking' : aiConfigured ? 'Ready' : 'Unavailable'}
            </div>
            <div className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  aiConfigured === null
                    ? 'bg-zinc-500'
                    : aiConfigured
                    ? 'bg-proof-emerald'
                    : 'bg-proof-amber'
                }`}
              />
              <span>
                {aiConfigured === null
                  ? 'Verifying service'
                  : aiConfigured
                  ? 'All checks operational'
                  : 'Static scan available'}
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Visualizations Row (2:1 split matching Windframe) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left 2/3: Real Language Distribution Bar Chart */}
        <Card className="lg:col-span-2 p-5 flex flex-col justify-between space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Language Footprint</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Aggregated code distribution across imported repositories
              </p>
            </div>
            <Badge variant="neutral" size="sm">
              {totalRepos} {totalRepos === 1 ? 'Repository' : 'Repositories'}
            </Badge>
          </div>

          {languageBars.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-center border border-dashed border-surface-border rounded-md bg-obsidian-950/50">
              <BarChart3 className="w-5 h-5 text-zinc-600 mb-2" />
              <p className="text-xs text-zinc-400">
                Import a GitHub repository to populate language distribution.
              </p>
            </div>
          ) : (
            <div className="flex gap-3 pt-2">
              {/* Subtle Y-Axis ticks */}
              <div className="hidden sm:flex flex-col justify-between h-44 pb-6 text-[10px] text-zinc-500 tabular-nums text-right w-9 shrink-0">
                <span>100%</span>
                <span>75%</span>
                <span>50%</span>
                <span>25%</span>
                <span>0%</span>
              </div>

              {/* Monochrome Bars */}
              <div className="flex-1 grid gap-2 sm:gap-3 items-end h-44" style={{ gridTemplateColumns: `repeat(${languageBars.length}, minmax(0, 1fr))` }}>
                {languageBars.map((bar, idx) => {
                  const heightPct = Math.max(8, Math.round((bar.percent / maxBarPercent) * 100));
                  const isTop = idx === 0;
                  return (
                    <div
                      key={bar.name}
                      className="flex flex-col items-center h-full justify-end group"
                      title={`${bar.name}: ${bar.percent}%`}
                    >
                      <span className="text-[10px] text-zinc-500 group-hover:text-zinc-200 tabular-nums mb-1 transition-colors">
                        {bar.percent}%
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-sm transition-all duration-300 ${
                            isTop
                              ? 'bg-zinc-200 group-hover:bg-white'
                              : 'bg-zinc-700/80 group-hover:bg-zinc-500'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-zinc-500 mt-2 truncate w-full text-center">
                        {bar.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {/* Right 1/3: Evidence & Report Coverage Card */}
        <Card className="p-5 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Verification Coverage</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Source citations and report activity
            </p>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-semibold text-white tabular-nums tracking-tight">
                {totalCitations}
              </span>
              <span className="text-xs text-zinc-500">citations</span>
            </div>
            <p className="text-xs text-zinc-500 mt-1 tabular-nums">
              {analyzedRepos} of {totalRepos} repositories analyzed
            </p>
          </div>

          {reportSparkline ? (
            <div className="pt-2">
              <svg viewBox="0 0 260 72" className="w-full h-20 overflow-visible" aria-label="Verified skills trend across generated reports">
                <line x1="0" y1="64" x2="260" y2="64" stroke="#222226" strokeWidth="1" />
                <polygon points={reportSparkline.area} fill="rgba(228, 228, 231, 0.08)" />
                <polyline
                  points={reportSparkline.polyline}
                  fill="none"
                  stroke="#E4E4E7"
                  strokeWidth="1.75"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </svg>
              <div className="text-[11px] text-zinc-500 mt-1 tabular-nums">
                Code-verified skills across {reportSparkline.count} persisted reports
              </div>
            </div>
          ) : (
            <div className="space-y-3 pt-2 border-t border-surface-border">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Repositories analyzed</span>
                  <span className="text-zinc-200 tabular-nums font-medium">{analyzedPct}%</span>
                </div>
                <ProgressBar value={analyzedPct} color="cyan" height="sm" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Active repo skills</span>
                  <span className="text-zinc-200 tabular-nums font-medium">
                    {isLoadingDetails ? '...' : activeSkills.length}
                  </span>
                </div>
                <ProgressBar
                  value={Math.min(100, activeSkills.length * 20)}
                  color="emerald"
                  height="sm"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Public reports</span>
                  <span className="text-zinc-200 tabular-nums font-medium">
                    {publicReportsCount} / {reports.length}
                  </span>
                </div>
                <ProgressBar
                  value={reports.length > 0 ? Math.round((publicReportsCount / reports.length) * 100) : 0}
                  color="cyan"
                  height="sm"
                />
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Main Data Table: Repository Activity & Analysis History (Windframe Table Style) */}
      <Card className="p-0 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-surface-border flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Repository Activity &amp; Analysis History</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Connected GitHub repositories with live analysis status and metadata
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-none">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={repoSearch}
                onChange={(e) => setRepoSearch(e.target.value)}
                placeholder="Filter repositories..."
                className="w-full sm:w-48 pl-8 pr-3 py-1.5 bg-obsidian-950 border border-surface-border rounded-md text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-surface-border-light"
              />
            </div>
            <div className="flex items-center bg-obsidian-950 border border-surface-border rounded-md p-0.5 text-xs">
              {(['all', 'completed', 'pending'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded transition-colors capitalize ${
                    statusFilter === st
                      ? 'bg-surface-elevated text-white font-medium'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {st === 'completed' ? 'Analyzed' : st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {repositories.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No Repositories Imported Yet"
              description="Connect a public GitHub repository to run static analysis, extract line-level code evidence, and generate proof reports."
              actionLabel="Import First Repository"
              onAction={() => {
                setImportError(null);
                setIsImportModalOpen(true);
              }}
            />
          </div>
        ) : filteredRepos.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-400">
            No repositories match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-surface-border text-[11px] font-medium uppercase tracking-wider text-zinc-500 bg-surface-base/60">
                <tr>
                  <th className="py-3 px-5">Repository</th>
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4 text-right">Stars</th>
                  <th className="py-3 px-4 text-right">Forks</th>
                  <th className="py-3 px-4">Last Analyzed</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {filteredRepos.slice(0, 10).map((repo) => {
                  const isAnalyzed = repo.analysisStatus === 'completed';
                  return (
                    <tr
                      key={repo._id}
                      onClick={() => {
                        selectRepository(repo._id);
                        navigate(`/repositories/${repo._id}/analysis`);
                      }}
                      className="hover:bg-surface-elevated/50 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-md bg-surface-elevated border border-surface-border flex items-center justify-center text-zinc-300 shrink-0">
                            <FolderGit2 className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-zinc-100 truncate font-mono text-[12px]">
                              {repo.fullName}
                            </div>
                            <div className="text-[11px] text-zinc-500 truncate">
                              {repo.owner} · {repo.defaultBranch || 'main'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant="neutral" size="sm">
                          {repo.primaryLanguage || 'Unknown'}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right text-zinc-300 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Star className="w-3 h-3 text-zinc-500" />
                          {repo.starsCount}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right text-zinc-300 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <GitFork className="w-3 h-3 text-zinc-500" />
                          {repo.forksCount}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-zinc-400 tabular-nums whitespace-nowrap">
                        {formatDate(repo.lastAnalyzedAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${
                            isAnalyzed
                              ? 'bg-proof-emerald/10 text-emerald-400 border-proof-emerald/20'
                              : 'bg-surface-elevated text-zinc-400 border-surface-border'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isAnalyzed ? 'bg-proof-emerald' : 'bg-zinc-500'
                            }`}
                          />
                          {isAnalyzed ? 'Analyzed' : repo.analysisStatus || 'Pending'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            selectRepository(repo._id);
                            navigate(`/repositories/${repo._id}/analysis`);
                          }}
                        >
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filteredRepos.length > 0 && (
          <div className="px-5 py-3 border-t border-surface-border flex items-center justify-between text-xs text-zinc-500">
            <span className="tabular-nums">
              Showing {Math.min(10, filteredRepos.length)} of {filteredRepos.length} repositories
            </span>
            <NavLink to="/repositories" className="text-zinc-300 hover:text-white inline-flex items-center gap-1">
              View all repositories <ChevronRight className="w-3.5 h-3.5" />
            </NavLink>
          </div>
        )}
      </Card>

      {/* Bottom Grid: Active Repo Skills & Generated Proof Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Active Repo Skills (Preserves Fix 6 sync & loading state) */}
        <Card className="p-5 flex flex-col space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">Active Repo Skills</h2>
              <p className="text-[11px] text-zinc-500 truncate mt-0.5 font-mono">
                {activeRepo ? `From ${activeRepo.fullName}` : 'No repository selected'}
              </p>
            </div>
            <NavLink to="/skills" className="text-xs text-zinc-400 hover:text-white shrink-0">
              View all
            </NavLink>
          </div>

          {isLoadingDetails ? (
            <div className="py-8 text-center text-xs text-zinc-400">
              Loading verified skills{activeRepo ? ` for ${activeRepo.fullName}` : ''}...
            </div>
          ) : activeSkills.length === 0 ? (
            <div className="py-6 text-center space-y-3 border border-dashed border-surface-border rounded-md bg-obsidian-950/40 px-4">
              <p className="text-xs text-zinc-400">
                No verified skills recorded yet for {activeRepo ? activeRepo.fullName : 'the active repository'}.
              </p>
              <NavLink to={activeRepo ? `/repositories/${activeRepo._id}/analysis` : '/repositories'}>
                <Button variant="outline" size="sm">
                  {activeRepo ? 'Open Code Intelligence' : 'Import Repository'}
                </Button>
              </NavLink>
            </div>
          ) : (
            <div className="space-y-3">
              {activeSkills.slice(0, 4).map((skill) => (
                <div
                  key={skill._id}
                  className="p-3 rounded-md bg-obsidian-950/60 border border-surface-border space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-100 truncate">
                      {skill.skillName}
                    </span>
                    <span className="text-[11px] text-zinc-300 tabular-nums font-medium shrink-0">
                      {Math.round(skill.confidenceScore * 100)}%
                    </span>
                  </div>
                  <ProgressBar value={skill.confidenceScore * 100} color="emerald" height="sm" />
                  <div className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span className="capitalize">{skill.category}</span>
                    <span className="font-mono text-zinc-400 truncate max-w-[160px]">
                      {skill.evidenceList?.[0]?.filePath || 'manifest'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Generated Proof Reports */}
        <Card className="lg:col-span-2 p-0 overflow-hidden flex flex-col">
          <div className="p-5 border-b border-surface-border flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">Recent Proof Reports</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Evidence-backed verification artifacts ({reports.length})
              </p>
            </div>
            <NavLink to="/reports" className="text-xs text-zinc-400 hover:text-white shrink-0">
              Manage reports
            </NavLink>
          </div>

          {reports.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-400 flex-1 flex flex-col items-center justify-center gap-3">
              <p>No Developer Proof Reports generated yet.</p>
              <NavLink to="/reports">
                <Button variant="outline" size="sm">
                  Go to Reports
                </Button>
              </NavLink>
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-surface-border text-[11px] font-medium uppercase tracking-wider text-zinc-500 bg-surface-base/60">
                  <tr>
                    <th className="py-3 px-5">Repository</th>
                    <th className="py-3 px-4 text-right">Verified</th>
                    <th className="py-3 px-4 text-right">Manifest</th>
                    <th className="py-3 px-4">Visibility</th>
                    <th className="py-3 px-4">Generated</th>
                    <th className="py-3 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {reports.slice(0, 6).map((report) => (
                    <tr key={report._id} className="hover:bg-surface-elevated/50 transition-colors">
                      <td className="py-3 px-5">
                        <div className="font-medium text-zinc-100 font-mono text-[12px]">
                          {report.repositoryDetails?.fullName || 'Repository'}
                        </div>
                        <div className="text-[11px] text-zinc-500 font-mono truncate max-w-[200px]">
                          {report._id}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right text-zinc-200 tabular-nums">
                        {report.verificationCategories?.codeVerified?.length ?? 0}
                      </td>
                      <td className="py-3 px-4 text-right text-zinc-400 tabular-nums">
                        {report.verificationCategories?.manifestDetected?.length ?? 0}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={report.isPublic ? 'emerald' : 'neutral'} size="sm">
                          {report.isPublic ? 'Public' : 'Private'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-zinc-400 tabular-nums whitespace-nowrap">
                        {formatDate(report.generatedAt || report.createdAt)}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <NavLink to={`/reports/${report._id}`}>
                          <Button size="sm" variant="ghost" icon={<ExternalLink className="w-3 h-3" />}>
                            View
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

      {/* Import GitHub Repository Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="Import Public GitHub Repository"
      >
        <form onSubmit={handleImportSubmit} className="space-y-4">
          <p className="text-xs text-zinc-400 leading-relaxed">
            Enter a public GitHub repository path or URL. Metadata, languages, and source files are fetched read-only via the GitHub REST API.
          </p>
          <Input
            label="Repository Name or URL"
            placeholder="e.g. expressjs/express or https://github.com/owner/repo"
            value={importInput}
            onChange={(e) => {
              setImportInput(e.target.value);
              if (importError) setImportError(null);
            }}
            required
            autoFocus
          />
          {importError && (
            <div className="p-3 rounded-md bg-proof-rose/10 border border-proof-rose/25 flex items-start gap-2 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-proof-rose" />
              <span>{importError}</span>
            </div>
          )}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-surface-border">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsImportModalOpen(false)}
              disabled={importing || isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              isLoading={importing || isLoading}
              icon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              {importing ? 'Importing...' : 'Import Repository'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
