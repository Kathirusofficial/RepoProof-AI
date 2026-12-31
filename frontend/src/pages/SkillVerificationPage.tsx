import React, { useState } from 'react';
import {
  Award,
  ShieldCheck,
  FileCode,
  CheckCircle2,
  Share2,
  Download,
  Filter,
  FileSearch,
  ExternalLink,
  Info,
  ChevronRight,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useRepo } from '../context/RepoContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { CodeSnippet } from '../components/ui/CodeSnippet';
import { EmptyState } from '../components/ui/EmptyState';

export const SkillVerificationPage: React.FC = () => {
  const { activeSkills, activeRepo, activeAnalysis } = useRepo();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [evidenceFilter, setEvidenceFilter] = useState<'all' | 'verified' | 'manifest'>('all');
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(
    activeSkills.length > 0 ? activeSkills[0]._id : null
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const categories = ['all', 'backend', 'security', 'architecture', 'devops', 'frontend', 'database'];

  const filteredSkills = activeSkills.filter((s) => {
    const matchesCat =
      selectedCategory === 'all' ||
      (s.category || '').toLowerCase() === selectedCategory.toLowerCase();
    const hasEvidence = s.evidenceList && s.evidenceList.length > 0;
    const matchesEvidence =
      evidenceFilter === 'all' ||
      (evidenceFilter === 'verified' && hasEvidence) ||
      (evidenceFilter === 'manifest' && !hasEvidence);
    return matchesCat && matchesEvidence;
  });

  const selectedSkill =
    activeSkills.find((s) => s._id === selectedSkillId) ||
    filteredSkills[0] ||
    activeSkills[0];

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const codeVerifiedCount = activeSkills.filter((s) => s.evidenceList && s.evidenceList.length > 0).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-surface-border">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-zinc-500">Evaluation / Verified Skills</div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-semibold text-white tracking-tight">Verified Skills</h1>
            <Badge variant="emerald" size="sm" icon={<ShieldCheck className="w-3 h-3" />}>
              Evidence-Grounded
            </Badge>
          </div>
          <p className="text-xs text-zinc-400">
            Repository:{' '}
            <span className="font-mono text-zinc-200">
              {activeRepo ? activeRepo.fullName : 'No repository selected'}
            </span>{' '}
            &middot; Code-verified skills remain strictly separated from manifest-detected dependencies.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            onClick={handleShare}
            icon={<Share2 className="w-3.5 h-3.5" />}
          >
            {copiedLink ? 'Link Copied' : 'Share Proof'}
          </Button>

          <Button
            size="sm"
            variant="primary"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() => window.print()}
          >
            Export Report
          </Button>
        </div>
      </div>

      {/* Repository Intelligence Callout */}
      {activeAnalysis?.aiAnalysis?.status === 'completed' && (
        <div className="p-4 rounded-lg bg-surface-card border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <FileSearch className="w-4 h-4 text-proof-cyan shrink-0" />
            <span className="text-slate-300">
              <strong className="text-white">Repository Intelligence</strong>{' '}
              report is attached with architectural observations and validated code findings.
            </span>
          </div>
          <NavLink
            to={`/repositories/${activeRepo?._id}/analysis`}
            className="text-proof-cyan hover:underline font-mono flex items-center gap-1 shrink-0"
          >
            View Intelligence Report <ChevronRight className="w-3.5 h-3.5" />
          </NavLink>
        </div>
      )}

      {/* Filter Bar: Category & Evidence Level */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Category Filter Pills (all visible without clipping) */}
        <div className="flex items-center flex-wrap gap-1.5">
          <Filter className="w-3.5 h-3.5 text-zinc-500 shrink-0 mr-0.5" />
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-md text-xs font-sans transition-colors capitalize whitespace-nowrap border ${
                selectedCategory === cat
                  ? 'bg-zinc-100 text-zinc-950 font-medium border-zinc-100'
                  : 'bg-surface-elevated text-zinc-400 border-surface-border hover:text-zinc-100 hover:bg-surface-hover'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Verification Status Filter */}
        <div className="flex items-center flex-wrap gap-1 bg-surface-card border border-surface-border p-0.5 rounded-md text-xs font-sans shrink-0 self-start xl:self-auto">
          <button
            type="button"
            onClick={() => setEvidenceFilter('all')}
            className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap tabular-nums ${
              evidenceFilter === 'all'
                ? 'bg-surface-elevated text-white font-medium'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            All Skills ({activeSkills.length})
          </button>
          <button
            type="button"
            onClick={() => setEvidenceFilter('verified')}
            className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1.5 whitespace-nowrap tabular-nums ${
              evidenceFilter === 'verified'
                ? 'bg-proof-emerald/15 text-emerald-400 font-medium'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <CheckCircle2 className="w-3 h-3 shrink-0" />
            Code-Verified ({codeVerifiedCount})
          </button>
          <button
            type="button"
            onClick={() => setEvidenceFilter('manifest')}
            className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap tabular-nums ${
              evidenceFilter === 'manifest'
                ? 'bg-surface-elevated text-zinc-100 font-medium'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Manifest-Detected ({activeSkills.length - codeVerifiedCount})
          </button>
        </div>
      </div>

      {/* Main Evidence Layout: Left Skills List, Right Code Citation Panel */}
      {filteredSkills.length === 0 ? (
        <EmptyState
          title="No Skills In This Filter"
          description="Try switching categories or verification filters to inspect other technical skills."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Skill Cards (5 cols) */}
          <div className="lg:col-span-5 space-y-3">
            {filteredSkills.map((skill) => {
              const isSelected = selectedSkill?._id === skill._id;
              const hasEvidence = skill.evidenceList && skill.evidenceList.length > 0;

              return (
                <div
                  key={skill._id}
                  onClick={() => setSelectedSkillId(skill._id)}
                  className={`p-4 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-surface-elevated border-proof-emerald'
                      : 'bg-surface-card border-surface-border hover:border-surface-border-light'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="font-semibold text-sm text-white">
                      {skill.skillName}
                    </span>
                    <Badge variant={hasEvidence ? 'emerald' : 'cyan'} size="sm">
                      {Math.round(skill.confidenceScore * 100)}%
                    </Badge>
                  </div>

                  <ProgressBar
                    value={skill.confidenceScore * 100}
                    color={hasEvidence ? 'emerald' : 'cyan'}
                    className="mb-2"
                  />

                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span className="capitalize">{skill.category}</span>
                    {hasEvidence ? (
                      <span className="text-proof-emerald flex items-center gap-1">
                        <FileCode className="w-3 h-3 text-proof-emerald" />
                        {skill.evidenceList.length} Line Citation{skill.evidenceList.length > 1 ? 's' : ''}
                      </span>
                    ) : (
                      <span className="text-slate-400 flex items-center gap-1">
                        <Info className="w-3 h-3 text-slate-500" />
                        Manifest Verified
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Code Evidence Drawer (7 cols) */}
          <div className="lg:col-span-7">
            {selectedSkill ? (
              <Card className="p-6 space-y-5 bg-surface-card border-surface-border sticky top-20">
                <div className="flex items-start justify-between border-b border-surface-border pb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Badge
                        variant={selectedSkill.verificationStatus === 'detected_unverified' ? 'cyan' : 'emerald'}
                        size="sm"
                      >
                        {selectedSkill.verificationStatus === 'detected_unverified'
                          ? 'Manifest-Detected'
                          : 'Code-Verified Evidence'}
                      </Badge>
                    </div>
                    <h3 className="text-lg font-bold text-white">
                      {selectedSkill.skillName}
                    </h3>
                    <span className="text-xs font-mono text-slate-400">
                      Proficiency Level: <span className="text-proof-cyan uppercase">{selectedSkill.proficiencyLevel}</span>
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold font-mono text-proof-emerald">
                      {Math.round(selectedSkill.confidenceScore * 100)}%
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">Confidence Metric</span>
                  </div>
                </div>

                {/* Evidence Citations */}
                <div className="space-y-4">
                  <h4 className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                    Source Code Verification Proof
                  </h4>

                  {selectedSkill.evidenceList && selectedSkill.evidenceList.length > 0 ? (
                    selectedSkill.evidenceList.map((ev, idx) => (
                      <div key={idx} className="space-y-3">
                        <div className="p-3.5 rounded-lg bg-surface-base border border-surface-border text-xs text-slate-200 leading-relaxed">
                          <span className="text-proof-emerald font-semibold font-mono">Proof Rationale: </span>
                          {ev.explanation}
                        </div>

                        <CodeSnippet
                          filePath={ev.filePath}
                          lineStart={ev.lineStart}
                          lineEnd={ev.lineEnd}
                          code={ev.codeSnippet}
                        />
                      </div>
                    ))
                  ) : (
                    <div className="p-4 rounded-lg bg-surface-base border border-surface-border text-xs font-mono text-slate-300 space-y-2">
                      <div className="flex items-center gap-2 text-proof-cyan font-bold">
                        <Info className="w-4 h-4" />
                        Manifest-Grounded Capability
                      </div>
                      <p className="text-slate-400 leading-relaxed">
                        This skill was detected and verified through repository dependency manifests (such as package.json, pom.xml, or go.mod). No synthetic code snippets or artificial line numbers are fabricated under strict verification rules.
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-surface-border flex items-center justify-between text-xs font-mono text-slate-500">
                  <div className="flex items-center gap-1.5 text-proof-emerald">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Extracted directly from imported GitHub source files</span>
                  </div>
                  <span>Persisted in MongoDB</span>
                </div>
              </Card>
            ) : (
              <EmptyState
                title="Select a Skill"
                description="Click on any skill on the left to inspect its real source code evidence and proof rationale."
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
