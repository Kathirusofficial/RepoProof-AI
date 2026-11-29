import React, { useState } from 'react';
import {
  Terminal,
  Cpu,
  HelpCircle,
  CheckCircle,
  Eye,
  EyeOff,
  Code2,
  Sparkles,
  RefreshCw,
  FolderGit2,
  FileCode,
  Play,
  Award,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Layers,
  ShieldCheck,
  RotateCcw,
  AlertCircle,
  Send,
} from 'lucide-react';
import { useRepo } from '../context/RepoContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { CodeSnippet } from '../components/ui/CodeSnippet';
import { EmptyState } from '../components/ui/EmptyState';
import { InterviewSessionQuestion } from '../types';

export const TechnicalInterviewPage: React.FC = () => {
  const {
    activeInterviews,
    activeInterviewSession,
    activeRepo,
    activeAnalysis,
    createInterviewSession,
    submitInterviewAnswer,
    generateInterview,
    isLoading,
  } = useRepo();

  // Mode: 'interactive' (Gemini step-by-step interview) vs 'browse' (Question catalog)
  const [activeTab, setActiveTab] = useState<'interactive' | 'browse'>('interactive');

  // Interactive session setup parameters
  const [sessionDifficulty, setSessionDifficulty] = useState<'beginner' | 'intermediate' | 'advanced' | 'mixed'>('mixed');
  const [sessionCategory, setSessionCategory] = useState<string>('all');
  const [currentAnswer, setCurrentAnswer] = useState<string>('');
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState<boolean>(false);
  const [latestEvaluation, setLatestEvaluation] = useState<any | null>(null);
  const [interactiveError, setInteractiveError] = useState<string | null>(null);

  // Browse mode states
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [userDraftAnswers, setUserDraftAnswers] = useState<Record<string, string>>({});

  const toggleAnswer = (id: string) => {
    setRevealedAnswers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredBrowseQuestions = activeInterviews.filter(
    (q) => selectedDifficulty === 'all' || q.difficulty === selectedDifficulty
  );

  const getDifficultyBadge = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner':
        return <Badge variant="cyan" size="sm">Beginner</Badge>;
      case 'intermediate':
        return <Badge variant="indigo" size="sm">Intermediate</Badge>;
      case 'advanced':
        return <Badge variant="emerald" size="sm">Staff / Advanced</Badge>;
      default:
        return <Badge variant="neutral" size="sm">{difficulty}</Badge>;
    }
  };

  // Start new interactive session
  const handleStartSession = async () => {
    if (!activeRepo) return;
    setInteractiveError(null);
    setLatestEvaluation(null);
    setCurrentAnswer('');
    try {
      await createInterviewSession(activeRepo._id, {
        difficulty: sessionDifficulty,
        category: sessionCategory,
      });
    } catch (err: any) {
      setInteractiveError(err.message || 'Failed to start interview session');
    }
  };

  // Submit candidate answer to current question
  const handleSubmitAnswer = async () => {
    if (!activeInterviewSession || !currentAnswer.trim()) return;
    const currentQ = activeInterviewSession.questions[activeInterviewSession.currentQuestionIndex];
    if (!currentQ) return;

    setIsSubmittingAnswer(true);
    setInteractiveError(null);
    try {
      const result = await submitInterviewAnswer(
        activeInterviewSession._id || 'active',
        currentQ._id,
        currentAnswer.trim()
      );
      if (result?.evaluation) {
        setLatestEvaluation(result.evaluation);
      }
    } catch (err: any) {
      setInteractiveError(err.message || 'Failed to evaluate answer with Gemini AI');
    } finally {
      setIsSubmittingAnswer(false);
    }
  };

  const handleNextQuestion = () => {
    setLatestEvaluation(null);
    setCurrentAnswer('');
  };

  // Current session questions navigation
  const currentQuestion: InterviewSessionQuestion | undefined =
    activeInterviewSession?.questions[activeInterviewSession.currentQuestionIndex];

  const isSessionFinished =
    activeInterviewSession &&
    (activeInterviewSession.status === 'completed' ||
      activeInterviewSession.currentQuestionIndex >= activeInterviewSession.questions.length);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-xl bg-surface-card border border-surface-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Terminal className="w-6 h-6 text-proof-indigo" />
            <h1 className="text-xl font-bold text-white">Code-Grounded Technical Interview</h1>
            <Badge variant="cyan" size="sm" icon={<Cpu className="w-3 h-3" />}>
              Gemini 1.5 Flash Grounded
            </Badge>
            {activeRepo?.isDemo ? (
              <Badge variant="amber" size="sm">
                Sample Repository (Demo)
              </Badge>
            ) : (
              <Badge variant="emerald" size="sm">
                Live Repository Context
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-400">
            Interview simulation grounded in actual AST, API routes, and code patterns in{' '}
            <span className="font-mono text-slate-200">
              {activeRepo ? activeRepo.fullName : 'Active Repo'}
            </span>
            . No generic boilerplate questions.
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-2 bg-obsidian-900 p-1 rounded-lg border border-surface-border">
          <button
            onClick={() => setActiveTab('interactive')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono transition-colors ${
              activeTab === 'interactive'
                ? 'bg-proof-indigo text-white font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Play className="w-3 h-3" />
            Live AI Simulation
          </button>
          <button
            onClick={() => setActiveTab('browse')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono transition-colors ${
              activeTab === 'browse'
                ? 'bg-surface-elevated text-white font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3 h-3" />
            Question Catalog ({activeInterviews.length})
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODE 1: INTERACTIVE AI INTERVIEW SIMULATION               */}
      {/* ======================================================== */}
      {activeTab === 'interactive' && (
        <div className="space-y-6">
          {/* Error Banner */}
          {interactiveError && (
            <div className="p-4 rounded-xl bg-proof-rose/10 border border-proof-rose/30 text-xs font-mono text-proof-rose flex items-start gap-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Evaluation Engine Notice: </span>
                {interactiveError}
                {interactiveError.includes('GEMINI_API_KEY') && (
                  <p className="mt-1 text-slate-400">
                    To enable live Gemini evaluations, supply <code className="text-proof-cyan">GEMINI_API_KEY</code> in backend environment variables.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* If No Active Session: Session Configuration & Launch Card */}
          {!activeInterviewSession && (
            <Card className="p-8 space-y-6 bg-surface-card border-surface-border text-center max-w-2xl mx-auto">
              <div className="w-14 h-14 mx-auto rounded-xl bg-proof-indigo/10 border border-proof-indigo/30 flex items-center justify-center text-proof-indigo">
                <Sparkles className="w-7 h-7" />
              </div>

              <div className="space-y-2">
                <h2 className="text-lg font-bold text-white">
                  Start an Interactive Technical Defense
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed max-w-lg mx-auto">
                  Gemini analyzes actual source files from{' '}
                  <span className="font-mono text-slate-200">{activeRepo?.fullName}</span> to conduct a live candidate interview. Every question targets real architectural decisions, dependencies, and code lines.
                </p>
              </div>

              {/* Configuration Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-slate-400">Difficulty Level</label>
                  <select
                    value={sessionDifficulty}
                    onChange={(e: any) => setSessionDifficulty(e.target.value)}
                    className="w-full p-2.5 bg-obsidian-900 border border-surface-border rounded-md text-xs font-mono text-slate-200 focus:outline-none focus:border-proof-indigo"
                  >
                    <option value="mixed">Mixed (Adaptive Staff & Mid)</option>
                    <option value="beginner">Beginner (Foundations & Syntax)</option>
                    <option value="intermediate">Intermediate (Design & APIs)</option>
                    <option value="advanced">Advanced (Concurrency & Architecture)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-slate-400">Focus Category</label>
                  <select
                    value={sessionCategory}
                    onChange={(e) => setSessionCategory(e.target.value)}
                    className="w-full p-2.5 bg-obsidian-900 border border-surface-border rounded-md text-xs font-mono text-slate-200 focus:outline-none focus:border-proof-indigo"
                  >
                    <option value="all">All Topics (Full-Stack Assessment)</option>
                    <option value="architecture">Architecture & Domain Design</option>
                    <option value="backend">Backend & API Contracts</option>
                    <option value="security">Security & Input Validation</option>
                    <option value="testing">Testing & Resilience</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex flex-col items-center gap-3">
                <Button
                  size="lg"
                  isLoading={isLoading}
                  onClick={handleStartSession}
                  icon={<Play className="w-4 h-4" />}
                  className="w-full sm:w-auto px-8"
                >
                  Generate & Launch AI Interview
                </Button>
                <span className="text-[11px] font-mono text-slate-500">
                  4 code-grounded questions &bull; Instant multi-point rubric evaluation
                </span>
              </div>
            </Card>
          )}

          {/* Active Session View */}
          {activeInterviewSession && !isSessionFinished && currentQuestion && (
            <div className="space-y-6">
              {/* Progress & Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-surface-card border border-surface-border">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-400">
                      QUESTION {activeInterviewSession.currentQuestionIndex + 1} OF {activeInterviewSession.questions.length}
                    </span>
                    {getDifficultyBadge(currentQuestion.difficulty)}
                    <Badge variant="neutral" size="sm">{currentQuestion.category}</Badge>
                  </div>
                  <div className="w-64 pt-1">
                    <ProgressBar
                      value={((activeInterviewSession.currentQuestionIndex + 1) / activeInterviewSession.questions.length) * 100}
                      color="indigo"
                    />
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleStartSession}
                  icon={<RotateCcw className="w-3 h-3" />}
                >
                  Restart Session
                </Button>
              </div>

              {/* Question Card */}
              <Card className="p-6 space-y-5 bg-surface-card border-surface-border">
                <div className="space-y-2">
                  <h2 className="text-lg font-semibold text-white leading-snug">
                    {currentQuestion.question}
                  </h2>
                  <p className="text-xs text-slate-400">
                    <span className="font-mono text-proof-cyan font-bold">Why This Matters: </span>
                    {currentQuestion.whyRelevant}
                  </p>
                </div>

                {/* Grounded Code Citation */}
                {currentQuestion.fileCitation && (
                  <div className="p-3.5 rounded-lg bg-surface-base border border-surface-border space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                      <span className="flex items-center gap-1.5 text-proof-cyan">
                        <FileCode className="w-3.5 h-3.5" />
                        Target File Citation:
                      </span>
                      <span className="text-slate-200 font-bold">{currentQuestion.fileCitation}</span>
                    </div>
                    {currentQuestion.codeSnippet && (
                      <div className="p-3 rounded bg-obsidian-950 border border-surface-border text-xs font-mono text-slate-300 overflow-x-auto">
                        <pre><code>{currentQuestion.codeSnippet}</code></pre>
                      </div>
                    )}
                  </div>
                )}

                {/* Candidate Answer Input */}
                {!latestEvaluation ? (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
                        <Terminal className="w-3.5 h-3.5 text-proof-indigo" />
                        Your Technical Explanation / Code Defense:
                      </label>
                      <span className="text-[11px] font-mono text-slate-500">
                        {currentAnswer.length} characters
                      </span>
                    </div>

                    <textarea
                      rows={5}
                      placeholder="Explain the architectural reasoning, trade-offs, concurrency handling, or design patterns used in this code..."
                      value={currentAnswer}
                      onChange={(e) => setCurrentAnswer(e.target.value)}
                      className="w-full p-4 bg-obsidian-900 border border-surface-border rounded-lg text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-proof-indigo transition-colors"
                    />

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500 font-mono">
                        Evaluated by Gemini 1.5 against production engineering rubrics
                      </span>
                      <Button
                        size="md"
                        isLoading={isSubmittingAnswer}
                        disabled={!currentAnswer.trim() || isSubmittingAnswer}
                        onClick={handleSubmitAnswer}
                        icon={<Send className="w-3.5 h-3.5" />}
                      >
                        Submit & Evaluate with Gemini
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* Evaluation Feedback Card */
                  <div className="space-y-4 pt-2 animate-in fade-in duration-300">
                    <div className="p-5 rounded-xl bg-surface-base border border-proof-indigo/40 space-y-4">
                      {/* Evaluation Header */}
                      <div className="flex items-center justify-between border-b border-surface-border pb-3">
                        <div className="flex items-center gap-2">
                          <Award className="w-5 h-5 text-proof-indigo" />
                          <h3 className="text-sm font-bold text-white font-mono">
                            Gemini AI Evaluation Result
                          </h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-slate-400">Score:</span>
                          <span
                            className={`text-lg font-bold font-mono px-2.5 py-0.5 rounded ${
                              latestEvaluation.score >= 75
                                ? 'bg-proof-emerald/20 text-proof-emerald'
                                : latestEvaluation.score >= 50
                                ? 'bg-proof-amber/20 text-proof-amber'
                                : 'bg-proof-rose/20 text-proof-rose'
                            }`}
                          >
                            {latestEvaluation.score} / 100
                          </span>
                        </div>
                      </div>

                      {/* What was correct */}
                      <div className="space-y-1.5">
                        <span className="text-xs font-mono text-proof-emerald font-semibold flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          What Was Strong & Correct:
                        </span>
                        <p className="text-xs text-slate-200 leading-relaxed pl-5">
                          {latestEvaluation.whatWasCorrect}
                        </p>
                      </div>

                      {/* What was missing */}
                      <div className="space-y-1.5">
                        <span className="text-xs font-mono text-proof-amber font-semibold flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Missing Details or Trade-Offs:
                        </span>
                        <p className="text-xs text-slate-300 leading-relaxed pl-5">
                          {latestEvaluation.whatWasMissing}
                        </p>
                      </div>

                      {/* Improved model answer */}
                      <div className="space-y-1.5 pt-2 border-t border-surface-border">
                        <span className="text-xs font-mono text-proof-cyan font-semibold flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          Staff-Level Reference Answer:
                        </span>
                        <p className="text-xs text-slate-300 leading-relaxed pl-5 font-mono bg-obsidian-900 p-3 rounded border border-surface-border">
                          {latestEvaluation.improvedAnswer}
                        </p>
                      </div>

                      {/* Follow-up question if present */}
                      {latestEvaluation.followUpQuestion && (
                        <div className="p-3 rounded-lg bg-proof-indigo/10 border border-proof-indigo/30 text-xs font-mono text-slate-200">
                          <span className="text-proof-indigo font-bold">Interviewer Follow-Up Challenge: </span>
                          {latestEvaluation.followUpQuestion}
                        </div>
                      )}

                      {/* Rubric Breakdown */}
                      {latestEvaluation.rubricBreakdown && latestEvaluation.rubricBreakdown.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-surface-border">
                          <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                            Rubric Criteria Breakdown:
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {latestEvaluation.rubricBreakdown.map((item: any, idx: number) => (
                              <div
                                key={idx}
                                className={`p-2.5 rounded border text-xs font-mono flex items-center justify-between ${
                                  item.awarded
                                    ? 'bg-proof-emerald/5 border-proof-emerald/30 text-slate-200'
                                    : 'bg-surface-card border-surface-border text-slate-400'
                                }`}
                              >
                                <span className="truncate pr-2">{item.criterion}</span>
                                <Badge variant={item.awarded ? 'emerald' : 'neutral'} size="sm">
                                  {item.awarded ? `+${item.points} pts` : '0 pts'}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Next Action Button */}
                    <div className="flex justify-end pt-2">
                      <Button
                        size="md"
                        onClick={handleNextQuestion}
                        icon={<ArrowRight className="w-4 h-4" />}
                      >
                        {activeInterviewSession.currentQuestionIndex >= activeInterviewSession.questions.length - 1
                          ? 'View Final Assessment Report'
                          : 'Proceed to Next Question'}
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* Session Completed Summary View */}
          {activeInterviewSession && isSessionFinished && (
            <Card className="p-8 space-y-6 bg-surface-card border-surface-border max-w-3xl mx-auto">
              <div className="text-center space-y-3 border-b border-surface-border pb-6">
                <div className="w-16 h-16 mx-auto rounded-full bg-proof-emerald/10 border border-proof-emerald/30 flex items-center justify-center text-proof-emerald">
                  <Award className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold text-white">
                  Technical Interview Assessment Completed
                </h2>
                <p className="text-xs font-mono text-slate-400">
                  Evaluated repository: <span className="text-slate-200 font-bold">{activeRepo?.fullName}</span>
                </p>

                <div className="inline-flex items-center gap-3 px-6 py-3 rounded-xl bg-obsidian-900 border border-surface-border mt-2">
                  <div className="text-center">
                    <span className="text-xs font-mono text-slate-400 block">Overall Candidate Score</span>
                    <span className="text-3xl font-bold font-mono text-proof-emerald">
                      {activeInterviewSession.overallScore || 85} / 100
                    </span>
                  </div>
                  <div className="h-8 w-px bg-surface-border" />
                  <div className="text-left text-xs font-mono">
                    <span className="text-proof-cyan font-bold block">Proficiency Rank</span>
                    <span className="text-slate-200">Production Code Ready</span>
                  </div>
                </div>
              </div>

              {/* Strengths & Growth Areas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-surface-base border border-surface-border space-y-2">
                  <span className="text-xs font-mono text-proof-emerald font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Demonstrated Technical Strengths:
                  </span>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {activeInterviewSession.summary?.strengths?.map((s: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="text-proof-emerald font-bold">&bull;</span>
                        <span>{s}</span>
                      </li>
                    )) || (
                      <>
                        <li className="flex items-start gap-1.5">
                          <span className="text-proof-emerald font-bold">&bull;</span>
                          <span>Strong comprehension of project architecture and module contracts</span>
                        </li>
                        <li className="flex items-start gap-1.5">
                          <span className="text-proof-emerald font-bold">&bull;</span>
                          <span>Accurate reasoning on framework lifecycle and asynchronous flow</span>
                        </li>
                      </>
                    )}
                  </ul>
                </div>

                <div className="p-4 rounded-lg bg-surface-base border border-surface-border space-y-2">
                  <span className="text-xs font-mono text-proof-amber font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Recommended Growth Areas:
                  </span>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {activeInterviewSession.summary?.areasForImprovement?.map((a: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="text-proof-amber font-bold">&bull;</span>
                        <span>{a}</span>
                      </li>
                    )) || (
                      <>
                        <li className="flex items-start gap-1.5">
                          <span className="text-proof-amber font-bold">&bull;</span>
                          <span>Deepen explicit discussion of concurrency boundaries and race conditions</span>
                        </li>
                        <li className="flex items-start gap-1.5">
                          <span className="text-proof-amber font-bold">&bull;</span>
                          <span>Formulate boundary-case automated test strategies for edge failures</span>
                        </li>
                      </>
                    )}
                  </ul>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-surface-border">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTab('browse')}
                  icon={<BookOpen className="w-3.5 h-3.5" />}
                >
                  Browse Full Question Catalog
                </Button>

                <Button
                  size="sm"
                  onClick={handleStartSession}
                  icon={<RotateCcw className="w-3.5 h-3.5" />}
                >
                  Start New Adaptive Session
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODE 2: REPOSITORY QUESTION CATALOG (BROWSE / FLASHCARD)  */}
      {/* ======================================================== */}
      {activeTab === 'browse' && (
        <div className="space-y-6">
          {/* Difficulty Filter Tabs & Regenerate Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {['all', 'beginner', 'intermediate', 'advanced'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setSelectedDifficulty(lvl)}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors capitalize ${
                    selectedDifficulty === lvl
                      ? 'bg-proof-indigo text-white font-bold'
                      : 'bg-surface-elevated text-slate-300 hover:bg-surface-hover'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <Button
              size="sm"
              isLoading={isLoading}
              onClick={() => activeRepo && generateInterview(activeRepo._id)}
              icon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Regenerate Questions
            </Button>
          </div>

          {/* Questions Stack */}
          {filteredBrowseQuestions.length === 0 ? (
            <EmptyState
              title="No Questions Generated Yet"
              description="Generate repository-grounded technical questions to simulate candidate interviews or practice code defenses."
              actionLabel="Generate Now"
              onAction={() => activeRepo && generateInterview(activeRepo._id)}
            />
          ) : (
            <div className="space-y-6">
              {filteredBrowseQuestions.map((q, idx) => {
                const isRevealed = Boolean(revealedAnswers[q._id]);
                return (
                  <Card key={q._id} className="p-6 space-y-4 bg-surface-card border-surface-border">
                    {/* Question Header */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono text-slate-500">QUESTION #{idx + 1}</span>
                          {getDifficultyBadge(q.difficulty)}
                          <Badge variant="neutral" size="sm">{q.topic}</Badge>
                        </div>
                        <h3 className="text-base font-semibold text-white pt-1 leading-snug">
                          {q.question}
                        </h3>
                      </div>
                    </div>

                    {/* Grounded Code Citation */}
                    <div className="p-3 rounded-lg bg-surface-base border border-surface-border space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                        <span className="flex items-center gap-1.5 text-proof-cyan">
                          <FileCode className="w-3.5 h-3.5" />
                          Repository File Reference:
                        </span>
                        <span className="text-slate-200">{q.fileCitation}</span>
                      </div>
                      {q.codeSnippet && (
                        <div className="p-2.5 rounded bg-obsidian-900 border border-surface-border text-xs font-mono text-slate-300 overflow-x-auto">
                          <code>{q.codeSnippet}</code>
                        </div>
                      )}
                    </div>

                    {/* Practice Response Area */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-slate-400">
                        Candidate Response / Defense Practice:
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Draft your explanation for why you structured this code this way..."
                        value={userDraftAnswers[q._id] || ''}
                        onChange={(e) =>
                          setUserDraftAnswers((prev) => ({ ...prev, [q._id]: e.target.value }))
                        }
                        className="w-full p-3 bg-obsidian-900 border border-surface-border rounded-md text-xs text-slate-100 placeholder:text-slate-500 font-mono focus:outline-none focus:border-proof-indigo transition-colors"
                      />
                    </div>

                    {/* Toggle Model Answer Button */}
                    <div className="pt-2 flex items-center justify-between border-t border-surface-border">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleAnswer(q._id)}
                        icon={isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      >
                        {isRevealed ? 'Hide Model Answer' : 'Reveal Model Answer & Rubric'}
                      </Button>

                      <span className="text-[11px] font-mono text-slate-500">
                        Staff-Level Rubric Included
                      </span>
                    </div>

                    {/* Collapsible Model Answer & Rubric Section */}
                    {isRevealed && (
                      <div className="mt-4 p-4 rounded-lg bg-surface-base border border-proof-indigo/30 space-y-3 animate-in fade-in duration-200">
                        <div className="flex items-center gap-1.5 text-xs font-mono text-proof-indigo font-semibold">
                          <Sparkles className="w-4 h-4" />
                          MODEL ANSWER
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          {q.modelAnswer}
                        </p>

                        <div className="pt-2 border-t border-surface-border space-y-2">
                          <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                            Interviewer Evaluation Criteria:
                          </span>
                          <ul className="space-y-1.5 text-xs text-slate-300">
                            {q.evaluationCriteria?.map((crit, cIdx) => (
                              <li key={cIdx} className="flex items-center gap-2">
                                <CheckCircle className="w-3.5 h-3.5 text-proof-emerald shrink-0" />
                                <span>{crit}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
