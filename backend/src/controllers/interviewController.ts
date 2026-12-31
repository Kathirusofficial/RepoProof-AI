import { Response } from 'express';
import { Interview } from '../models/Interview';
import { InterviewSession } from '../models/InterviewSession';
import { Repository } from '../models/Repository';
import { Skill } from '../models/Skill';
import { Analysis } from '../models/Analysis';
import { defaultGeminiService } from '../services/geminiService';
import { defaultGitHubService } from '../services/githubService';
import { GeminiContextBuilder } from '../services/geminiContextBuilder';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

/**
 * 1. Generate & Start an Interactive Interview Session
 * POST /api/v1/repositories/:id/interviews/generate OR POST /api/v1/interviews/generate
 */
export const createInterviewSession = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const repositoryId = (req.params.id || req.body.repositoryId) as string;
    const { difficulty = 'mixed', category = 'all', analysisId } = req.body;

    if (!repositoryId) {
      sendError(res, 'MISSING_REPO_ID', 'Repository ID is required to generate interview session', 400);
      return;
    }

    const repo = await Repository.findById(repositoryId);
    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }

    if (repo.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to access this repository', 403);
      return;
    }

    if (!defaultGeminiService.isConfigured()) {
      sendError(
        res,
        'GEMINI_API_KEY_NOT_CONFIGURED',
        'Google Gemini API key is not configured on the backend. Set GEMINI_API_KEY to generate code-grounded interviews.',
        503
      );
      return;
    }

    const analysis = analysisId
      ? await Analysis.findOne({ _id: analysisId, userId })
      : await Analysis.findOne({ repositoryId, userId }).sort({ createdAt: -1 });

    const skills = await Skill.find({ repositoryId, userId });

    const { owner, repo: repoName } = defaultGitHubService.parseOwnerAndRepo(
      repo.fullName || `${repo.owner}/${repo.name}`
    );

    const treeResult = await defaultGitHubService.getRepositoryTree(
      owner,
      repoName,
      repo.defaultBranch || 'main'
    );
    const filePaths = (treeResult.tree || []).map((t) => t.path);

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
      const blob = await defaultGitHubService.getFileContent(
        owner,
        repoName,
        p,
        repo.defaultBranch || 'main'
      );
      if (blob && blob.content) {
        keyFiles.push({ path: p, content: blob.content });
      }
    }

    if (keyFiles.length === 0) {
      sendError(
        res,
        'SOURCE_CONTEXT_UNAVAILABLE',
        `Unable to retrieve source files from GitHub for "${repo.fullName}". Cannot generate grounded interview questions without real code.`,
        502
      );
      return;
    }

    const context = GeminiContextBuilder.buildRepositoryContext({
      repo: {
        name: repo.name,
        fullName: repo.fullName,
        owner: repo.owner,
        defaultBranch: repo.defaultBranch,
        description: repo.description || '',
        primaryLanguage: repo.primaryLanguage || 'Unknown',
        starsCount: repo.starsCount,
        forksCount: repo.forksCount,
        languages: repo.languages,
      },
      analysis: analysis ? (analysis.toObject() as any) : undefined,
      fileTree: filePaths,
      keyFiles,
      verifiedSkills: skills.map((s) => s.toObject() as any),
    });

    const questions = await defaultGeminiService.generateCodeGroundedQuestions(
      context,
      repo.fullName,
      { difficulty, category, count: 4 }
    );

    const savedSession = await InterviewSession.create({
      repositoryId,
      userId,
      analysisId: analysis?._id ? analysis._id.toString() : undefined,
      difficulty,
      category,
      status: 'active',
      currentQuestionIndex: 0,
      questions,
    });

    if (analysis?._id) {
      const legacyQuestions = questions.map((q) => ({
        analysisId: analysis._id,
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
    }

    sendSuccess(res, savedSession, 'Interactive interview session generated successfully', 201);
  } catch (err: any) {
    logger.error(`Failed to create interview session: ${err.message}`);
    const statusCode =
      err.name === 'GeminiUnavailableError'
        ? err.code === 'GEMINI_RATE_LIMITED'
          ? 429
          : 503
        : /rate limit/i.test(err.message)
        ? 429
        : 500;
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
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const session = await InterviewSession.findById(id).populate(
      'repositoryId',
      'name fullName primaryLanguage'
    );

    if (!session) {
      sendError(res, 'SESSION_NOT_FOUND', 'Interview session not found', 404);
      return;
    }

    if (session.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to access this interview session', 403);
      return;
    }

    sendSuccess(res, session);
  } catch (err: any) {
    if (err.name === 'CastError') {
      sendError(res, 'SESSION_NOT_FOUND', 'Interview session not found', 404);
      return;
    }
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
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const { questionId, answer } = req.body;
    if (!answer || typeof answer !== 'string') {
      sendError(res, 'INVALID_INPUT', 'A candidate answer string is required', 400);
      return;
    }

    const session = await InterviewSession.findById(sessionId);
    if (!session) {
      sendError(res, 'SESSION_NOT_FOUND', 'Interview session not found', 404);
      return;
    }

    if (session.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to modify this interview session', 403);
      return;
    }

    const questionIndex = session.questions.findIndex(
      (q: any) => q._id?.toString() === questionId || q._id === questionId
    );
    const question =
      questionIndex >= 0 ? session.questions[questionIndex] : session.questions[session.currentQuestionIndex];

    if (!question) {
      sendError(res, 'QUESTION_NOT_FOUND', 'Question not found in this interview session', 404);
      return;
    }

    const evaluation = await defaultGeminiService.evaluateInterviewAnswer(question, answer);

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

    const isLastQuestion =
      questionIndex >= session.questions.length - 1 ||
      session.currentQuestionIndex >= session.questions.length - 1;
    if (isLastQuestion) {
      session.status = 'completed';
      session.completedAt = new Date();

      const answeredQuestions = session.questions.filter((q: any) => typeof q.score === 'number');
      const totalScore = answeredQuestions.reduce((acc: number, q: any) => acc + (q.score || 0), 0);
      session.overallScore =
        answeredQuestions.length > 0 ? Math.round(totalScore / answeredQuestions.length) : evaluation.score;

      session.summary = {
        strengths: answeredQuestions
          .filter((q: any) => (q.score || 0) >= 75)
          .map((q: any) => `${q.category}: Score ${q.score}/100`),
        areasForImprovement: answeredQuestions
          .filter((q: any) => (q.score || 0) < 75)
          .map((q: any) => `${q.category}: Score ${q.score}/100 — review expected points and trade-offs`),
        feedbackOverview: `Completed interview with an overall score of ${session.overallScore}/100 across ${answeredQuestions.length} graded questions.`,
      };
    } else {
      session.currentQuestionIndex = Math.min(
        session.questions.length - 1,
        session.currentQuestionIndex + 1
      );
    }

    await session.save();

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
    const statusCode =
      err.name === 'GeminiUnavailableError'
        ? err.code === 'GEMINI_RATE_LIMITED'
          ? 429
          : 503
        : err.name === 'CastError'
        ? 404
        : 500;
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
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const session = await InterviewSession.findById(id).populate('repositoryId', 'name fullName');
    if (!session) {
      sendError(res, 'SESSION_NOT_FOUND', 'Interview session not found', 404);
      return;
    }

    if (session.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to view these interview results', 403);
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
    if (err.name === 'CastError') {
      sendError(res, 'SESSION_NOT_FOUND', 'Interview session not found', 404);
      return;
    }
    sendError(res, 'FETCH_RESULTS_FAILED', err.message, 500);
  }
};

export const generateInterviewQuestions = createInterviewSession;

export const getQuestionsByRepository = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const repoId = req.params.repoId as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const repo = await Repository.findById(repoId);
    if (!repo) {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    if (repo.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to access this repository', 403);
      return;
    }

    const questions = await Interview.find({ repositoryId: repoId, userId }).sort({ createdAt: -1 });
    sendSuccess(res, questions);
  } catch (err: any) {
    if (err.name === 'CastError') {
      sendError(res, 'REPO_NOT_FOUND', 'Repository not found', 404);
      return;
    }
    sendError(res, 'FETCH_INTERVIEW_FAILED', err.message, 500);
  }
};

export const getQuestionAnswer = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    if (!userId) {
      sendError(res, 'UNAUTHORIZED', 'Authentication is required', 401);
      return;
    }

    const question = await Interview.findById(id);
    if (!question) {
      sendError(res, 'QUESTION_NOT_FOUND', 'Interview question not found', 404);
      return;
    }
    if (question.userId.toString() !== userId) {
      sendError(res, 'FORBIDDEN', 'You do not have permission to access this question', 403);
      return;
    }

    sendSuccess(res, {
      id: question._id,
      modelAnswer: question.modelAnswer,
      explanation: question.explanation,
      evaluationCriteria: question.evaluationCriteria,
    });
  } catch (err: any) {
    if (err.name === 'CastError') {
      sendError(res, 'QUESTION_NOT_FOUND', 'Interview question not found', 404);
      return;
    }
    sendError(res, 'FETCH_ANSWER_FAILED', err.message, 500);
  }
};
