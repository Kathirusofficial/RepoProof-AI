import { Response } from 'express';
import { Interview } from '../models/Interview';
import { InterviewSession } from '../models/InterviewSession';
import { Repository } from '../models/Repository';
import { Skill } from '../models/Skill';
import { Analysis } from '../models/Analysis';
import { defaultGeminiService } from '../services/geminiService';
import { defaultGitHubService } from '../services/githubService';
import { defaultAnalysisService } from '../services/analysisService';
import { GeminiContextBuilder } from '../services/geminiContextBuilder';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middleware/auth';
import { logger } from '../utils/logger';
import { IInterviewSessionQuestion } from '../types';

/**
 * 1. Generate & Start an Interactive Interview Session
 * POST /api/v1/repositories/:id/interviews/generate OR POST /api/v1/interviews/generate
 */
export const createInterviewSession = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId || 'demo-user-id-001';
    const repositoryId = (req.params.id || req.body.repositoryId) as string;
    const { difficulty = 'mixed', category = 'all', analysisId } = req.body;

    if (!repositoryId) {
      sendError(res, 'MISSING_REPO_ID', 'Repository ID is required to generate interview session', 400);
      return;
    }

    let repo: any = null;
    try {
      repo = await Repository.findById(repositoryId);
    } catch {
      repo = defaultAnalysisService.getMemoryStore().repositories.get(repositoryId);
    }
    if (!repo) {
      repo = defaultAnalysisService.getMemoryStore().repositories.get(repositoryId);
    }
    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }

    // Ownership check (for non-demo repos in production)
    if (repo.userId && repo.userId.toString() !== userId && !repo.isDemo && process.env.NODE_ENV === 'production') {
      sendError(res, 'FORBIDDEN', 'You do not have permission to access this repository', 403);
      return;
    }

    // Fetch existing analysis and skills
    let analysis: any = null;
    try {
      analysis = analysisId
        ? await Analysis.findById(analysisId)
        : await Analysis.findOne({ repositoryId }).sort({ createdAt: -1 });
    } catch {
      analysis = defaultAnalysisService.getMemoryStore().analyses.get(repositoryId);
    }
    if (!analysis) {
      analysis = defaultAnalysisService.getMemoryStore().analyses.get(repositoryId);
    }

    let skills: any[] = [];
    try {
      skills = await Skill.find({ repositoryId });
    } catch {
      skills = defaultAnalysisService.getMemoryStore().skills.get(repositoryId) || [];
    }

    const { owner, repo: repoName } = defaultGitHubService.parseOwnerAndRepo(repo.fullName || `${repo.owner}/${repo.name}`);
    let filePaths: string[] = [];
    try {
      const treeResult = await defaultGitHubService.getRepositoryTree(owner, repoName, repo.defaultBranch || 'main');
      filePaths = (treeResult.tree || []).map((t) => t.path);
    } catch (err: any) {
      logger.warn(`Could not fetch git tree for interview generation (${err.message}). Using cached analysis files.`);
      filePaths = [
        ...(analysis?.detectedConfigFiles?.map((c: any) => c.path) || []),
        ...(analysis?.detectedAPIRoutes?.map((r: any) => r.file) || []),
      ];
      if (filePaths.length === 0) filePaths = ['package.json', 'src/index.ts'];
    }

    // Sample candidate files for ground truth
    const candidatePaths = filePaths
      .filter((p) => {
        const lower = p.toLowerCase();
        return (
          lower.endsWith('package.json') ||
          lower.includes('router') ||
          lower.includes('route') ||
          lower.includes('controller') ||
          lower.includes('server') ||
          lower.includes('app') ||
          lower.includes('test') ||
          lower.includes('model')
        );
      })
      .slice(0, 6);

    const keyFiles: Array<{ path: string; content: string }> = [];
    for (const p of candidatePaths) {
      try {
        const blob = await defaultGitHubService.getFileContent(owner, repoName, p, repo.defaultBranch || 'main');
        if (blob && blob.content) {
          keyFiles.push({ path: p, content: blob.content });
        }
      } catch {
        // Continue with available files
      }
    }

    // Build secure context
    const context = GeminiContextBuilder.buildRepositoryContext({
      repo: {
        name: repo.name,
        fullName: repo.fullName,
        owner: repo.owner,
        defaultBranch: repo.defaultBranch,
        description: repo.description,
        primaryLanguage: repo.primaryLanguage,
        starsCount: repo.starsCount,
        forksCount: repo.forksCount,
        languages: repo.languages,
      },
      analysis,
      fileTree: filePaths,
      keyFiles,
      verifiedSkills: skills,
    });

    // Generate code-grounded questions using Gemini
    const questions = await defaultGeminiService.generateCodeGroundedQuestions(context, repo.fullName, {
      difficulty,
      category,
      count: 4,
    });

    const sessionPayload = {
      repositoryId,
      userId,
      analysisId: analysis?._id,
      difficulty,
      category,
      status: 'active' as const,
      currentQuestionIndex: 0,
      questions,
    };

    let savedSession: any = null;
    try {
      savedSession = await InterviewSession.create(sessionPayload);
    } catch (err: any) {
      logger.warn(`Could not save interview session to MongoDB (${err.message}). Storing in memory.`);
      const mockId = `session_${Date.now()}`;
      savedSession = { _id: mockId, ...sessionPayload, createdAt: new Date() };
      defaultAnalysisService.getMemoryStore().interviewSessions.set(mockId, savedSession);
    }

    // Also seed individual questions into Interview collection for backward compatibility
    try {
      const legacyQuestions = questions.map((q) => ({
        analysisId: analysis?._id || 'analysis_default',
        repositoryId,
        userId,
        difficulty: q.difficulty,
        topic: q.category,
        question: q.question,
        fileCitation: q.fileCitation || '',
        codeSnippet: q.codeSnippet || '',
        modelAnswer: q.expectedAnswerPoints.join('. '),
        explanation: q.whyRelevant,
        evaluationCriteria: q.evaluationRubric.criteria,
      }));
      await Interview.insertMany(legacyQuestions);
    } catch {
      // Ignored
    }

    sendSuccess(res, savedSession, 'Interactive interview session generated successfully', 201);
  } catch (err: any) {
    logger.error(`Failed to create interview session: ${err.message}`);
    const statusCode = err.name === 'GeminiUnavailableError' ? 503 : 500;
    sendError(res, err.code || 'INTERVIEW_GEN_FAILED', err.message, statusCode);
  }
};

/**
 * 2. Get Interview Session Details
 * GET /api/v1/interviews/:id OR GET /api/v1/interviews/session/:id
 */
export const getInterviewSession = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;

    let session: any = null;
    try {
      session = await InterviewSession.findById(id).populate('repositoryId', 'name fullName primaryLanguage');
    } catch {
      session = defaultAnalysisService.getMemoryStore().interviewSessions.get(id);
    }
    if (!session) {
      session = defaultAnalysisService.getMemoryStore().interviewSessions.get(id);
    }

    if (!session) {
      sendError(res, 'SESSION_NOT_FOUND', 'Interview session not found', 404);
      return;
    }

    sendSuccess(res, session);
  } catch (err: any) {
    sendError(res, 'FETCH_SESSION_FAILED', err.message, 500);
  }
};

/**
 * 3. Submit an Answer to a Question in an Interview Session
 * POST /api/v1/interviews/:id/answer
 */
export const submitInterviewAnswer = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const sessionId = req.params.id as string;
    const { questionId, answer } = req.body;

    if (!answer || typeof answer !== 'string') {
      sendError(res, 'INVALID_INPUT', 'A candidate answer string is required', 400);
      return;
    }

    let session: any = null;
    try {
      session = await InterviewSession.findById(sessionId);
    } catch {
      session = defaultAnalysisService.getMemoryStore().interviewSessions.get(sessionId);
    }
    if (!session) {
      session = defaultAnalysisService.getMemoryStore().interviewSessions.get(sessionId);
    }

    if (!session) {
      sendError(res, 'SESSION_NOT_FOUND', 'Interview session not found', 404);
      return;
    }

    // Locate question in session
    const questionIndex = session.questions.findIndex(
      (q: any) => q._id?.toString() === questionId || q._id === questionId
    );

    const question = questionIndex >= 0 ? session.questions[questionIndex] : session.questions[session.currentQuestionIndex];

    if (!question) {
      sendError(res, 'QUESTION_NOT_FOUND', 'Question not found in this interview session', 404);
      return;
    }

    // Evaluate answer with Gemini AI
    const evaluation = await defaultGeminiService.evaluateInterviewAnswer(question, answer);

    // Update question record
    question.userAnswer = answer;
    question.score = evaluation.score;
    question.feedback = {
      whatWasCorrect: evaluation.whatWasCorrect,
      whatWasMissing: evaluation.whatWasMissing,
      improvedAnswer: evaluation.improvedAnswer,
      rubricBreakdown: evaluation.rubricBreakdown,
    };
    if (evaluation.followUpQuestion) {
      question.followUpQuestion = evaluation.followUpQuestion;
    }

    // Advance question index or complete session
    const isLastQuestion = questionIndex >= session.questions.length - 1 || session.currentQuestionIndex >= session.questions.length - 1;
    if (isLastQuestion) {
      session.status = 'completed';
      session.completedAt = new Date();

      // Calculate overall score
      const answeredQuestions = session.questions.filter((q: any) => typeof q.score === 'number');
      const totalScore = answeredQuestions.reduce((acc: number, q: any) => acc + (q.score || 0), 0);
      session.overallScore = answeredQuestions.length > 0 ? Math.round(totalScore / answeredQuestions.length) : evaluation.score;

      // Summary synthesis
      session.summary = {
        strengths: answeredQuestions.filter((q: any) => (q.score || 0) >= 75).map((q: any) => `${q.category}: Demonstrated solid comprehension`),
        areasForImprovement: answeredQuestions.filter((q: any) => (q.score || 0) < 75).map((q: any) => `${q.category}: Deepen trade-off analysis and edge-case handling`),
        feedbackOverview: `Candidate completed interview with an overall score of ${session.overallScore}/100. Evaluated against rigorous code-grounded rubrics.`,
      };
    } else {
      session.currentQuestionIndex = Math.min(session.questions.length - 1, session.currentQuestionIndex + 1);
    }

    // Save session
    try {
      await session.save();
    } catch {
      defaultAnalysisService.getMemoryStore().interviewSessions.set(sessionId, session);
    }

    sendSuccess(
      res,
      {
        evaluation,
        session,
        isSessionCompleted: session.status === 'completed',
        nextQuestionIndex: session.currentQuestionIndex,
      },
      'Candidate answer evaluated successfully'
    );
  } catch (err: any) {
    logger.error(`Failed to evaluate answer: ${err.message}`);
    const statusCode = err.name === 'GeminiUnavailableError' ? 503 : 500;
    sendError(res, err.code || 'ANSWER_EVAL_FAILED', err.message, statusCode);
  }
};

/**
 * 4. Get Final Results & Performance Breakdown
 * GET /api/v1/interviews/:id/results
 */
export const getInterviewSessionResults = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;

    let session: any = null;
    try {
      session = await InterviewSession.findById(id).populate('repositoryId', 'name fullName');
    } catch {
      session = defaultAnalysisService.getMemoryStore().interviewSessions.get(id);
    }
    if (!session) {
      session = defaultAnalysisService.getMemoryStore().interviewSessions.get(id);
    }

    if (!session) {
      sendError(res, 'SESSION_NOT_FOUND', 'Interview session not found', 404);
      return;
    }

    sendSuccess(res, {
      sessionId: session._id,
      repository: session.repositoryId,
      status: session.status,
      overallScore: session.overallScore || 0,
      summary: session.summary,
      totalQuestions: session.questions.length,
      answeredQuestionsCount: session.questions.filter((q: any) => q.userAnswer).length,
      questions: session.questions,
      completedAt: session.completedAt,
    });
  } catch (err: any) {
    sendError(res, 'FETCH_RESULTS_FAILED', err.message, 500);
  }
};

/**
 * Backward compatibility: Generate questions endpoint
 */
export const generateInterviewQuestions = createInterviewSession;

/**
 * Backward compatibility: Get questions by repository
 */
export const getQuestionsByRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const repoId = req.params.repoId as string;

    let questions: any[] = [];
    try {
      questions = await Interview.find({ repositoryId: repoId });
    } catch {
      questions = defaultAnalysisService.getMemoryStore().interviews.get(repoId) || [];
    }

    sendSuccess(res, questions);
  } catch (err: any) {
    sendError(res, 'FETCH_INTERVIEW_FAILED', err.message, 500);
  }
};

/**
 * Backward compatibility: Get single question answer
 */
export const getQuestionAnswer = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;

    let question: any = null;
    try {
      question = await Interview.findById(id);
    } catch {
      const memStore = defaultAnalysisService.getMemoryStore();
      for (const list of memStore.interviews.values()) {
        const found = list.find((q) => q._id === id);
        if (found) {
          question = found;
          break;
        }
      }
    }

    if (!question) {
      sendError(res, 'QUESTION_NOT_FOUND', 'Interview question not found', 404);
      return;
    }

    sendSuccess(res, {
      id: question._id,
      modelAnswer: question.modelAnswer,
      explanation: question.explanation,
      evaluationCriteria: question.evaluationCriteria,
    });
  } catch (err: any) {
    sendError(res, 'FETCH_ANSWER_FAILED', err.message, 500);
  }
};
