import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderGit2,
  Search,
  Plus,
  Star,
  GitFork,
  ExternalLink,
  ShieldCheck,
  Cpu,
  Sparkles,
  Filter,
  CheckCircle2,
  Clock,
  Layers,
  FileCode,
  AlertCircle,
} from 'lucide-react';
import { useRepo } from '../context/RepoContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/ui/EmptyState';

export const RepoExplorerPage: React.FC = () => {
  const {
    repositories,
    importRepository,
    selectRepository,
    triggerAnalysis,
    isAnalyzing,
  } = useRepo();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'live' | 'demo'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newRepoInput, setNewRepoInput] = useState('');
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analyzingRepoId, setAnalyzingRepoId] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRepoInput.trim()) return;
    setError(null);
    setImporting(true);

    try {
      const imported = await importRepository(newRepoInput.trim());
      setIsModalOpen(false);
      setNewRepoInput('');
      selectRepository(imported._id);
      navigate(`/repositories/${imported._id}/analysis`);
    } catch (err: any) {
      setError(err.message || 'Failed to import repository');
    } finally {
      setImporting(false);
    }
  };

  const handleRunAnalysis = async (repoId: string) => {
    setAnalyzingRepoId(repoId);
    try {
      await triggerAnalysis(repoId);
      selectRepository(repoId);
      navigate(`/repositories/${repoId}/analysis`);
    } catch (err: any) {
      setError(err.message || 'Analysis failed');
    } finally {
      setAnalyzingRepoId(null);
    }
  };

  const languages = ['all', ...Array.from(new Set(repositories.map((r) => r.primaryLanguage).filter(Boolean)))];

  const liveCount = repositories.filter((r) => !r.isDemo).length;
  const demoCount = repositories.filter((r) => r.isDemo).length;

  const filteredRepos = repositories.filter((repo) => {
    const matchesSearch =
      repo.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (repo.description && repo.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesLang =
      selectedLanguage === 'all' || repo.primaryLanguage === selectedLanguage;
    const matchesSource =
      sourceFilter === 'all' ||
      (sourceFilter === 'live' && !repo.isDemo) ||
      (sourceFilter === 'demo' && repo.isDemo);
    return matchesSearch && matchesLang && matchesSource;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <FolderGit2 className="w-6 h-6 text-proof-cyan" />
            GitHub Repository Explorer
          </h1>
          <p className="text-sm text-slate-400">
            Import live public GitHub repositories, inspect directory trees, and execute zero-hallucination code intelligence.
          </p>
        </div>

        <Button
          onClick={() => {
            setError(null);
            setIsModalOpen(true);
          }}
          icon={<Plus className="w-4 h-4" />}
          size="md"
        >
          Import Repository
        </Button>
      </div>

      {/* Filter and Source Tabs Bar */}
      <div className="space-y-3">
        {/* Source Filter Tabs */}
        <div className="flex items-center gap-2 border-b border-surface-border pb-2 text-xs font-mono">
          <button
            onClick={() => setSourceFilter('all')}
            className={`px-3 py-1.5 rounded-t-md transition-colors flex items-center gap-2 ${
              sourceFilter === 'all'
                ? 'bg-surface-elevated text-white font-bold border-b-2 border-proof-emerald'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All Repositories ({repositories.length})
          </button>
          <button
            onClick={() => setSourceFilter('live')}
            className={`px-3 py-1.5 rounded-t-md transition-colors flex items-center gap-2 ${
              sourceFilter === 'live'
                ? 'bg-surface-elevated text-proof-emerald font-bold border-b-2 border-proof-emerald'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-proof-emerald" />
            Live GitHub Repos ({liveCount})
          </button>
          <button
            onClick={() => setSourceFilter('demo')}
            className={`px-3 py-1.5 rounded-t-md transition-colors flex items-center gap-2 ${
              sourceFilter === 'demo'
                ? 'bg-surface-elevated text-amber-400 font-bold border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Demo Baseline ({demoCount})
          </button>
        </div>

        {/* Filter and Search Bar */}
        <Card className="p-4 bg-surface-card border-surface-border">
          <div className="flex flex-col md:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter repositories by name or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-obsidian-900 border border-surface-border rounded-md text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-proof-emerald font-mono transition-colors"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto">
              <Filter className="w-4 h-4 text-slate-500 shrink-0" />
              {languages.map((lang) => (
                <button
                  key={lang}
                  onClick={() => setSelectedLanguage(lang)}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors capitalize shrink-0 ${
                    selectedLanguage === lang
                      ? 'bg-proof-emerald text-obsidian-950 font-bold'
                      : 'bg-surface-elevated text-slate-300 hover:bg-surface-hover'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Repository Cards Grid */}
      {filteredRepos.length === 0 ? (
        <EmptyState
          title="No Matching Repositories"
          description={
            sourceFilter === 'live' && liveCount === 0
              ? 'No live GitHub repositories have been imported yet. Import any public repository from GitHub to begin.'
              : "We couldn't find any repositories matching your filter criteria. Try importing a new repository or clearing filters."
          }
          actionLabel="Import New Repository"
          onAction={() => setIsModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRepos.map((repo) => {
            const isCurrentlyAnalyzing = isAnalyzing && analyzingRepoId === repo._id;
            const hasAnalysis = repo.analysisStatus === 'completed' || repo.isDemo;

            return (
              <Card
                key={repo._id}
                className="p-5 bg-surface-card hover:border-slate-600 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FolderGit2 className="w-4 h-4 text-proof-cyan shrink-0" />
                      <span className="font-semibold text-white font-mono text-sm truncate">
                        {repo.fullName}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge variant="neutral" size="sm">
                        {repo.primaryLanguage || 'Code'}
                      </Badge>
                      {repo.isDemo ? (
                        <Badge variant="amber" size="sm">
                          Demo
                        </Badge>
                      ) : (
                        <Badge variant="emerald" size="sm">
                          Live GitHub
                        </Badge>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {repo.description || 'No description provided for this repository.'}
                  </p>

                  {/* Status Indicator */}
                  <div className="flex items-center gap-2 text-xs font-mono pt-1">
                    {hasAnalysis ? (
                      <span className="text-proof-emerald flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Intelligence Verified
                      </span>
                    ) : (
                      <span className="text-slate-400 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Not Yet Analyzed
                      </span>
                    )}
                    <span className="text-slate-600">&bull;</span>
                    <span className="text-slate-400">Branch: {repo.defaultBranch}</span>
                  </div>

                  {/* Tech Stack Distribution */}
                  {repo.languages && repo.languages.length > 0 && (
                    <div className="pt-2 flex flex-wrap gap-1.5">
                      {repo.languages.slice(0, 4).map((l) => (
                        <span
                          key={l.name}
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-elevated text-slate-300 border border-surface-border"
                        >
                          {l.name} {l.percentage}%
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Card Footer Actions */}
                <div className="pt-4 border-t border-surface-border flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-400" />
                      {repo.starsCount}
                    </span>
                    <span className="flex items-center gap-1">
                      <GitFork className="w-3.5 h-3.5 text-slate-400" />
                      {repo.forksCount}
                    </span>
                    <a
                      href={repo.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-slate-100 transition-colors p-1"
                      title="Open on GitHub"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        selectRepository(repo._id);
                        navigate(`/repositories/${repo._id}/analysis`);
                      }}
                      icon={<Layers className="w-3.5 h-3.5" />}
                    >
                      Inspect
                    </Button>

                    <Button
                      size="sm"
                      variant="primary"
                      isLoading={isCurrentlyAnalyzing}
                      onClick={() => handleRunAnalysis(repo._id)}
                      icon={<Sparkles className="w-3.5 h-3.5" />}
                    >
                      {hasAnalysis ? 'Re-Analyze' : 'Analyze'}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Import Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Import Public GitHub Repository"
      >
        <form onSubmit={handleImport} className="space-y-4">
          <div className="space-y-2 text-xs text-slate-400 leading-relaxed">
            <p>
              Enter a public GitHub repository path or URL. The static intelligence engine will validate the owner and name, fetch repository metadata, and inspect project architecture.
            </p>
            <div className="p-3 rounded-lg bg-surface-base border border-surface-border space-y-1 font-mono text-[11px] text-slate-300">
              <div className="text-slate-400 font-semibold uppercase">Accepted formats:</div>
              <div>&bull; <code className="text-proof-cyan">owner/repo</code> (e.g. <span className="text-proof-emerald">expressjs/express</span>)</div>
              <div>&bull; <code className="text-proof-cyan">https://github.com/owner/repo</code></div>
            </div>
          </div>

          <Input
            label="GitHub Repository Name or URL"
            placeholder="e.g. colinhacks/zod or https://github.com/expressjs/express"
            value={newRepoInput}
            onChange={(e) => {
              setNewRepoInput(e.target.value);
              if (error) setError(null);
            }}
            required
            autoFocus
          />

          {error && (
            <div className="p-3 rounded-lg bg-proof-rose/10 border border-proof-rose/30 flex items-start gap-2 text-xs font-mono text-proof-rose">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-border">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsModalOpen(false)}
              disabled={importing}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={importing}
              icon={<Sparkles className="w-4 h-4" />}
            >
              {importing ? 'Connecting to GitHub...' : 'Import & Inspect'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
