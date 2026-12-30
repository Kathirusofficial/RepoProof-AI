import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  ShieldCheck,
  Code2,
  FileSearch,
  AlertTriangle,
  Terminal,
  ArrowRight,
  Github,
  CheckCircle2,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';

export const LandingPage: React.FC = () => {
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
          <span>Powered by Google Gemini AI & Live GitHub REST API</span>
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
          software architecture, and test patterns to produce evidence-backed verification reports with exact line citations.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <NavLink to="/login?tab=register">
            <Button size="lg" icon={<ArrowRight className="w-5 h-5" />}>
              Create Account & Analyze a Repo
            </Button>
          </NavLink>
          <NavLink to="/login">
            <Button size="lg" variant="secondary" icon={<Github className="w-5 h-5" />}>
              Sign In to Dashboard
            </Button>
          </NavLink>
        </div>

        {/* Verification Guarantee Pill */}
        <div className="pt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400 font-mono">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-proof-emerald" />
            <span>Zero Fabricated Evidence</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-proof-emerald" />
            <span>Line-by-Line Citations</span>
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

        {/* How Verification Works Flow */}
        <div className="pt-10 text-left max-w-4xl mx-auto">
          <div className="rounded-xl border border-surface-border bg-surface-card shadow-card overflow-hidden">
            <div className="px-5 py-3.5 bg-surface-base border-b border-surface-border flex items-center justify-between">
              <span className="text-xs font-mono text-slate-300 font-semibold">
                Verification Pipeline Architecture
              </span>
              <Badge variant="emerald" size="sm">
                End-to-End Live Data
              </Badge>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-4 gap-4 bg-obsidian-950/60 text-xs font-mono">
              <div className="p-4 rounded-lg bg-surface-card border border-surface-border space-y-2">
                <span className="text-proof-cyan font-bold">01. Import</span>
                <p className="text-slate-400 font-sans leading-relaxed">
                  Paste any public <code className="text-slate-200">github.com/owner/repo</code> URL. Metadata and language breakdowns are fetched via GitHub REST API.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-surface-card border border-surface-border space-y-2">
                <span className="text-proof-emerald font-bold">02. Static Scan</span>
                <p className="text-slate-400 font-sans leading-relaxed">
                  Source files and manifests are scanned read-only to separate Code-Verified skills from Manifest-Detected dependencies.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-surface-card border border-surface-border space-y-2">
                <span className="text-proof-indigo font-bold">03. Gemini AI</span>
                <p className="text-slate-400 font-sans leading-relaxed">
                  When configured, Gemini analyzes real code excerpts for architecture, validated weaknesses, and grounded interview questions.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-surface-card border border-surface-border space-y-2">
                <span className="text-proof-amber font-bold">04. Proof Report</span>
                <p className="text-slate-400 font-sans leading-relaxed">
                  Generate persisted multi-page PDF reports and optionally share them via revocable 48-character cryptographic tokens.
                </p>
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
              Engineered for engineering managers, recruiters, and developers who value verifiable evidence over buzzwords.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card glow="emerald" className="space-y-4">
              <div className="w-10 h-10 rounded-lg bg-proof-emerald/10 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald">
                <Code2 className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">Repository Intelligence</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Statically inspects directory trees, file patterns, dependencies, and architecture paradigms across real public GitHub repositories.
              </p>
            </Card>

            <Card glow="cyan" className="space-y-4">
              <div className="w-10 h-10 rounded-lg bg-proof-cyan/10 border border-proof-cyan/30 flex items-center justify-center text-proof-cyan">
                <FileSearch className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">Evidence-Backed Verification</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Skills are strictly anchored to source files and line spans. Documentation and manifests are never credited as code-verified skills.
              </p>
            </Card>

            <Card className="space-y-4">
              <div className="w-10 h-10 rounded-lg bg-proof-amber/10 border border-proof-amber/30 flex items-center justify-center text-proof-amber">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">Weakness & Gap Validation</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Distinguishes confirmed findings backed by exact code paths from inferred risks that require manual engineering review.
              </p>
            </Card>

            <Card className="space-y-4">
              <div className="w-10 h-10 rounded-lg bg-proof-indigo/10 border border-proof-indigo/30 flex items-center justify-center text-proof-indigo">
                <Terminal className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">Repo-Grounded Interviews</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Generates beginner, intermediate, and advanced interview questions derived directly from fetched source files and evaluates answers by rubric.
              </p>
            </Card>

            <Card className="space-y-4">
              <div className="w-10 h-10 rounded-lg bg-slate-800 border border-surface-border flex items-center justify-center text-slate-300">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">Architectural Detection</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Detects routing, middleware, database, testing, and authentication patterns directly from repository source files and manifests.
              </p>
            </Card>

            <Card className="space-y-4">
              <div className="w-10 h-10 rounded-lg bg-emerald-950/60 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-100">Shareable Proof Reports</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Export multi-page PDF verification reports and toggle public read-only links backed by revocable cryptographic tokens.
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
            <span>RepoProof AI &copy; 2026. Production Engineering Verification Platform.</span>
          </div>
          <div className="flex items-center gap-4">
            <NavLink to="/login" className="hover:text-slate-300 transition-colors">
              Sign In
            </NavLink>
            <NavLink to="/login?tab=register" className="hover:text-slate-300 transition-colors">
              Create Account
            </NavLink>
          </div>
        </div>
      </footer>
    </div>
  );
};
