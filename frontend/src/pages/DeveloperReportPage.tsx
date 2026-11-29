import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FileText,
  Download,
  Share2,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Layers,
  AlertTriangle,
  Code2,
  Calendar,
  Eye,
  EyeOff,
  RefreshCw,
  FolderGit2,
  CheckCircle2,
  Info,
  Clock,
  Terminal,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react';
import { api } from '../services/api';
import { useRepo } from '../context/RepoContext';
import { useAuth } from '../context/AuthContext';
import { VerificationReport } from '../types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeSnippet } from '../components/ui/CodeSnippet';
import { Modal } from '../components/ui/Modal';

export const DeveloperReportPage: React.FC = () => {
  const { id: routeReportId } = useParams<{ id: string }>();
  const { activeRepo, repositories } = useRepo();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [report, setReport] = useState<VerificationReport | null>(null);
  const [reportHistory, setReportHistory] = useState<VerificationReport[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Sharing modal state
  const [shareModalOpen, setShareModalOpen] = useState<boolean>(false);
  const [isSharingUpdating, setIsSharingUpdating] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Active Category Tab
  const [activeCategoryTab, setActiveCategoryTab] = useState<
    'codeVerified' | 'manifestDetected' | 'aiInferred' | 'needsManualReview' | 'assessment' | 'interview'
  >('codeVerified');

  useEffect(() => {
    loadReports();
  }, [routeReportId, activeRepo]);

  const loadReports = async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (routeReportId) {
        // Fetch specific report by ID or Slug
        const res = await api.reports.getById(routeReportId);
        if (res.data?.data) {
          setReport(res.data.data);
        }
      } else if (activeRepo) {
        // Fetch reports for active repository
        const historyRes = await api.reports.list({ repositoryId: activeRepo._id });
        const list: VerificationReport[] = historyRes.data?.data || [];
        setReportHistory(list);

        if (list.length > 0) {
          setReport(list[0]);
        } else {
          setReport(null);
        }
      } else {
        // Fetch latest reports for user
        const listRes = await api.reports.list();
        const list: VerificationReport[] = listRes.data?.data || [];
        setReportHistory(list);
        if (list.length > 0) {
          setReport(list[0]);
        } else {
          setReport(null);
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load report');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!activeRepo) return;
    setIsGenerating(true);
    setError(null);
    try {
      const res = await api.reports.generate({ repositoryId: activeRepo._id });
      const newReport = res.data?.data;
      if (newReport) {
        setReport(newReport);
        setReportHistory((prev) => [newReport, ...prev]);
        navigate(`/reports/${newReport._id}`);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not generate report. Please ensure analysis is completed.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!report) return;
    setIsDownloadingPdf(true);
    try {
      const res = await api.reports.downloadPdf(report._id);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const repoName = report.repositoryDetails?.name || 'Developer';
      link.setAttribute('download', `RepoProof-${repoName}-Report.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert('Failed to download PDF. Please try again.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleToggleShare = async (isPublic: boolean) => {
    if (!report) return;
    setIsSharingUpdating(true);
    try {
      if (isPublic) {
        const res = await api.reports.enableShare(report._id);
        const shareData = res.data?.data;
        setReport((prev) => (prev ? { ...prev, isPublic: true, shareableToken: shareData.shareableToken } : null));
      } else {
        await api.reports.disableShare(report._id);
        setReport((prev) => (prev ? { ...prev, isPublic: false } : null));
      }
    } catch (err: any) {
      alert('Failed to update report share status');
    } finally {
      setIsSharingUpdating(false);
    }
  };

  const handleCopyShareLink = () => {
    if (!report?.shareableToken) return;
    const shareUrl = `${window.location.origin}/verify/${report.shareableToken}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // Render Loading State
  if (isLoading) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="h-28 rounded-xl bg-surface-card border border-surface-border animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-lg bg-surface-card border border-surface-border animate-pulse" />
          ))}
        </div>
        <div className="h-96 rounded-xl bg-surface-card border border-surface-border animate-pulse" />
      </div>
    );
  }

  // Render Empty State (No report yet)
  if (!report) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-proof-emerald/10 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald mx-auto shadow-glow">
          <FileText className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-2xl font-bold font-mono text-white">Developer Proof Report</h2>
          <p className="text-slate-400 mt-2 max-w-lg mx-auto text-sm">
            Generate an evidence-backed verification report summarizing concrete source-code skills,
            manifest dependencies, architectural analysis, and interview evaluations.
          </p>
        </div>

        {activeRepo ? (
          <div className="p-4 rounded-lg bg-surface-card border border-surface-border inline-block text-left text-xs font-mono text-slate-300">
            <span className="text-slate-500">Selected Repository:</span>{' '}
            <span className="text-proof-cyan font-bold">{activeRepo.fullName}</span>
          </div>
        ) : (
          <p className="text-amber-400 text-xs font-mono">
            Please select or import a repository to generate its Developer Proof Report.
          </p>
        )}

        <div>
          <Button
            variant="primary"
            onClick={handleGenerateReport}
            disabled={!activeRepo || isGenerating}
            className="px-6 py-3 text-sm font-mono"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Compiling Evidentiary Report...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Developer Proof Report
              </>
            )}
          </Button>
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-red-950/40 border border-red-500/30 text-red-300 text-xs font-mono max-w-md mx-auto">
            {error}
          </div>
        )}
      </div>
    );
  }

  const codeVerified = report.verificationCategories?.codeVerified || [];
  const manifestDetected = report.verificationCategories?.manifestDetected || [];
  const aiInferred = report.verificationCategories?.aiInferred || [];
  const needsManualReview = report.verificationCategories?.needsManualReview || [];
  const assess = report.assessment;
  const interview = report.assessment?.interviewPerformance;

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner / Breadcrumb & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-surface-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 mb-1">
            <span>RepoProof AI</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Developer Proof Report</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-300">{report.repositoryDetails?.name}</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold font-mono text-white tracking-tight">
              Developer Proof Report
            </h1>
            <Badge variant={report.isPublic ? 'emerald' : 'neutral'} className="font-mono text-xs">
              {report.isPublic ? 'PUBLIC VERIFICATION' : 'PRIVATE ARTIFACT'}
            </Badge>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* History Selector if multiple reports exist */}
          {reportHistory.length > 1 && (
            <select
              value={report._id}
              onChange={(e) => navigate(`/reports/${e.target.value}`)}
              className="px-3 py-1.5 text-xs font-mono rounded-md bg-surface-card border border-surface-border text-slate-300 focus:outline-none focus:border-slate-600"
            >
              {reportHistory.map((h, idx) => (
                <option key={h._id} value={h._id}>
                  Version {reportHistory.length - idx} ({new Date(h.generatedAt || h.createdAt).toLocaleDateString()})
                </option>
              ))}
            </select>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShareModalOpen(true)}
            className="font-mono text-xs"
          >
            <Share2 className="w-3.5 h-3.5 mr-1.5" />
            Share Report
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf}
            className="font-mono text-xs bg-proof-emerald hover:bg-emerald-600 text-slate-950 font-semibold"
          >
            {isDownloadingPdf ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Generating PDF...
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 mr-1.5" />
                Download PDF
              </>
            )}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleGenerateReport}
            disabled={isGenerating}
            className="font-mono text-xs text-slate-400 hover:text-white"
            title="Re-run analysis & generate updated report"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Developer & Repository Identity Card */}
      <Card className="p-6 bg-surface-card border-surface-border">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Developer Column */}
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-full bg-surface-elevated border border-surface-border flex items-center justify-center overflow-hidden shrink-0">
              {report.developerProfile?.avatarUrl ? (
                <img
                  src={report.developerProfile.avatarUrl}
                  alt={report.developerProfile.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ShieldCheck className="w-7 h-7 text-proof-emerald" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-base">
                  {report.developerProfile?.name}
                </h3>
                <span className="text-xs font-mono text-proof-cyan">
                  @{report.developerProfile?.githubUsername}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                {report.developerProfile?.bio}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[11px] font-mono text-slate-500">
                  REPORT ID: <span className="text-slate-300">{report._id}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Repository Column */}
          <div className="border-t lg:border-t-0 lg:border-l border-surface-border pt-4 lg:pt-0 lg:pl-6">
            <div className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-1">
              Verified Repository
            </div>
            <a
              href={report.repositoryDetails?.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-white text-sm hover:text-proof-cyan transition-colors flex items-center gap-1.5"
            >
              <FolderGit2 className="w-4 h-4 text-proof-cyan" />
              {report.repositoryDetails?.fullName}
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />
            </a>
            <div className="flex items-center gap-3 mt-2 text-xs font-mono text-slate-400">
              <span>Stack: <span className="text-slate-200">{report.repositoryDetails?.primaryLanguage}</span></span>
              <span>Branch: <span className="text-slate-200">{report.repositoryDetails?.defaultBranch}</span></span>
              <span>Stars: <span className="text-slate-200">{report.repositoryDetails?.starsCount}</span></span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-2 flex items-center gap-1.5">
              <Calendar className="w-3 h-3 text-slate-600" />
              Generated on {new Date(report.generatedAt || report.createdAt).toLocaleDateString()}
            </div>
          </div>

          {/* Executive Verification Summary */}
          <div className="border-t lg:border-t-0 lg:border-l border-surface-border pt-4 lg:pt-0 lg:pl-6 flex flex-col justify-between">
            <div>
              <div className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-1">
                Executive Verification Note
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {report.summary?.executiveSummary}
              </p>
            </div>
            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-surface-border/50">
              <span className="w-2 h-2 rounded-full bg-proof-emerald animate-pulse" />
              <span className="text-[11px] font-mono text-proof-emerald">
                {codeVerified.length} Code-Verified Skills Grounded in Source
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Verification Categories - Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-surface-border scrollbar-thin">
        <button
          onClick={() => setActiveCategoryTab('codeVerified')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-xs transition-colors shrink-0 ${
            activeCategoryTab === 'codeVerified'
              ? 'bg-proof-emerald/15 text-proof-emerald border border-proof-emerald/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-surface-elevated'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Code-Verified Skills</span>
          <span className="px-1.5 py-0.2 rounded-full bg-proof-emerald/20 text-proof-emerald text-[10px]">
            {codeVerified.length}
          </span>
        </button>

        <button
          onClick={() => setActiveCategoryTab('manifestDetected')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-xs transition-colors shrink-0 ${
            activeCategoryTab === 'manifestDetected'
              ? 'bg-proof-cyan/15 text-proof-cyan border border-proof-cyan/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-surface-elevated'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Manifest-Detected</span>
          <span className="px-1.5 py-0.2 rounded-full bg-proof-cyan/20 text-proof-cyan text-[10px]">
            {manifestDetected.length}
          </span>
        </button>

        <button
          onClick={() => setActiveCategoryTab('aiInferred')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-xs transition-colors shrink-0 ${
            activeCategoryTab === 'aiInferred'
              ? 'bg-purple-500/15 text-purple-400 border border-purple-500/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-surface-elevated'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI-Inferred Insights</span>
          <span className="px-1.5 py-0.2 rounded-full bg-purple-500/20 text-purple-400 text-[10px]">
            {aiInferred.length}
          </span>
        </button>

        <button
          onClick={() => setActiveCategoryTab('needsManualReview')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-xs transition-colors shrink-0 ${
            activeCategoryTab === 'needsManualReview'
              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-surface-elevated'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Needs Manual Review</span>
          <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-400 text-[10px]">
            {needsManualReview.length}
          </span>
        </button>

        <button
          onClick={() => setActiveCategoryTab('assessment')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-xs transition-colors shrink-0 ${
            activeCategoryTab === 'assessment'
              ? 'bg-slate-700 text-slate-100 border border-slate-600'
              : 'text-slate-400 hover:text-slate-200 hover:bg-surface-elevated'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Assessment & Methodology</span>
        </button>

        {interview && (
          <button
            onClick={() => setActiveCategoryTab('interview')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-xs transition-colors shrink-0 ${
              activeCategoryTab === 'interview'
                ? 'bg-emerald-700/20 text-emerald-300 border border-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-surface-elevated'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Interview Performance</span>
            <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px]">
              {interview.averageScore}/100
            </span>
          </button>
        )}
      </div>

      {/* ================= TAB 1: CODE-VERIFIED SKILLS ================= */}
      {activeCategoryTab === 'codeVerified' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold font-mono text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-proof-emerald" />
                Category 1: Code-Verified Technical Skills
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Each verified skill is directly anchored to an exact file path, verified line range, and verbatim code excerpt.
              </p>
            </div>
            <Badge variant="emerald" className="font-mono text-xs">
              Strict Evidence Required
            </Badge>
          </div>

          {codeVerified.length === 0 ? (
            <Card className="p-8 text-center text-slate-400 text-sm font-mono">
              No code-verified skills recorded for this analysis.
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {codeVerified.map((skill, idx) => (
                <Card key={idx} className="p-5 bg-surface-card border-surface-border space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-surface-border">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-md bg-proof-emerald/10 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald font-mono font-bold text-xs">
                        {skill.skillName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-bold text-white text-sm font-mono">{skill.skillName}</h3>
                        <span className="text-[11px] text-slate-500 font-mono">
                          Category: {skill.category}  |  Proficiency: {skill.proficiencyLevel}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <span className="text-xs font-mono font-bold text-proof-emerald">
                          {Math.round(skill.confidenceScore * 100)}% Confidence
                        </span>
                        <div className="text-[10px] text-slate-500 font-mono">Evidence-Backed</div>
                      </div>
                    </div>
                  </div>

                  {/* Evidence Items */}
                  <div className="space-y-3">
                    {skill.evidenceList.map((ev, evIdx) => (
                      <div key={evIdx} className="p-3.5 rounded-lg bg-surface-elevated/50 border border-surface-border/70 space-y-2">
                        <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
                          <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                            <FolderGit2 className="w-3.5 h-3.5 text-proof-cyan" />
                            {ev.filePath}:{ev.lineStart}–{ev.lineEnd}
                          </span>
                          {ev.githubUrl && (
                            <a
                              href={ev.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-proof-cyan hover:underline flex items-center gap-1 text-[11px]"
                            >
                              View on GitHub <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        <p className="text-xs text-slate-400 leading-relaxed font-sans">
                          <span className="text-slate-300 font-medium">Why this supports the skill:</span>{' '}
                          {ev.explanation}
                        </p>

                        <div className="mt-2">
                          <CodeSnippet
                            code={ev.codeSnippet}
                            filePath={ev.filePath}
                            lineStart={ev.lineStart}
                            lineEnd={ev.lineEnd}
                            language="javascript"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: MANIFEST-DETECTED ================= */}
      {activeCategoryTab === 'manifestDetected' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold font-mono text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-proof-cyan" />
              Category 2: Manifest-Detected Technologies
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Dependencies, packages, and frameworks extracted from configuration manifests (e.g. package.json, pom.xml, requirements.txt).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {manifestDetected.map((m, idx) => (
              <Card key={idx} className="p-4 bg-surface-card border-surface-border flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-proof-cyan/10 border border-proof-cyan/30 flex items-center justify-center text-proof-cyan shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-white text-sm font-mono">{m.name}</h4>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                    Source: {m.sourceFile}
                  </p>
                  <span className="inline-block mt-2 px-2 py-0.5 rounded text-[10px] font-mono bg-surface-elevated text-slate-300 border border-surface-border">
                    {m.category}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 3: AI-INFERRED ================= */}
      {activeCategoryTab === 'aiInferred' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold font-mono text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              Category 3: AI-Inferred Architectural Insights
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              High-level observations inferred by Google Gemini based on repository structure and code context.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {aiInferred.map((ai, idx) => (
              <Card key={idx} className="p-5 bg-surface-card border-surface-border space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white text-sm font-mono">{ai.title}</h4>
                  <Badge variant="indigo" className="text-[10px] font-mono">
                    Model: {ai.source}
                  </Badge>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">{ai.description}</p>
                <div className="pt-2 text-[11px] font-mono text-slate-500">
                  Note: Architectural observation derived from source context. Requires exact line citations for formal skill credit.
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 4: NEEDS MANUAL REVIEW ================= */}
      {activeCategoryTab === 'needsManualReview' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold font-mono text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Category 4: Technical Weaknesses & Items Requiring Manual Review
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Code quality findings or hypothetical security suggestions where direct injection sinks or user input were not strictly confirmed in the snippet.
            </p>
          </div>

          {needsManualReview.length === 0 ? (
            <Card className="p-8 text-center text-slate-400 text-sm font-mono">
              No review items or critical weaknesses flagged.
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {needsManualReview.map((item, idx) => (
                <Card key={idx} className="p-5 bg-surface-card border-amber-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <h4 className="font-bold text-white text-sm font-mono">{item.title}</h4>
                    </div>
                    <Badge variant="amber" className="text-[10px] font-mono uppercase">
                      {item.severity} • {item.status}
                    </Badge>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed font-sans">{item.description}</p>

                  <div className="p-3 rounded-lg bg-surface-elevated/70 border border-surface-border text-xs font-mono space-y-1">
                    <div className="text-slate-400">
                      <span className="text-slate-500">Location:</span> {item.location?.filePath || 'General'}:{item.location?.lineStart || 1}–{item.location?.lineEnd || 1}
                    </div>
                    <div className="text-slate-300">
                      <span className="text-slate-500">Why It Matters:</span> {item.whyItMatters}
                    </div>
                    <div className="text-proof-emerald font-semibold pt-1">
                      <span className="text-slate-500">Recommendation:</span> {item.recommendation}
                    </div>
                  </div>

                  {item.verbatimSnippet && (
                    <CodeSnippet
                      code={item.verbatimSnippet}
                      filePath={item.location?.filePath || 'snippet'}
                      lineStart={item.location?.lineStart}
                      lineEnd={item.location?.lineEnd}
                      language="javascript"
                    />
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 5: ASSESSMENT & METHODOLOGY ================= */}
      {activeCategoryTab === 'assessment' && assess && (
        <div className="space-y-6">
          <div>
            <h2 className="text-base font-bold font-mono text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-proof-emerald" />
              Transparent Engineering Assessment
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Multi-dimensional engineering analysis based on source artifacts, architecture tiering, and test discipline.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Technical Breadth */}
            <Card className="p-5 bg-surface-card border-surface-border space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-white text-sm font-mono">Technical Breadth</h4>
                <span className="text-xs font-mono font-bold text-proof-emerald">
                  {assess.technicalBreadth?.score}/100
                </span>
              </div>
              <p className="text-xs text-slate-400">{assess.technicalBreadth?.description}</p>
              <div className="flex items-center gap-1.5 flex-wrap pt-2">
                {assess.technicalBreadth?.domains?.map((d, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded text-[10px] font-mono bg-surface-elevated text-slate-300 border border-surface-border"
                  >
                    {d}
                  </span>
                ))}
              </div>
            </Card>

            {/* Codebase Complexity */}
            <Card className="p-5 bg-surface-card border-surface-border space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-white text-sm font-mono">Codebase Complexity</h4>
                <span className="text-xs font-mono font-bold text-proof-cyan">
                  {assess.complexityIndicators?.score}/100
                </span>
              </div>
              <p className="text-xs text-slate-400">{assess.complexityIndicators?.explanation}</p>
              <div className="text-[11px] font-mono text-slate-500 pt-1">
                Tiering: {assess.complexityIndicators?.architectureTiers}
              </div>
            </Card>

            {/* Architecture Understanding */}
            <Card className="p-5 bg-surface-card border-surface-border space-y-2">
              <h4 className="font-bold text-white text-sm font-mono">Architecture Pattern Alignment</h4>
              <p className="text-xs text-slate-300">{assess.architectureUnderstanding?.pattern}</p>
              <p className="text-xs text-slate-400">{assess.architectureUnderstanding?.observations}</p>
            </Card>

            {/* Testing Discipline */}
            <Card className="p-5 bg-surface-card border-surface-border space-y-2">
              <h4 className="font-bold text-white text-sm font-mono">Automated Testing Evidence</h4>
              <p className="text-xs text-slate-300">{assess.testingEvidence?.observation}</p>
              <div className="text-[11px] font-mono text-slate-500">
                Frameworks: {assess.testingEvidence?.frameworks?.join(', ') || 'None in manifests'}
              </div>
            </Card>
          </div>

          {/* Transparent Methodology Disclosure */}
          <div className="p-5 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-2">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold">
              <Info className="w-4 h-4" />
              METHODOLOGY TRANSPARENCY & INTEGRITY STATEMENT
            </div>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              {assess.methodologyNote}
            </p>
          </div>
        </div>
      )}

      {/* ================= TAB 6: INTERVIEW PERFORMANCE ================= */}
      {activeCategoryTab === 'interview' && interview && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold font-mono text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              Code-Grounded Technical Interview Performance
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{interview.summary}</p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {interview.questions?.map((q, idx) => (
              <Card key={idx} className="p-5 bg-surface-card border-surface-border space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-slate-400">
                    Question {idx + 1} ({q.difficulty})
                  </span>
                  {q.score !== undefined && (
                    <span className="text-xs font-mono font-bold text-proof-emerald">
                      Candidate Score: {q.score}/100
                    </span>
                  )}
                </div>

                <h4 className="text-sm font-bold text-white font-mono">{q.question}</h4>

                {q.fileCitation && (
                  <div className="text-[11px] font-mono text-proof-cyan">
                    Source Citation: {q.fileCitation}
                  </div>
                )}

                {q.whatWasCorrect && (
                  <div className="p-3 rounded-md bg-emerald-950/20 border border-emerald-500/30 text-xs text-emerald-300 font-sans">
                    <span className="font-bold">What was demonstrated:</span> {q.whatWasCorrect}
                  </div>
                )}

                {q.improvedAnswer && (
                  <div className="p-3 rounded-md bg-surface-elevated border border-surface-border text-xs text-slate-300 font-sans">
                    <span className="font-bold text-slate-200">Model Solution:</span> {q.improvedAnswer}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Share Report Modal */}
      <Modal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        title="Share Developer Proof Report"
      >
        <div className="space-y-4 text-xs font-mono">
          <p className="text-slate-300 font-sans">
            Sharing allows recruiters and engineering managers to verify your technical skills, code evidence,
            and interview results through an authenticated public verification link.
          </p>

          <div className="p-3.5 rounded-lg bg-surface-elevated border border-surface-border flex items-center justify-between">
            <div>
              <div className="font-bold text-white">Public Verification Status</div>
              <div className="text-[11px] text-slate-400">
                {report.isPublic ? 'Publicly accessible via token' : 'Private (Only you can view)'}
              </div>
            </div>
            <button
              onClick={() => handleToggleShare(!report.isPublic)}
              disabled={isSharingUpdating}
              className={`px-3 py-1.5 rounded text-xs font-bold font-mono transition-colors ${
                report.isPublic
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30'
                  : 'bg-proof-emerald/20 text-proof-emerald border border-proof-emerald/30 hover:bg-proof-emerald/30'
              }`}
            >
              {isSharingUpdating ? 'Updating...' : report.isPublic ? 'Disable Public Sharing' : 'Enable Public Sharing'}
            </button>
          </div>

          {report.isPublic && (
            <div className="space-y-2">
              <label className="text-slate-400">Public Verification Link:</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/verify/${report.shareableToken}`}
                  className="w-full px-3 py-2 rounded bg-surface-card border border-surface-border text-slate-200 text-xs font-mono focus:outline-none"
                />
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCopyShareLink}
                  className="shrink-0 font-mono text-xs"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                  {copiedLink ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <p className="text-[11px] text-slate-500">
                Note: Personal contact information and API keys are strictly excluded from public reports.
              </p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
