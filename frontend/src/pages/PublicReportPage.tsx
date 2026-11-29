import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  ShieldCheck,
  Download,
  ExternalLink,
  Code2,
  Layers,
  Sparkles,
  AlertTriangle,
  FolderGit2,
  Calendar,
  Lock,
  RefreshCw,
  Info,
  CheckCircle2,
  Terminal,
} from 'lucide-react';
import { api } from '../services/api';
import { VerificationReport } from '../types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeSnippet } from '../components/ui/CodeSnippet';

export const PublicReportPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();

  const [report, setReport] = useState<VerificationReport | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [isPrivateOrNotFound, setIsPrivateOrNotFound] = useState<boolean>(false);

  useEffect(() => {
    if (token) {
      loadPublicReport(token);
    }
  }, [token]);

  const loadPublicReport = async (shareToken: string) => {
    setIsLoading(true);
    setIsPrivateOrNotFound(false);
    try {
      const res = await api.reports.getPublic(shareToken);
      if (res.data?.data) {
        setReport(res.data.data);
      } else {
        setIsPrivateOrNotFound(true);
      }
    } catch (err: any) {
      setIsPrivateOrNotFound(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!token || !report) return;
    setIsDownloadingPdf(true);
    try {
      const res = await api.reports.downloadPublicPdf(token);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const repoName = report.repositoryDetails?.name || 'Developer';
      link.setAttribute('download', `RepoProof-${repoName}-Verified-Report.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Failed to download verification PDF');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-obsidian-950 text-slate-100 flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <RefreshCw className="w-8 h-8 text-proof-emerald animate-spin mx-auto" />
          <p className="text-sm font-mono text-slate-400">Verifying report integrity & loading public artifact...</p>
        </div>
      </div>
    );
  }

  if (isPrivateOrNotFound || !report) {
    return (
      <div className="min-h-screen bg-obsidian-950 text-slate-100 flex items-center justify-center p-6">
        <Card className="max-w-md w-full p-8 text-center bg-surface-card border-surface-border space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold font-mono text-white">Private or Revoked Report</h2>
          <p className="text-xs text-slate-400 leading-relaxed font-sans">
            This verification report is either set to private by its owner or the share token is invalid.
            Public access is restricted to protect developer data integrity.
          </p>
          <div className="pt-2">
            <a
              href="/"
              className="inline-block px-4 py-2 rounded-lg bg-surface-elevated border border-surface-border text-xs font-mono text-slate-300 hover:text-white"
            >
              Back to RepoProof AI
            </a>
          </div>
        </Card>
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
    <div className="min-h-screen bg-obsidian-950 text-slate-100">
      {/* Public Top Header */}
      <header className="h-16 border-b border-surface-border bg-surface-base/90 backdrop-blur sticky top-0 z-40 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-proof-emerald/10 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald shadow-glow">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold font-mono text-white tracking-tight">RepoProof AI</span>
            <span className="text-[10px] text-proof-emerald font-mono ml-2 px-1.5 py-0.5 rounded bg-proof-emerald/10 border border-proof-emerald/30">
              OFFICIAL VERIFICATION
            </span>
          </div>
        </div>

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
              Downloading PDF...
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Download Verified PDF
            </>
          )}
        </Button>
      </header>

      {/* Main Container */}
      <main className="p-4 lg:p-8 max-w-5xl mx-auto space-y-6">
        {/* Verification Attestation Banner */}
        <div className="p-4 rounded-xl bg-proof-emerald/10 border border-proof-emerald/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-proof-emerald/20 flex items-center justify-center text-proof-emerald shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <div className="font-bold text-white text-sm font-mono flex items-center gap-2">
                Verified Repository Evidence Report
                <Badge variant="emerald" className="text-[10px]">VERIFIED</Badge>
              </div>
              <p className="text-xs text-slate-400 font-sans mt-0.5">
                Every verified skill is anchored in inspected source files with verbatim line numbers.
              </p>
            </div>
          </div>
          <div className="text-right text-xs font-mono text-slate-400 shrink-0">
            <div>Report ID: <span className="text-slate-200">{report._id}</span></div>
            <div className="text-[11px] text-slate-500">
              Generated: {new Date(report.generatedAt || report.createdAt).toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Identity & Repository Card */}
        <Card className="p-6 bg-surface-card border-surface-border">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                <h2 className="font-bold text-white text-lg">{report.developerProfile?.name}</h2>
                <a
                  href={`https://github.com/${report.developerProfile?.githubUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono text-proof-cyan hover:underline flex items-center gap-1 mt-0.5"
                >
                  @{report.developerProfile?.githubUsername}
                  <ExternalLink className="w-3 h-3" />
                </a>
                <p className="text-xs text-slate-400 mt-2 font-sans">{report.developerProfile?.bio}</p>
              </div>
            </div>

            <div className="border-t md:border-t-0 md:border-l border-surface-border pt-4 md:pt-0 md:pl-6 space-y-2">
              <div className="text-xs font-mono text-slate-500 uppercase">Inspected Repository</div>
              <a
                href={report.repositoryDetails?.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-white text-base hover:text-proof-cyan flex items-center gap-1.5"
              >
                <FolderGit2 className="w-4 h-4 text-proof-cyan" />
                {report.repositoryDetails?.fullName}
                <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
              </a>
              <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                <span>Stack: {report.repositoryDetails?.primaryLanguage}</span>
                <span>Branch: {report.repositoryDetails?.defaultBranch}</span>
                <span>Stars: {report.repositoryDetails?.starsCount}</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Executive Summary */}
        <Card className="p-6 bg-surface-card border-surface-border space-y-2">
          <h3 className="font-bold text-white text-sm font-mono">Executive Summary</h3>
          <p className="text-xs text-slate-300 leading-relaxed font-sans">
            {report.summary?.executiveSummary}
          </p>
        </Card>

        {/* Category 1: Code-Verified Skills */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold font-mono text-white flex items-center gap-2">
              <Code2 className="w-4 h-4 text-proof-emerald" />
              Code-Verified Technical Skills ({codeVerified.length})
            </h3>
            <span className="text-[11px] font-mono text-proof-emerald">
              100% Source Grounded
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {codeVerified.map((s, idx) => (
              <Card key={idx} className="p-5 bg-surface-card border-surface-border space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-md bg-proof-emerald/10 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald font-mono font-bold text-xs">
                      {s.skillName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-sm font-mono">{s.skillName}</h4>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {s.category} • {s.proficiencyLevel}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-proof-emerald">
                    {Math.round(s.confidenceScore * 100)}% Confidence
                  </span>
                </div>

                {s.evidenceList?.map((ev, evIdx) => (
                  <div key={evIdx} className="p-3.5 rounded-lg bg-surface-elevated border border-surface-border/70 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-300 font-semibold">
                        {ev.filePath}:{ev.lineStart}–{ev.lineEnd}
                      </span>
                      {ev.githubUrl && (
                        <a
                          href={ev.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-proof-cyan hover:underline flex items-center gap-1 text-[11px]"
                        >
                          View GitHub Source <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 font-sans">{ev.explanation}</p>
                    <CodeSnippet
                      code={ev.codeSnippet}
                      filePath={ev.filePath}
                      lineStart={ev.lineStart}
                      lineEnd={ev.lineEnd}
                      language="javascript"
                    />
                  </div>
                ))}
              </Card>
            ))}
          </div>
        </div>

        {/* Category 2 & 3: Manifests & AI-Inferred Insights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Manifests */}
          <Card className="p-5 bg-surface-card border-surface-border space-y-3">
            <h4 className="font-bold text-white text-sm font-mono flex items-center gap-2">
              <Layers className="w-4 h-4 text-proof-cyan" />
              Manifest Technologies ({manifestDetected.length})
            </h4>
            <div className="space-y-2">
              {manifestDetected.slice(0, 8).map((m, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs font-mono p-2 rounded bg-surface-elevated">
                  <span className="text-slate-200">{m.name}</span>
                  <span className="text-slate-500 text-[10px]">{m.category}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* AI Insights */}
          <Card className="p-5 bg-surface-card border-surface-border space-y-3">
            <h4 className="font-bold text-white text-sm font-mono flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              Architecture & Insights (Gemini)
            </h4>
            <div className="space-y-2.5">
              {aiInferred.slice(0, 3).map((ai, idx) => (
                <div key={idx} className="text-xs space-y-1 p-2 rounded bg-surface-elevated">
                  <div className="font-bold text-slate-200 font-mono">{ai.title}</div>
                  <p className="text-slate-400 font-sans line-clamp-2">{ai.description}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Assessment Matrix */}
        {assess && (
          <Card className="p-6 bg-surface-card border-surface-border space-y-4">
            <h3 className="font-bold text-white text-sm font-mono flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-proof-emerald" />
              Engineering Assessment Indicators
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
              <div className="p-3 rounded-lg bg-surface-elevated border border-surface-border space-y-1">
                <span className="text-slate-500">Technical Breadth</span>
                <div className="text-base font-bold text-proof-emerald">
                  {assess.technicalBreadth?.score}/100
                </div>
                <div className="text-[11px] text-slate-400">
                  {assess.technicalBreadth?.domains?.length} Engineering Domains
                </div>
              </div>

              <div className="p-3 rounded-lg bg-surface-elevated border border-surface-border space-y-1">
                <span className="text-slate-500">Codebase Complexity</span>
                <div className="text-base font-bold text-proof-cyan">
                  {assess.complexityIndicators?.score}/100
                </div>
                <div className="text-[11px] text-slate-400">
                  {assess.complexityIndicators?.totalFiles} Analyzed Files
                </div>
              </div>

              <div className="p-3 rounded-lg bg-surface-elevated border border-surface-border space-y-1">
                <span className="text-slate-500">Automated Testing</span>
                <div className="text-base font-bold text-slate-200">
                  {assess.testingEvidence?.hasTests ? 'Detected' : 'None Detected'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {assess.testingEvidence?.frameworks?.join(', ') || 'No test manifest'}
                </div>
              </div>
            </div>

            {/* Methodology Note */}
            <div className="p-4 rounded-lg bg-amber-950/20 border border-amber-500/30 text-xs text-slate-300 font-sans flex items-start gap-2.5">
              <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-amber-400">Verification Integrity:</span>{' '}
                {assess.methodologyNote}
              </div>
            </div>
          </Card>
        )}

        {/* Public Footer */}
        <div className="pt-8 pb-12 text-center text-xs font-mono text-slate-500 space-y-1">
          <div>Verified by RepoProof AI Engine • Powered by Google Gemini & GitHub API</div>
          <div>All code snippets and line numbers correspond strictly to repository source artifacts.</div>
        </div>
      </main>
    </div>
  );
};
