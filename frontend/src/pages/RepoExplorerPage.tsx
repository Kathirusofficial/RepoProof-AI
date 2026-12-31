import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderGit2,
  Search,
  Plus,
  Star,
  GitFork,
  ExternalLink,
  FileSearch,
  ArrowRight,
  AlertCircle,
  Trash2,
  LayoutGrid,
  List,
  Layers,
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
    reposError,
    importRepository,
    deleteRepository,
    selectRepository,
    triggerAnalysis,
    isAnalyzing,
  } = useRepo();

  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newRepoInput, setNewRepoInput] = useState('');
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [analyzingRepoId, setAnalyzingRepoId] = useState<string | null>(null);
  const [deletingRepoId, setDeletingRepoId] = useState<string | null>(null);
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
      navigate(`/repositories/${imported._id}/analysis`);
    } catch (err: any) {
      setError(err.message || 'Failed to import repository');
    } finally {
      setImporting(false);
    }
  };

  const handleRunAnalysis = async (repoId: string) => {
    setPageError(null);
    setAnalyzingRepoId(repoId);
    try {
      await triggerAnalysis(repoId);
      await selectRepository(repoId);
      navigate(`/repositories/${repoId}/analysis`);
    } catch (err: any) {
      setPageError(err.message || 'Static analysis failed');
    } finally {
      setAnalyzingRepoId(null);
    }
  };

  const handleDelete = async (repoId: string, fullName: string) => {
    if (!window.confirm(`Remove "${fullName}" and its associated analyses/skills?`)) {
      return;
    }
    setPageError(null);
    setDeletingRepoId(repoId);
    try {
      await deleteRepository(repoId);
    } catch (err: any) {
      setPageError(err.message || 'Failed to delete repository');
    } finally {
      setDeletingRepoId(null);
    }
  };

  const languages = [
    'all',
    ...Array.from(new Set(repositories.map((r) => r.primaryLanguage).filter(Boolean))),
  ];

  const filteredRepos = repositories.filter((repo) => {
    const matchesSearch =
      repo.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (repo.description && repo.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesLang =
      selectedLanguage === 'all' || repo.primaryLanguage === selectedLanguage;
    return matchesSearch && matchesLang;
  });

  const formatDate = (value?: string) => {
    if (!value) return 'Never';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return 'Never';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-zinc-500">Overview / Repositories</div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Repositories
          </h1>
          <p className="text-sm text-zinc-400">
            Connect public GitHub repositories, inspect directory structure, and run static code intelligence scans.
          </p>
        </div>

        <Button
          onClick={() => {
            setError(null);
            setIsModalOpen(true);
          }}
          icon={<Plus className="w-3.5 h-3.5" />}
          size="sm"
          variant="primary"
        >
          Connect GitHub Repository
        </Button>
      </div>

      {(reposError || pageError) && (
        <div className="p-3 rounded-lg bg-proof-rose/10 border border-proof-rose/25 flex items-start gap-2 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-proof-rose" />
          <span>{pageError || reposError}</span>
        </div>
      )}

      {/* Search, Language Filter & View Toggle */}
      <Card className="p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 min-w-0">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search repositories by name or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-obsidian-950 border border-surface-border rounded-md text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-surface-border-light transition-colors"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {languages.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setSelectedLanguage(lang)}
                className={`px-2.5 py-1 rounded-md text-xs transition-colors capitalize shrink-0 ${
                  selectedLanguage === lang
                    ? 'bg-zinc-100 text-zinc-950 font-medium'
                    : 'bg-surface-elevated text-zinc-400 hover:text-zinc-100 hover:bg-surface-hover'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        {/* View Toggle */}
        <div className="flex items-center bg-obsidian-950 border border-surface-border rounded-md p-0.5 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded transition-colors ${
              viewMode === 'table' ? 'bg-surface-elevated text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            aria-label="Table view"
            title="Table view"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded transition-colors ${
              viewMode === 'grid' ? 'bg-surface-elevated text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            aria-label="Card view"
            title="Card view"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
        </div>
      </Card>

      {/* Content */}
      {filteredRepos.length === 0 ? (
        <EmptyState
          title={repositories.length === 0 ? 'No Repositories Connected Yet' : 'No Matching Repositories'}
          description={
            repositories.length === 0
              ? 'Connect a public GitHub repository to begin static intelligence analysis and code-grounded skill verification.'
              : 'No repositories match your current search or language filter.'
          }
          actionLabel="Connect GitHub Repository"
          onAction={() => {
            setError(null);
            setIsModalOpen(true);
          }}
        />
      ) : viewMode === 'table' ? (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-surface-border text-[11px] font-medium uppercase tracking-wider text-zinc-500 bg-surface-base/60">
                <tr>
                  <th className="py-3 px-4">Repository</th>
                  <th className="py-3 px-3">Language</th>
                  <th className="py-3 px-3">Branch</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Stats</th>
                  <th className="py-3 px-3 whitespace-nowrap">Last Analyzed</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {filteredRepos.map((repo) => {
                  const isCurrentlyAnalyzing = isAnalyzing && analyzingRepoId === repo._id;
                  const hasAnalysis = repo.analysisStatus === 'completed';

                  return (
                    <tr key={repo._id} className="hover:bg-surface-elevated/40 transition-colors">
                      <td className="py-3.5 px-4 max-w-[260px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-md bg-surface-elevated border border-surface-border flex items-center justify-center text-zinc-300 shrink-0">
                            <FolderGit2 className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-zinc-100 font-mono text-[12px] truncate">
                              {repo.fullName}
                            </div>
                            <div className="text-[11px] text-zinc-500 truncate">
                              {repo.description || repo.owner}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <Badge variant="neutral" size="sm">
                          {repo.primaryLanguage || 'Unknown'}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[11px] text-zinc-400 whitespace-nowrap">
                        {repo.defaultBranch}
                      </td>
                      <td className="py-3.5 px-3 text-right text-zinc-300 tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center justify-end gap-2.5 text-[11px]">
                          <span className="inline-flex items-center gap-1" title="Stars">
                            <Star className="w-3 h-3 text-zinc-500" />
                            {repo.starsCount}
                          </span>
                          <span className="inline-flex items-center gap-1" title="Forks">
                            <GitFork className="w-3 h-3 text-zinc-500" />
                            {repo.forksCount}
                          </span>
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-zinc-400 tabular-nums whitespace-nowrap">
                        {formatDate(repo.lastAnalyzedAt)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${
                            hasAnalysis
                              ? 'bg-proof-emerald/10 text-emerald-400 border-proof-emerald/20'
                              : 'bg-surface-elevated text-zinc-400 border-surface-border'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              hasAnalysis ? 'bg-proof-emerald' : 'bg-zinc-500'
                            }`}
                          />
                          {hasAnalysis ? 'Analyzed' : 'Pending'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              selectRepository(repo._id);
                              navigate(`/repositories/${repo._id}/analysis`);
                            }}
                          >
                            Details
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            isLoading={isCurrentlyAnalyzing}
                            onClick={() => handleRunAnalysis(repo._id)}
                          >
                            {hasAnalysis ? 'Re-Analyze' : 'Analyze'}
                          </Button>
                          <a
                            href={repo.htmlUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-surface-elevated transition-colors shrink-0"
                            title="Open on GitHub"
                            aria-label={`Open ${repo.fullName} on GitHub`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDelete(repo._id, repo.fullName)}
                            disabled={deletingRepoId === repo._id}
                            className="p-1.5 rounded text-zinc-400 hover:text-rose-400 hover:bg-surface-elevated transition-colors disabled:opacity-50 shrink-0"
                            title="Delete Repository"
                            aria-label={`Delete ${repo.fullName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-surface-border text-xs text-zinc-500 tabular-nums">
            Showing {filteredRepos.length} of {repositories.length} connected repositories
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRepos.map((repo) => {
            const isCurrentlyAnalyzing = isAnalyzing && analyzingRepoId === repo._id;
            const hasAnalysis = repo.analysisStatus === 'completed';

            return (
              <Card
                key={repo._id}
                className="p-5 hover:border-surface-border-light transition-colors flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FolderGit2 className="w-4 h-4 text-zinc-400 shrink-0" />
                      <span className="font-medium text-white font-mono text-sm truncate">
                        {repo.fullName}
                      </span>
                    </div>
                    <Badge variant="neutral" size="sm">
                      {repo.primaryLanguage || 'Unknown'}
                    </Badge>
                  </div>

                  <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                    {repo.description || 'No description provided on GitHub.'}
                  </p>

                  <div className="flex items-center gap-2 text-xs pt-0.5 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                        hasAnalysis
                          ? 'bg-proof-emerald/10 text-emerald-400 border-proof-emerald/20'
                          : 'bg-surface-elevated text-zinc-400 border-surface-border'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          hasAnalysis ? 'bg-proof-emerald' : 'bg-zinc-500'
                        }`}
                      />
                      {hasAnalysis ? 'Analyzed' : 'Pending'}
                    </span>
                    <span className="text-zinc-600">&middot;</span>
                    <span className="text-zinc-400 font-mono text-[11px]">{repo.defaultBranch}</span>
                    <span className="text-zinc-600">&middot;</span>
                    <span className="text-zinc-500 text-[11px]">
                      Last scan: {formatDate(repo.lastAnalyzedAt)}
                    </span>
                  </div>

                  {repo.languages && repo.languages.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-1.5">
                      {repo.languages.slice(0, 4).map((l) => (
                        <span
                          key={l.name}
                          className="text-[11px] tabular-nums px-2 py-0.5 rounded bg-surface-elevated text-zinc-300 border border-surface-border"
                        >
                          {l.name} {l.percentage}%
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-surface-border flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-xs text-zinc-400 tabular-nums">
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-zinc-500" />
                      {repo.starsCount}
                    </span>
                    <span className="flex items-center gap-1">
                      <GitFork className="w-3.5 h-3.5 text-zinc-500" />
                      {repo.forksCount}
                    </span>
                    <a
                      href={repo.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-zinc-100 transition-colors p-1"
                      title="Open on GitHub"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDelete(repo._id, repo.fullName)}
                      disabled={deletingRepoId === repo._id}
                      className="hover:text-rose-400 transition-colors p-1 disabled:opacity-50"
                      title="Delete Repository"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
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
                      icon={<FileSearch className="w-3.5 h-3.5" />}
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
        title="Connect Public GitHub Repository"
      >
        <form onSubmit={handleImport} className="space-y-4">
          <div className="space-y-2 text-xs text-zinc-400 leading-relaxed">
            <p>
              Enter a public GitHub repository path or URL. Metadata, languages, and source files are fetched read-only via the GitHub REST API.
            </p>
            <div className="p-3 rounded-md bg-obsidian-950 border border-surface-border space-y-1 font-mono text-[11px] text-zinc-300">
              <div className="text-zinc-500 font-sans font-medium text-[10px] uppercase tracking-wider">Accepted formats</div>
              <div>&bull; owner/repo (e.g. expressjs/express)</div>
              <div>&bull; https://github.com/owner/repo</div>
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
            <div className="p-3 rounded-md bg-proof-rose/10 border border-proof-rose/25 flex items-start gap-2 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-proof-rose" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-surface-border">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsModalOpen(false)}
              disabled={importing}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              isLoading={importing}
              icon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              {importing ? 'Fetching from GitHub...' : 'Import Repository'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
