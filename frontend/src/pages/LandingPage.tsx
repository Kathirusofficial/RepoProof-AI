import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Code2,
  FileSearch,
  AlertTriangle,
  Terminal,
  ArrowRight,
  Github,
  CheckCircle2,
  ExternalLink,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { CodeSnippet } from '../components/ui/CodeSnippet';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { loginAsDemo } = useAuth();
  const navigate = useNavigate();

  const handleDemoLaunch = () => {
    loginAsDemo();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-obsidian-950 text-slate-100 flex flex-col selection:bg-proof-emerald/20 selection:text-proof-emerald">
      {/* Navigation Header */}
      <nav className="border-b border-surface-border bg-surface-base/80 backdrop-blur sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-proof-emerald/10 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald shadow-glow">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold tracking-tight text-white font-mono text-lg">RepoProof AI</span>
            <span className="text-[10px] text-slate-400 font-mono tracking-wider">EVIDENCE-BACKED SKILL VERIFICATION</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={handleDemoLaunch}>
            Try Instant Demo
          </Button>
          <NavLink to="/login">
            <Button variant="secondary" size="sm">
              Sign In
            </Button>
          </NavLink>
          <NavLink to="/login?tab=register">
            <Button size="sm">
              Get Started
            </Button>
          </NavLink>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative px-6 pt-20 pb-16 max-w-6xl mx-auto text-center space-y-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-card border border-surface-border text-xs font-mono text-slate-300 shadow-subtle">
          <Sparkles className="w-3.5 h-3.5 text-proof-cyan" />
          <span>Powered by Google Gemini 1.5 & GitHub REST Intelligence</span>
          <span className="w-1.5 h-1.5 rounded-full bg-proof-emerald" />
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight">
          Verify Developer Skills Through{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-proof-emerald via-emerald-300 to-proof-cyan">
            Real Source Code
          </span>
          , Not Resumes.
        </h1>

        <p className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
          RepoProof AI inspects actual GitHub repositories, cross-examining implementation logic,
          software architecture, and test coverage to generate tamper-proof verification reports with exact line citations.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Button size="lg" onClick={handleDemoLaunch} icon={<ArrowRight className="w-5 h-5" />}>
            Explore Developer Dashboard
          </Button>
          <NavLink to="/repositories">
            <Button size="lg" variant="secondary" icon={<Github className="w-5 h-5" />}>
              Inspect Public Repositories
            </Button>
          </NavLink>
        </div>

        {/* Verification Guarantee Pill */}
        <div className="pt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400 font-mono">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-proof-emerald" />
            <span>Zero Hallucinations</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-proof-emerald" />
            <span>Line-by-Line Evidence</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-proof-emerald" />
            <span>Read-Only Static Analysis</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-proof-emerald" />
            <span>Zero Code Execution</span>
          </div>
        </div>

        {/* Interactive Live Verification Proof Preview */}
        <div className="pt-10 text-left max-w-4xl mx-auto">
          <div className="rounded-xl border border-surface-border bg-surface-card shadow-card overflow-hidden">
            <div className="px-5 py-3.5 bg-surface-base border-b border-surface-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                <span className="w-3 h-3 rounded-full bg-amber-500/80" />
                <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                <span className="ml-2 text-xs font-mono text-slate-400">
                  alexrivera-dev / event-broker-cluster &bull; verified-evidence.json
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="amber" size="sm">
                  Sample Preview
                </Badge>
                <Badge variant="emerald" size="sm">
                  96% Confidence Proof
                </Badge>
              </div>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 bg-obsidian-950/60">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-200">Verified Technical Competence</h4>
                  <Badge variant="cyan" size="sm">Distributed Systems</Badge>
                </div>
                <div className="p-3.5 rounded-lg bg-surface-card border border-surface-border">
                  <span className="text-xs font-bold text-slate-100 block mb-1">
                    Redis Partitioned Stream Consumers
                  </span>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Verified atomic consumer groups, stream partition offsets, and message acknowledgment loop in production backend adapter.
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-surface-card/60 border border-surface-border/60 text-xs font-mono space-y-1.5 text-slate-400">
                  <div className="flex justify-between">
                    <span>Evidence File:</span>
                    <span className="text-slate-200">src/adapters/redis/streamManager.ts</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Line Span:</span>
                    <span className="text-slate-200">Lines 24 – 48</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Architecture Pattern:</span>
                    <span className="text-proof-emerald">Hexagonal Ports & Adapters</span>
                  </div>
                </div>
              </div>

              <div>
                <span className="text-xs font-mono text-slate-400 block mb-2">VERIFIED SOURCE CODE CITATION:</span>
                <CodeSnippet
                  filePath="src/adapters/redis/streamManager.ts"
                  lineStart={24}
                  lineEnd={32}
                  code={`async function createPartitionConsumer(streamKey: string, group: string) {
  await redis.xgroup('CREATE', streamKey, group, '$', 'MKSTREAM');
  return redis.xreadgroup(
    'GROUP', group, consumerId, 
    'BLOCK', 2000, 
    'STREAMS', streamKey, '>'
  );
}`}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Modules Grid */}
      <section className="px-6 py-20 border-t border-surface-border bg-surface-base/30">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-bold tracking-tight text-white">
              Engineering Pillars of RepoProof AI
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto text-sm">
              Engineered from the ground up for engineering managers, recruiters, and developers who value authenticity over buzzwords.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card glow="emerald" className="space-y-4">
              <div className="w-10 h-10 rounded-lg bg-proof-emerald/10 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald">
                <Code2 className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">Repository Intelligence</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Statically inspects directory trees, file patterns, dependencies, and architecture paradigms across any public GitHub repository.
              </p>
            </Card>

            <Card glow="cyan" className="space-y-4">
              <div className="w-10 h-10 rounded-lg bg-proof-cyan/10 border border-proof-cyan/30 flex items-center justify-center text-proof-cyan">
                <FileSearch className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">Evidence-Backed Verification</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Skills are strictly anchored to source files and line spans. If the proof doesn't exist in the code, it is never credited.
              </p>
            </Card>

            <Card className="space-y-4">
              <div className="w-10 h-10 rounded-lg bg-proof-amber/10 border border-proof-amber/30 flex items-center justify-center text-proof-amber">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">Weakness & Gap Analysis</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Highlights architectural debt, unhandled asynchronous exceptions, missing unit tests, and lack of API documentation.
              </p>
            </Card>

            <Card className="space-y-4">
              <div className="w-10 h-10 rounded-lg bg-proof-indigo/10 border border-proof-indigo/30 flex items-center justify-center text-proof-indigo">
                <Terminal className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">Repo-Grounded Interviews</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Generates junior, intermediate, and staff-level interview questions derived directly from the candidate's real commit logic.
              </p>
            </Card>

            <Card className="space-y-4">
              <div className="w-10 h-10 rounded-lg bg-slate-800 border border-surface-border flex items-center justify-center text-slate-300">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">Architectural Detection</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Detects Clean Architecture, Hexagonal patterns, microservices, and modular monoliths automatically from package boundaries.
              </p>
            </Card>

            <Card className="space-y-4">
              <div className="w-10 h-10 rounded-lg bg-emerald-950/60 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">Public Shareable Reports</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Share verified cryptographic slugs with recruiters or hiring teams demonstrating authenticated proof of work.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-surface-border bg-obsidian-950 py-10 px-6 mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-proof-emerald" />
            <span>RepoProof AI &copy; 2026. Production-Quality Engineering Platform.</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hover:text-slate-300 transition-colors cursor-pointer">Security Protocol</span>
            <span className="hover:text-slate-300 transition-colors cursor-pointer">API Specification</span>
            <span className="hover:text-slate-300 transition-colors cursor-pointer">Architecture Doc</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
