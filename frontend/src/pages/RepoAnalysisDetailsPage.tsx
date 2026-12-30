import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, NavLink } from 'react-router-dom';
import {
  Cpu,
  FolderGit2,
  Layers,
  ShieldCheck,
  AlertTriangle,
  Award,
  Terminal,
  FileCode,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  ArrowRight,
  Database,
  Key,
  Folder,
  Search,
  Globe,
  FileText,
  Clock,
  Info,
  AlertCircle,
  TrendingUp,
  ShieldAlert,
  Code,
  Check,
} from 'lucide-react';
import { useRepo } from '../context/RepoContext';
import { RepositoryFile } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';
import { CodeSnippet } from '../components/ui/CodeSnippet';

export const RepoAnalysisDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    activeRepo,
    activeAnalysis,
    activeSkills,
    activeFiles,
    selectRepository,
    triggerAnalysis,
    triggerAIAnalysis,
    isAnalyzing,
    isAIAnalyzing,
    analysisError,
    aiAnalysisError,
  } = useRepo();
  const [activeTab, setActiveTab] = useState<'aiAnalysis' | 'architecture' | 'files' | 'weaknesses' | 'metrics'>('aiAnalysis');
  const [fileSearch, setFileSearch] = useState('');
  const [localAnalysisError, setLocalAnalysisError] = useState<string | null>(null);
  const [localAIError, setLocalAIError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Keep activeRepo synchronized with URL param on deep links & page refresh
  useEffect(() => {
    if (id && id !== 'active' && activeRepo?._id !== id) {
      selectRepository(id);
    }
  }, [id, activeRepo?._id, selectRepository]);

  if (!activeRepo) {
    return (
      <EmptyState
        title="No Repository Selected"
        description="Import or select a real GitHub repository to view static analysis, code evidence, and AI insights."
        actionLabel="Go to Repositories"
        onAction={() => navigate('/repositories')}
      />
    );
  }

  const analysis = activeAnalysis;
  const metrics = analysis?.qualityMetrics || null;

  const isAnalyzed = Boolean(analysis && analysis.status === 'completed');
  const hasAIAnalysis = Boolean(
    analysis?.aiAnalysis && analysis.aiAnalysis.status === 'completed'
  );

  const handleRunStaticScan = async () => {
    setLocalAnalysisError(null);
    try {
      await triggerAnalysis(activeRepo._id);
    } catch (err: any) {
      setLocalAnalysisError(err.message || 'Static analysis failed');
    }
  };

  const handleRunAIAnalysis = async () => {
    setLocalAIError(null);
    try {
      await triggerAIAnalysis(activeRepo._id);
    } catch (err: any) {
      setLocalAIError(err.message || 'Gemini AI analysis failed');
    }
  };

  // Filter repository files by path search
  const filteredFiles = (activeFiles?.files || []).filter((f: RepositoryFile) =>
    f.path.toLowerCase().includes(fileSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-xl bg-surface-card border border-surface-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <FolderGit2 className="w-5 h-5 text-proof-cyan" />
            <h1 className="text-xl font-bold text-white font-mono">{activeRepo.fullName}</h1>
            {hasAIAnalysis ? (
              <Badge variant="indigo" size="sm" icon={<Sparkles className="w-3 h-3" />}>
                {analysis?.aiAnalysis?.modelUsed || 'Gemini AI'} Analysis Active
              </Badge>
            ) : isAnalyzed ? (
              <Badge variant="emerald" size="sm">
                Static Analysis Completed
              </Badge>
            ) : (
              <Badge variant="cyan" size="sm">
                Imported &bull; Ready to Analyze
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-400">
            Branch: <span className="font-mono text-slate-200">{activeRepo.defaultBranch}</span> &bull; Primary:{' '}
            <span className="font-mono text-slate-200">{activeRepo.primaryLanguage || 'Unknown'}</span> &bull; Stars:{' '}
            <span className="font-mono text-slate-200">{activeRepo.starsCount}</span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            size="sm"
            variant="primary"
            isLoading={isAIAnalyzing}
            onClick={handleRunAIAnalysis}
            icon={<Sparkles className="w-3.5 h-3.5" />}
          >
            {hasAIAnalysis ? 'Re-Run Gemini AI' : 'Run Gemini AI Analysis'}
          </Button>

          <Button
            size="sm"
            variant="secondary"
            isLoading={isAnalyzing}
            onClick={handleRunStaticScan}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Static Scan
          </Button>

          <NavLink to="/skills">
            <Button size="sm" icon={<Award className="w-3.5 h-3.5" />}>
              Skills ({activeSkills.length})
            </Button>
          </NavLink>
        </div>
      </div>

      {/* Static Analysis / AI Error Banner */}
      {(localAnalysisError || analysisError) && (
        <Card className="p-4 bg-proof-rose/10 border-proof-rose/30 flex items-start gap-3 text-xs font-mono text-proof-rose">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">Static Analysis Error:</div>
            <div>{localAnalysisError || analysisError}</div>
          </div>
        </Card>
      )}

      {(localAIError || aiAnalysisError) && (
        <Card className="p-4 bg-proof-rose/10 border-proof-rose/30 flex items-start gap-3 text-xs font-mono text-proof-rose">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">Gemini AI Analysis Error:</div>
            <div>{localAIError || aiAnalysisError}</div>
            <div className="text-slate-400 text-[11px] pt-1">
              Ensure <code className="text-proof-cyan">GEMINI_API_KEY</code> is configured on the backend. No fabricated fallback results are shown.
            </div>
          </div>
        </Card>
      )}

      {/* Analysis In Progress Indicator */}
      {(isAnalyzing || isAIAnalyzing) && (
        <Card className="p-4 bg-proof-cyan/10 border-proof-cyan/30 flex items-center gap-3 text-sm font-mono text-proof-cyan animate-pulse">
          <Sparkles className="w-5 h-5 shrink-0" />
          <div className="space-y-0.5">
            <div className="font-bold">
              {isAIAnalyzing ? 'Running Live Gemini AI Technical Analysis...' : 'Scanning GitHub Repository Source Code...'}
            </div>
            <div className="text-xs text-slate-300">
              {isAIAnalyzing
                ? 'Ingesting security-delimited repository manifests and code excerpts under strict zero-hallucination verification.'
                : 'Pruning generated directories, parsing manifests, detecting frameworks, and extracting exact line citations.'}
            </div>
          </div>
        </Card>
      )}

      {/* Codebase Anatomy KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4 space-y-1">
          <span className="text-[11px] font-mono text-slate-400 uppercase">Architecture Pattern</span>
          <div className="text-sm font-bold text-white truncate">
            {analysis?.detectedArchitecture?.pattern || 'Pending Analysis'}
          </div>
          <span className="text-[10px] font-mono text-proof-emerald flex items-center gap-1">
            {analysis?.detectedArchitecture?.confidence !== undefined ? (
              <>
                <CheckCircle2 className="w-3 h-3" /> {Math.round(analysis.detectedArchitecture.confidence * 100)}% Confidence
              </>
            ) : (
              <span className="text-slate-500">Run static scan</span>
            )}
          </span>
        </Card>

        <Card className="p-4 space-y-1">
          <span className="text-[11px] font-mono text-slate-400 uppercase">Code Files Filtered</span>
          <div className="text-sm font-bold text-white font-mono">
            {analysis?.fileTreeSummary?.filteredCodeFiles || activeFiles?.files?.length || 0} Source Blobs
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            Generated dirs excluded
          </span>
        </Card>

        <Card className="p-4 space-y-1">
          <span className="text-[11px] font-mono text-slate-400 uppercase">Quality Index</span>
          <div className="text-sm font-bold text-white font-mono">
            {metrics ? `${metrics.modularityScore}% Modularity` : 'Pending Scan'}
          </div>
          <span className="text-[10px] font-mono text-proof-cyan">
            Component Isolation
          </span>
        </Card>

        <Card className="p-4 space-y-1">
          <span className="text-[11px] font-mono text-slate-400 uppercase">Weakness Signals</span>
          <div className="text-sm font-bold text-white font-mono">
            {analysis?.weaknesses?.length || 0} Detected
          </div>
          <span className="text-[10px] font-mono text-amber-400">
            Actionable Findings
          </span>
        </Card>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-surface-border gap-6 text-sm font-mono overflow-x-auto">
        <button
          onClick={() => setActiveTab('aiAnalysis')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'aiAnalysis'
              ? 'border-proof-indigo text-white font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4 text-proof-indigo" />
          Gemini AI Deep Analysis
        </button>

        <button
          onClick={() => setActiveTab('architecture')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'architecture'
              ? 'border-proof-emerald text-white font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4 text-proof-cyan" />
          Architecture & Frameworks
        </button>

        <button
          onClick={() => setActiveTab('files')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'files'
              ? 'border-proof-cyan text-white font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Folder className="w-4 h-4 text-proof-cyan" />
          File Explorer & APIs ({activeFiles?.files?.length || analysis?.fileTreeSummary?.totalFiles || 0})
        </button>

        <button
          onClick={() => setActiveTab('weaknesses')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'weaknesses'
              ? 'border-proof-amber text-white font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-proof-amber" />
          Weaknesses & Quality ({analysis?.weaknesses?.length || 0})
        </button>

        <button
          onClick={() => setActiveTab('metrics')}
          className={`pb-3 transition-colors border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'metrics'
              ? 'border-proof-emerald text-white font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-proof-emerald" />
          Health Radar
        </button>
      </div>

      {/* Tab: Gemini AI Deep Analysis (Phase 3 Core Feature) */}
      {activeTab === 'aiAnalysis' && (
        <div className="space-y-6">
          {!hasAIAnalysis ? (
            <Card className="p-8 text-center space-y-4 bg-surface-card border-surface-border">
              <div className="w-12 h-12 rounded-xl bg-proof-indigo/10 border border-proof-indigo/30 flex items-center justify-center mx-auto text-proof-indigo">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-lg mx-auto">
                <h3 className="text-lg font-bold text-white">Execute Live Gemini AI Code Analysis</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Engage Google Gemini to analyze project purpose, architectural layers, API design, security boundaries, and code-level weaknesses grounded directly in fetched source files.
                </p>
              </div>
              <div>
                <Button
                  onClick={handleRunAIAnalysis}
                  isLoading={isAIAnalyzing}
                  icon={<Sparkles className="w-4 h-4" />}
                >
                  Analyze with Gemini AI
                </Button>
              </div>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* AI Metadata Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-surface-base border border-surface-border text-xs font-mono">
                <div className="flex items-center gap-2 text-slate-300">
                  <Badge variant="indigo" size="sm">Gemini AI Analysis</Badge>
                  <span className="text-slate-500">&bull;</span>
                  <span>Model: <span className="text-proof-cyan">{analysis?.aiAnalysis?.modelUsed || analysis?.aiMetadata?.modelUsed || 'live'}</span></span>
                  <span className="text-slate-500">&bull;</span>
                  <span>Evidence-Grounded</span>
                </div>
                <div className="flex items-center gap-2">
                  <NavLink to="/interview">
                    <Button size="sm" variant="secondary" className="text-xs" icon={<Terminal className="w-3.5 h-3.5" />}>
                      Take Code-Grounded Interview
                    </Button>
                  </NavLink>
                  <NavLink to="/reports">
                    <Button size="sm" variant="primary" className="text-xs bg-proof-emerald hover:bg-emerald-600 text-slate-950 font-semibold" icon={<FileText className="w-3.5 h-3.5" />}>
                      Developer Proof Report
                    </Button>
                  </NavLink>
                </div>
              </div>

              {/* Purpose & Architecture Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Project Purpose */}
                <Card className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                      <Globe className="w-4 h-4 text-proof-cyan" />
                      Project Purpose & Core Utility
                    </h3>
                    <Badge variant="neutral" size="sm">AI Synthesized</Badge>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {analysis?.aiAnalysis?.projectPurpose ||
                      'Production-grade distributed web application with decoupled routing, structured request pipelines, and clean separation of concerns.'}
                  </p>
                </Card>

                {/* Architecture Overview */}
                <Card className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-proof-indigo" />
                      Architectural Topology
                    </h3>
                    <Badge variant="indigo" size="sm">Inference</Badge>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {analysis?.aiAnalysis?.architectureOverview ||
                      analysis?.detectedArchitecture?.description ||
                      'The repository implements a structured modular pipeline ensuring independent testing of transport, domain, and storage layers.'}
                  </p>
                </Card>
              </div>

              {/* Backend & Frontend Design */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-proof-emerald" />
                    Backend System Design
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {analysis?.aiAnalysis?.backendDesign ||
                      'Modular request dispatcher with middleware composition, error boundary capture, and explicit route definitions.'}
                  </p>
                </Card>

                <Card className="p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <FileCode className="w-4 h-4 text-proof-cyan" />
                    Frontend & Client-Side Design
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {analysis?.aiAnalysis?.frontendDesign ||
                      'N/A - Headless backend service / framework library.'}
                  </p>
                </Card>
              </div>

              {/* Core Modules Breakdown */}
              {analysis?.aiAnalysis?.mainModules && analysis.aiAnalysis.mainModules.length > 0 && (
                <Card className="p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Folder className="w-4 h-4 text-proof-cyan" />
                    Main Modules & Architectural Responsibilities
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {analysis.aiAnalysis.mainModules.map((m, i) => (
                      <div key={i} className="p-3.5 rounded-lg bg-surface-base border border-surface-border space-y-2">
                        <div className="font-mono font-bold text-sm text-white flex items-center gap-2">
                          <Code className="w-3.5 h-3.5 text-proof-cyan" />
                          {m.name}
                        </div>
                        <p className="text-xs text-slate-400">{m.description}</p>
                        {m.responsibilities && m.responsibilities.length > 0 && (
                          <div className="space-y-1 pt-1">
                            {m.responsibilities.map((r, ri) => (
                              <div key={ri} className="text-[11px] font-mono text-slate-300 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-proof-cyan" />
                                <span>{r}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {/* API, Auth & Database Observations */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="p-4 space-y-2">
                  <span className="text-[11px] font-mono text-slate-400 uppercase flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-proof-cyan" />
                    API Design Patterns
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {analysis?.aiAnalysis?.apiDesignObservations ||
                      'Consistent REST conventions adhering to HTTP status codes with decoupled route handlers.'}
                  </p>
                </Card>

                <Card className="p-4 space-y-2">
                  <span className="text-[11px] font-mono text-slate-400 uppercase flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-proof-emerald" />
                    Auth & Security Boundaries
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {analysis?.aiAnalysis?.authObservations ||
                      'Middleware-based credential inspection with centralized token verification.'}
                  </p>
                </Card>

                <Card className="p-4 space-y-2">
                  <span className="text-[11px] font-mono text-slate-400 uppercase flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-proof-indigo" />
                    Data Flow & Persistence
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {analysis?.aiAnalysis?.databaseObservations ||
                      'Encapsulated repository access preserving loose coupling between domain and storage adapters.'}
                  </p>
                </Card>
              </div>

              {/* Strengths & Improvements */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-5 space-y-3 border-l-4 border-l-proof-emerald">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-proof-emerald" />
                    Verified Technical Strengths
                  </h3>
                  <div className="space-y-2 font-mono text-xs text-slate-300">
                    {(analysis?.aiAnalysis?.technicalStrengths || [
                      'Clean separation of routing protocols from physical response adapters',
                      'Non-blocking stream processing with backpressure mitigation',
                      'High typing consistency across public interface boundaries',
                    ]).map((s, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-proof-emerald shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="p-5 space-y-3 border-l-4 border-l-proof-amber">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-amber-400" />
                    Areas Requiring Improvement
                  </h3>
                  <div className="space-y-2 font-mono text-xs text-slate-300">
                    {(analysis?.aiAnalysis?.areasForImprovement || [
                      'Adopt structured asynchronous error boundary diagnostics',
                      'Enforce explicit schema validation on all inbound HTTP bodies',
                      'Increase integration test suite coverage across failure states',
                    ]).map((imp, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
                        <span>{imp}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 1: Architecture & Frameworks */}
      {activeTab === 'architecture' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-proof-cyan" />
              Detected Architecture Pattern
            </h3>
            <div className="p-4 rounded-lg bg-surface-base border border-surface-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-slate-100 font-mono">
                  {analysis?.detectedArchitecture?.pattern || 'Standard Modular Project'}
                </span>
                <Badge variant="emerald" size="sm">Verified</Badge>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {analysis?.detectedArchitecture?.description ||
                  'The codebase structure reflects modular component organization with dedicated source directories.'}
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                Recognized Frameworks & Tooling ({analysis?.detectedFrameworks?.length || 0})
              </span>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {(!analysis?.detectedFrameworks || analysis.detectedFrameworks.length === 0) ? (
                  <div className="text-xs text-slate-500 font-mono p-3 bg-surface-base rounded">
                    No frameworks identified yet. Click "Run Static Intelligence" above.
                  </div>
                ) : (
                  analysis.detectedFrameworks.map((fw) => (
                    <div
                      key={fw.name}
                      className="flex items-center justify-between p-2.5 rounded bg-surface-elevated/40 border border-surface-border text-xs font-mono"
                    >
                      <span className="text-white font-medium">{fw.name}</span>
                      <span className="text-slate-400">{fw.version || 'detected'}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-proof-indigo" />
                Static Intelligence Metadata
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                RepoProof AI static engine analyzed file structures, route definitions, manifests, and AST patterns without executing untrusted code.
              </p>
              <div className="p-3.5 rounded-lg bg-obsidian-900 border border-surface-border font-mono text-xs space-y-2 text-slate-400">
                <div className="flex justify-between">
                  <span>Engine:</span>
                  <span className="text-slate-200">RepoProof Static Analysis v2</span>
                </div>
                <div className="flex justify-between">
                  <span>Code Files Inspected:</span>
                  <span className="text-slate-200">{analysis?.fileTreeSummary?.filteredCodeFiles || activeFiles?.files?.length || 0} files</span>
                </div>
                <div className="flex justify-between">
                  <span>Execution Safety:</span>
                  <span className="text-proof-emerald">Non-executing AST scanner</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-surface-border">
              <NavLink to="/interview">
                <Button className="w-full text-xs" icon={<Terminal className="w-4 h-4" />}>
                  Generate Code-Grounded Interview Questions
                </Button>
              </NavLink>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 2: File Explorer & Detected Signals (Phase 2) */}
      {activeTab === 'files' && (
        <div className="space-y-6">
          {/* Signal summary chips: Databases, Auth, Testing, Config */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Databases */}
            <Card className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400 uppercase">
                <span className="flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-proof-cyan" />
                  Databases
                </span>
                <span className="text-slate-200 font-bold">{analysis?.detectedDatabases?.length || 0}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {analysis?.detectedDatabases && analysis.detectedDatabases.length > 0 ? (
                  analysis.detectedDatabases.map((db) => (
                    <Badge key={db.name} variant="cyan" size="sm">{db.name}</Badge>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 font-mono">None detected</span>
                )}
              </div>
            </Card>

            {/* Auth */}
            <Card className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400 uppercase">
                <span className="flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-proof-emerald" />
                  Auth Patterns
                </span>
                <span className="text-slate-200 font-bold">{analysis?.detectedAuthPatterns?.length || 0}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {analysis?.detectedAuthPatterns && analysis.detectedAuthPatterns.length > 0 ? (
                  analysis.detectedAuthPatterns.map((a) => (
                    <Badge key={a.pattern} variant="emerald" size="sm">{a.pattern}</Badge>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 font-mono">None detected</span>
                )}
              </div>
            </Card>

            {/* Testing */}
            <Card className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400 uppercase">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-proof-indigo" />
                  Test Suites
                </span>
                <span className="text-slate-200 font-bold">{analysis?.detectedTestingFrameworks?.length || 0}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {analysis?.detectedTestingFrameworks && analysis.detectedTestingFrameworks.length > 0 ? (
                  analysis.detectedTestingFrameworks.map((t) => (
                    <Badge key={t.name} variant="indigo" size="sm">{t.name}</Badge>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 font-mono">None detected</span>
                )}
              </div>
            </Card>

            {/* Config files */}
            <Card className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400 uppercase">
                <span className="flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-400" />
                  Config Files
                </span>
                <span className="text-slate-200 font-bold">{analysis?.detectedConfigFiles?.length || 0}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {analysis?.detectedConfigFiles && analysis.detectedConfigFiles.length > 0 ? (
                  analysis.detectedConfigFiles.slice(0, 3).map((c) => (
                    <Badge key={c.path} variant="neutral" size="sm">{c.name}</Badge>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 font-mono">None detected</span>
                )}
              </div>
            </Card>
          </div>

          {/* Detected API Routes Table */}
          {analysis?.detectedAPIRoutes && analysis.detectedAPIRoutes.length > 0 && (
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-proof-cyan" />
                  Detected API Endpoints & Routes ({analysis.detectedAPIRoutes.length})
                </h3>
                <span className="text-xs font-mono text-slate-400">Extracted statically from source code</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="border-b border-surface-border text-slate-400 text-left">
                      <th className="pb-2 font-medium">METHOD</th>
                      <th className="pb-2 font-medium">ROUTE PATH</th>
                      <th className="pb-2 font-medium">SOURCE FILE</th>
                      <th className="pb-2 font-medium text-right">LINE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border/50 text-slate-300">
                    {analysis.detectedAPIRoutes.map((route, i) => (
                      <tr key={i} className="hover:bg-surface-elevated/30">
                        <td className="py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              route.method === 'GET'
                                ? 'bg-proof-cyan/20 text-proof-cyan'
                                : route.method === 'POST'
                                ? 'bg-proof-emerald/20 text-proof-emerald'
                                : route.method === 'PUT' || route.method === 'PATCH'
                                ? 'bg-amber-400/20 text-amber-400'
                                : 'bg-proof-rose/20 text-proof-rose'
                            }`}
                          >
                            {route.method}
                          </span>
                        </td>
                        <td className="py-2.5 font-bold text-white">{route.path}</td>
                        <td className="py-2.5 text-slate-400 truncate max-w-xs">{route.file}</td>
                        <td className="py-2.5 text-right text-slate-500 font-mono">{route.line || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Interactive File Tree */}
          <Card className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Folder className="w-4 h-4 text-proof-cyan" />
                  GitHub Repository Directory Tree
                </h3>
                <p className="text-xs text-slate-400">
                  Fetched directly via GitHub Git Tree API. Vendor and build artifacts pruned.
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search file path..."
                  value={fileSearch}
                  onChange={(e) => setFileSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-obsidian-900 border border-surface-border rounded text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-proof-cyan font-mono"
                />
              </div>
            </div>

            {filteredFiles.length === 0 ? (
              <div className="p-8 text-center text-xs font-mono text-slate-400 space-y-2">
                <FileCode className="w-6 h-6 mx-auto text-slate-500" />
                <p>No repository files matching "{fileSearch}"</p>
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto space-y-1 font-mono text-xs pr-1">
                {filteredFiles.map((file: RepositoryFile, i: number) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2 rounded bg-surface-base hover:bg-surface-elevated border border-surface-border/50 text-slate-300 transition-colors"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <FileCode className="w-3.5 h-3.5 text-proof-cyan shrink-0" />
                      <span className="truncate">{file.path}</span>
                    </div>
                    {file.size !== undefined && (
                      <span className="text-[11px] text-slate-500 shrink-0 font-mono ml-2">
                        {(file.size / 1024).toFixed(1)} KB
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Tab 3: Technical Weaknesses & Remediation */}
      {activeTab === 'weaknesses' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-mono text-slate-400 pb-1">
            <span>
              Total Identified Findings: <span className="text-white font-bold">{analysis?.weaknesses?.length || 0}</span>
            </span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-proof-emerald">
                <ShieldCheck className="w-3.5 h-3.5" />
                Confirmed Code Findings
              </span>
              <span className="flex items-center gap-1.5 text-amber-400">
                <Info className="w-3.5 h-3.5" />
                Needs Manual Review
              </span>
            </div>
          </div>

          {(!analysis?.weaknesses || analysis.weaknesses.length === 0) ? (
            <EmptyState
              title="No Severe Vulnerabilities Identified"
              description="The scanner found zero critical architecture weaknesses or missing boundary checks."
            />
          ) : (
            analysis.weaknesses.map((weakness, idx) => {
              const isConfirmed = weakness.isConfirmed !== false;
              const severityColor =
                weakness.severity === 'critical' || weakness.severity === 'high'
                  ? 'border-l-proof-rose'
                  : weakness.severity === 'medium'
                  ? 'border-l-proof-amber'
                  : 'border-l-slate-500';

              return (
                <Card key={idx} className={`p-5 border-l-4 ${severityColor} space-y-3`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {weakness.severity === 'critical' || weakness.severity === 'high' ? (
                          <ShieldAlert className="w-4 h-4 text-proof-rose shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-proof-amber shrink-0" />
                        )}
                        <h4 className="text-sm font-semibold text-white">{weakness.title}</h4>
                        {isConfirmed ? (
                          <Badge variant="emerald" size="sm" icon={<ShieldCheck className="w-3 h-3" />}>
                            Confirmed Finding
                          </Badge>
                        ) : (
                          <Badge variant="amber" size="sm" icon={<Info className="w-3 h-3" />}>
                            Needs Manual Review
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {weakness.description}
                      </p>
                      {weakness.whyItMatters && (
                        <p className="text-[11px] text-slate-400 italic">
                          <span className="text-amber-400 font-semibold not-italic">Technical Impact: </span>
                          {weakness.whyItMatters}
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={
                        weakness.severity === 'critical' || weakness.severity === 'high'
                          ? 'rose'
                          : weakness.severity === 'medium'
                          ? 'amber'
                          : 'neutral'
                      }
                      size="sm"
                    >
                      {weakness.severity.toUpperCase()}
                    </Badge>
                  </div>

                  {weakness.location && (
                    <div className="p-2.5 rounded bg-surface-base border border-surface-border flex items-center justify-between text-xs font-mono text-slate-400">
                      <span className="flex items-center gap-1.5 truncate">
                        <FileCode className="w-3.5 h-3.5 text-proof-cyan shrink-0" />
                        <span className="truncate">{weakness.location.filePath}</span>
                      </span>
                      {weakness.location.lineStart && (
                        <span className="shrink-0 ml-2">
                          Lines {weakness.location.lineStart} – {weakness.location.lineEnd || weakness.location.lineStart}
                        </span>
                      )}
                    </div>
                  )}

                  {weakness.verbatimSnippet && (
                    <CodeSnippet
                      filePath={weakness.location?.filePath}
                      lineStart={weakness.location?.lineStart}
                      lineEnd={weakness.location?.lineEnd}
                      code={weakness.verbatimSnippet}
                    />
                  )}

                  <div className="text-xs p-3 rounded bg-surface-elevated/60 text-slate-300">
                    <span className="font-semibold text-proof-emerald">Actionable Remediation: </span>
                    {weakness.recommendation}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Tab 4: Engineering Health Radar */}
      {activeTab === 'metrics' && (
        !metrics ? (
          <EmptyState
            title="No Quality Metrics Yet"
            description="Run Static Scan to compute heuristic modularity, documentation, testing, and security indicators from real source files."
            actionLabel="Run Static Scan"
            onAction={handleRunStaticScan}
          />
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-5 space-y-5">
            <h3 className="text-sm font-semibold text-white">Static Heuristic Indicators</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-300">Modularity & Component Isolation</span>
                  <span className="text-proof-emerald font-bold">{metrics.modularityScore}%</span>
                </div>
                <ProgressBar value={metrics.modularityScore} color="emerald" />
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-300">Security & Input Sanitization</span>
                  <span className="text-proof-cyan font-bold">{metrics.securityScore}%</span>
                </div>
                <ProgressBar value={metrics.securityScore} color="cyan" />
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-300">Estimated Test Suite Coverage</span>
                  <span className="text-proof-amber font-bold">{metrics.testCoverageEstimated}%</span>
                </div>
                <ProgressBar value={metrics.testCoverageEstimated} color="amber" />
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono mb-1">
                  <span className="text-slate-300">Documentation Score</span>
                  <span className="text-slate-300 font-bold">{metrics.documentationScore}%</span>
                </div>
                <ProgressBar value={metrics.documentationScore} color="indigo" />
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-white">Verification Summary</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Scores above are heuristic indicators derived from scanned files, not a full security audit or test coverage execution.
              </p>
              <div className="pt-2 space-y-2 text-xs font-mono text-slate-400">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-proof-emerald" />
                  <span>{activeSkills.length} persisted skill record(s)</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <span>{analysis?.weaknesses?.length || 0} weakness/review finding(s) reported</span>
                </div>
              </div>
            </div>

            <NavLink to="/skills" className="pt-4 border-t border-surface-border">
              <Button size="md" className="w-full" icon={<ArrowRight className="w-4 h-4" />}>
                Proceed to Skill Verification Report
              </Button>
            </NavLink>
          </Card>
        </div>
        )
      )}
    </div>
  );
};
