import crypto from 'crypto';
import { Report } from '../models/Report';
import { Analysis } from '../models/Analysis';
import { Skill } from '../models/Skill';
import { Repository } from '../models/Repository';
import { User } from '../models/User';
import { InterviewSession } from '../models/InterviewSession';
import {
  IReport,
  IReportDeveloperProfile,
  IReportRepositoryDetails,
  IReportAssessment,
} from '../types';

/**
 * Non-destructive display-layer sanitization for reports.
 * Removes provider/model branding from user-facing summary, architecture,
 * and insight fields without modifying persisted MongoDB documents.
 */
export function sanitizeReportText(text?: string): string {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/live\s+Gemini\s+AI\s+observations\s*\([^)]*\)/gi, 'deep repository analysis observations')
    .replace(/live\s+Gemini\s+AI\s+observations/gi, 'deep repository analysis observations')
    .replace(/Gemini\s+AI\s+architecture\s+analysis\s+has\s+not\s+been\s+executed\s+for\s+this\s+report\s+yet\.?/gi, 'Deep repository architecture analysis has not been executed for this report yet.')
    .replace(/Gemini\s+AI\s+analysis\s+not\s+yet\s+run/gi, 'deep repository analysis not yet run')
    .replace(/Google\s+Gemini\s+API/gi, 'repository analysis engine')
    .replace(/Google\s+Gemini/gi, 'Repository Analysis')
    .replace(/Gemini\s+AI/gi, 'Repository Analysis')
    .replace(/\s*\(gemini-[^)]*\)/gi, '')
    .replace(/\bgemini-[a-z0-9.\-]+\b/gi, 'Repository Analysis');
}

export function sanitizeReportForDisplay<T = any>(raw: T): T {
  if (!raw || typeof raw !== 'object') return raw;
  const obj: any = { ...(raw as any) };

  if (obj.summary && typeof obj.summary === 'object') {
    obj.summary = {
      ...obj.summary,
      executiveSummary: sanitizeReportText(obj.summary.executiveSummary),
    };
  }

  if (obj.assessment && typeof obj.assessment === 'object') {
    const assessment = { ...obj.assessment };
    if (assessment.architectureUnderstanding && typeof assessment.architectureUnderstanding === 'object') {
      assessment.architectureUnderstanding = {
        ...assessment.architectureUnderstanding,
        observations: sanitizeReportText(assessment.architectureUnderstanding.observations),
      };
    }
    if (typeof assessment.methodologyNote === 'string') {
      assessment.methodologyNote = assessment.methodologyNote
        .replace(/AI-Inferred observations/gi, 'Repository Analysis observations');
    }
    obj.assessment = assessment;
  }

  if (obj.verificationCategories && typeof obj.verificationCategories === 'object') {
    const cats = { ...obj.verificationCategories };
    if (Array.isArray(cats.aiInferred)) {
      cats.aiInferred = cats.aiInferred.map((item: any) => ({
        ...item,
        title:
          item?.title === 'AI-Observed Engineering Strength'
            ? 'Engineering Strength Observation'
            : sanitizeReportText(item?.title),
        description: sanitizeReportText(item?.description),
        source:
          !item?.source || /gemini|google|model/i.test(String(item.source))
            ? 'Repository Analysis'
            : item.source,
      }));
    }
    obj.verificationCategories = cats;
  }

  if (obj.geminiAnalysisSummary && typeof obj.geminiAnalysisSummary === 'object') {
    const { modelUsed: _omittedModel, ...restSummary } = obj.geminiAnalysisSummary;
    obj.geminiAnalysisSummary = {
      ...restSummary,
      projectPurpose: sanitizeReportText(restSummary.projectPurpose),
      architectureOverview: sanitizeReportText(restSummary.architectureOverview),
    };
  }

  return obj as T;
}

export class ReportService {
  /**
   * Generates a new comprehensive, evidence-grounded Developer Proof Report
   * backed exclusively by persisted MongoDB records.
   */
  public async generateReport(params: {
    userId: string;
    repositoryId?: string;
    analysisId?: string;
  }): Promise<IReport> {
    const { userId } = params;
    let repositoryId = params.repositoryId;
    let analysisId = params.analysisId;

    // 1. Resolve Analysis & verify ownership
    let analysis: any = null;
    if (analysisId) {
      analysis = await Analysis.findById(analysisId);
    } else if (repositoryId) {
      analysis = await Analysis.findOne({ repositoryId, userId }).sort({ createdAt: -1 });
    }

    if (!analysis) {
      const err: any = new Error('Analysis record not found. Please run repository analysis first.');
      err.status = 404;
      throw err;
    }

    if (analysis.userId.toString() !== userId) {
      const err: any = new Error('UNAUTHORIZED_REPORT_ACCESS');
      err.status = 403;
      throw err;
    }

    analysisId = analysis._id.toString();
    repositoryId = analysis.repositoryId.toString();

    // 2. Fetch Repository & verify ownership
    const repo = await Repository.findById(repositoryId);
    if (!repo) {
      const err: any = new Error('Parent repository not found.');
      err.status = 404;
      throw err;
    }
    if (repo.userId.toString() !== userId) {
      const err: any = new Error('UNAUTHORIZED_REPORT_ACCESS');
      err.status = 403;
      throw err;
    }

    const repoName = repo.name;
    const repoFullName = repo.fullName;
    const defaultBranch = repo.defaultBranch || 'main';

    // 3. Fetch real User / Developer Profile
    const user = await User.findById(userId);
    if (!user) {
      const err: any = new Error('Authenticated user profile not found.');
      err.status = 404;
      throw err;
    }

    const developerProfile: IReportDeveloperProfile = {
      name: user.name,
      githubUsername: user.githubUsername || repo.owner,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
    };

    // 4. Fetch persisted Skills with Code Evidence
    const skills = await Skill.find({
      userId,
      $or: [{ repositoryId }, { analysisId }],
    });

    // 5. Fetch persisted Interview Sessions
    const interviewSessions = await InterviewSession.find({
      userId,
      $or: [{ repositoryId }, { analysisId }],
    }).sort({ createdAt: -1 });

    // 6. Construct Verification Categories (Strictly Segregated)
    const isDocumentationOrManifest = (filePath: string) => {
      const lower = (filePath || '').toLowerCase();
      const isDoc =
        /\.(md|markdown|mdown|mkd|rst|txt|adoc|asciidoc|pdf|docx|html|htm)$/i.test(lower) ||
        lower.includes('readme') ||
        lower.includes('license') ||
        lower.includes('changelog');
      const isManifest =
        /\.(json|yaml|yml|toml|xml|ini|env|lock|properties)$/i.test(lower) ||
        lower.endsWith('dockerfile') ||
        lower.endsWith('makefile');
      return isDoc || isManifest;
    };

    const codeVerified: any[] = [];
    const manifestFromSkills: any[] = [];

    for (const s of skills) {
      if (s.verificationStatus === 'detected_unverified') {
        manifestFromSkills.push({
          name: s.skillName,
          version: 'detected',
          sourceFile: s.evidenceList?.[0]?.filePath || 'manifest',
          category: s.category || 'manifest-dependency',
        });
        continue;
      }

      const validCodeEvidence = (s.evidenceList || []).filter(
        (e: any) => !isDocumentationOrManifest(e.filePath)
      );

      if (validCodeEvidence.length > 0) {
        codeVerified.push({
          skillName: s.skillName,
          category: s.category || 'engineering',
          confidenceScore: s.confidenceScore,
          proficiencyLevel: s.proficiencyLevel,
          evidenceList: validCodeEvidence.map((e: any) => ({
            filePath: e.filePath,
            lineStart: e.lineStart,
            lineEnd: e.lineEnd,
            codeSnippet: e.codeSnippet,
            explanation: e.explanation,
            githubUrl: `https://github.com/${repoFullName}/blob/${defaultBranch}/${e.filePath}#L${e.lineStart}-L${e.lineEnd}`,
          })),
        });
      } else {
        const isDocOnly = (s.evidenceList || []).every((e: any) =>
          /\.(md|markdown|txt|rst)$/i.test(e.filePath || '')
        );
        if (!isDocOnly && s.evidenceList?.length) {
          manifestFromSkills.push({
            name: s.skillName,
            version: 'detected',
            sourceFile: s.evidenceList[0].filePath,
            category: s.category || 'manifest-dependency',
          });
        }
      }
    }

    // Manifest-Detected Technologies
    const manifestDetected: Array<{ name: string; version?: string; sourceFile: string; category: string }> = [
      ...manifestFromSkills,
    ];
    if (analysis.detectedFrameworks) {
      for (const f of analysis.detectedFrameworks) {
        manifestDetected.push({
          name: f.name,
          version: f.version || 'detected',
          sourceFile: 'manifest / config file',
          category: 'framework',
        });
      }
    }
    if (analysis.detectedConfigFiles) {
      for (const c of analysis.detectedConfigFiles) {
        manifestDetected.push({
          name: c.name,
          sourceFile: c.path,
          category: c.category || 'configuration',
        });
      }
    }

    // Repository Analysis Insights (only populated when live deep analysis actually ran)
    const aiInferred: Array<{ title: string; description: string; category: string; source: string }> = [];
    const hasCompletedAI = analysis.aiAnalysis?.status === 'completed';
    const modelUsed = hasCompletedAI ? analysis.aiAnalysis.modelUsed : undefined;

    if (hasCompletedAI && modelUsed) {
      if (analysis.aiAnalysis.projectPurpose) {
        aiInferred.push({
          title: 'Project Purpose & Domain Context',
          description: analysis.aiAnalysis.projectPurpose,
          category: 'architecture',
          source: 'Repository Analysis',
        });
      }
      if (analysis.aiAnalysis.architectureOverview) {
        aiInferred.push({
          title: 'High-Level Architecture Design',
          description: analysis.aiAnalysis.architectureOverview,
          category: 'architecture',
          source: 'Repository Analysis',
        });
      }
      if (analysis.aiAnalysis.technicalStrengths) {
        for (const str of analysis.aiAnalysis.technicalStrengths) {
          aiInferred.push({
            title: 'Engineering Strength Observation',
            description: str,
            category: 'strengths',
            source: 'Repository Analysis',
          });
        }
      }
      if (analysis.aiAnalysis.apiDesignObservations) {
        aiInferred.push({
          title: 'API Design Patterns',
          description: analysis.aiAnalysis.apiDesignObservations,
          category: 'api',
          source: 'Repository Analysis',
        });
      }
    }

    // Weaknesses / Needs Manual Review
    const needsManualReview: any[] = [];
    if (analysis.weaknesses) {
      for (const w of analysis.weaknesses) {
        needsManualReview.push({
          title: w.title,
          severity: w.severity || 'medium',
          category: w.category || 'code-quality',
          description: w.description,
          whyItMatters: w.whyItMatters,
          location: w.location,
          verbatimSnippet: w.verbatimSnippet,
          recommendation: w.recommendation,
          confidence: w.confidence,
          status: w.isConfirmed ? 'confirmed-observation' : 'needs-manual-review',
        });
      }
    }

    // 7. Compute Transparent Assessment
    const domainsSet = new Set<string>();
    skills.forEach((s) => domainsSet.add(s.category));
    if (manifestDetected.length > 0) domainsSet.add('dependency-management');
    if (analysis.detectedAPIRoutes?.length > 0) domainsSet.add('api-engineering');
    if (analysis.detectedTestingFrameworks?.length > 0) domainsSet.add('testing-automation');

    const totalFiles = analysis.fileTreeSummary?.totalFiles || 0;
    const totalLines = analysis.fileTreeSummary?.totalLines || 0;
    const routeCount = analysis.detectedAPIRoutes?.length || 0;

    let interviewPerf: any = undefined;
    if (interviewSessions.length > 0) {
      const latestSession = interviewSessions[0];
      const questions = latestSession.questions || [];
      const answeredQuestions = questions.filter((q: any) => typeof q.score === 'number');
      const avgScore =
        answeredQuestions.length > 0
          ? Math.round(
              answeredQuestions.reduce((acc: number, q: any) => acc + q.score, 0) /
                answeredQuestions.length
            )
          : latestSession.overallScore || 0;

      interviewPerf = {
        sessionsCount: interviewSessions.length,
        totalQuestions: questions.length,
        averageScore: avgScore,
        summary: `Completed ${answeredQuestions.length}/${questions.length} rubric-graded technical questions grounded in ${repoName} source code with an average score of ${avgScore}/100.`,
        topicsCovered: Array.from(new Set(questions.map((q: any) => q.category))),
        questions: questions.map((q: any) => ({
          question: q.question,
          difficulty: q.difficulty,
          score: q.score,
          fileCitation: q.fileCitation,
          whatWasCorrect: q.feedback?.whatWasCorrect,
          improvedAnswer: q.feedback?.improvedAnswer,
        })),
      };
    }

    const assessment: IReportAssessment = {
      technicalBreadth: {
        score: Math.min(100, domainsSet.size * 18),
        description: `Detected technical signals across ${domainsSet.size} distinct software engineering domains.`,
        domains: Array.from(domainsSet),
      },
      complexityIndicators: {
        score: Math.min(100, Math.round(totalFiles * 0.4 + routeCount * 2)),
        totalFiles,
        totalLines,
        routeCount,
        architectureTiers:
          routeCount > 0 ? 'Multi-Tier (Routes / Handlers / Modules)' : 'Library / Modular',
        explanation: `Evaluated ${totalFiles} repository files (${totalLines.toLocaleString()} sampled lines) and ${routeCount} detected API routes.`,
      },
      architectureUnderstanding: {
        pattern: analysis.detectedArchitecture?.pattern || 'Not Determined',
        description: analysis.detectedArchitecture?.description || 'Run static analysis to detect architecture patterns.',
        observations:
          (hasCompletedAI && analysis.aiAnalysis?.architectureOverview) ||
          'Deep repository architecture analysis has not been executed for this report yet.',
      },
      testingEvidence: {
        hasTests: (analysis.detectedTestingFrameworks?.length || 0) > 0,
        frameworks: (analysis.detectedTestingFrameworks || []).map((t: any) => t.name),
        testFileCount: (analysis.detectedConfigFiles || []).filter((c: any) => c.category === 'testing').length,
        observation:
          (analysis.detectedTestingFrameworks?.length || 0) > 0
            ? `Automated testing frameworks detected (${(analysis.detectedTestingFrameworks || []).map((t: any) => t.name).join(', ')}).`
            : 'No dedicated testing framework detected in scanned files.',
      },
      securityObservations: {
        observation: analysis.detectedAuthPatterns?.length
          ? `Authentication patterns identified: ${analysis.detectedAuthPatterns.map((a: any) => a.pattern).join(', ')}.`
          : 'No authentication patterns detected in scanned files.',
        authPatternFound: Boolean(analysis.detectedAuthPatterns?.length),
        inputValidationObservation: needsManualReview.length
          ? `${needsManualReview.length} finding(s) documented in review recommendations.`
          : 'No security/validation issues reported in scanned subset.',
      },
      interviewPerformance: interviewPerf,
      methodologyNote:
        'RepoProof AI transparently separates Code-Verified source evidence, Manifest-Detected dependencies, Repository Analysis observations, and Needs-Manual-Review items. It does NOT invent employability scores or claim authorship.',
    };

    const reportSlug = `${repoName.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString(36)}`;
    // Generate initial non-public placeholder token only when enabling share; for unique index store a CSPRNG token while keeping isPublic: false
    const shareableToken = crypto.randomBytes(24).toString('hex');
    const reportId = `rpt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

    const repositoryDetails: IReportRepositoryDetails = {
      name: repoName,
      fullName: repoFullName,
      owner: repo.owner,
      htmlUrl: repo.htmlUrl,
      description: repo.description || '',
      primaryLanguage: repo.primaryLanguage || 'Unknown',
      starsCount: repo.starsCount || 0,
      forksCount: repo.forksCount || 0,
      defaultBranch,
      languages: repo.languages || [],
      analyzedCommitSha: analysis.commitSha,
      lastAnalyzedAt: analysis.completedAt || new Date(),
    };

    const primaryStack = (repo.languages || []).map((l: any) => l.name).slice(0, 5);
    if (primaryStack.length === 0 && repo.primaryLanguage) primaryStack.push(repo.primaryLanguage);

    const reportPayload: any = {
      _id: reportId,
      userId,
      analysisId,
      repositoryId,
      reportSlug,
      shareableToken,
      isPublic: false,
      overallScore: assessment.technicalBreadth.score,
      developerProfile,
      repositoryDetails,
      summary: {
        headline: `Developer Proof Report: ${repoFullName}`,
        executiveSummary: `Evidence-based assessment for ${repoFullName}. Grounded in ${codeVerified.length} code-verified skills, ${manifestDetected.length} manifest-detected technologies${hasCompletedAI ? ', and deep repository analysis observations' : ' (deep repository analysis not yet run)'}.`,
        topStrengths: codeVerified.slice(0, 4).map((c) => c.skillName),
        primaryStack,
      },
      verificationCategories: {
        codeVerified,
        manifestDetected,
        aiInferred,
        needsManualReview,
      },
      assessment,
      geminiAnalysisSummary: hasCompletedAI
        ? {
            projectPurpose: analysis.aiAnalysis.projectPurpose,
            architectureOverview: analysis.aiAnalysis.architectureOverview,
            technicalStrengths: analysis.aiAnalysis.technicalStrengths || [],
            areasForImprovement: analysis.aiAnalysis.areasForImprovement || [],
            modelUsed,
          }
        : undefined,
      apiRoutes: analysis.detectedAPIRoutes || [],
      isOutdated: false,
      generatedAt: new Date(),
    };

    const savedReport = await Report.create(reportPayload);
    const returnReport: any = savedReport.toObject();
    if (!returnReport.isPublic) {
      delete returnReport.shareableToken;
    }

    return sanitizeReportForDisplay(returnReport);
  }

  /**
   * Retrieves a report by ID or Slug. Enforces strict ownership for private reports.
   */
  public async getReportById(idOrSlug: string, userId: string): Promise<IReport | null> {
    const report =
      (await Report.findById(idOrSlug)) || (await Report.findOne({ reportSlug: idOrSlug }));

    if (!report) return null;

    if (report.userId.toString() !== userId) {
      return null;
    }

    const reportObj: any = report.toObject();
    if (!reportObj.isPublic) {
      delete reportObj.shareableToken;
    }

    return sanitizeReportForDisplay(reportObj);
  }

  /**
   * Retrieves a public verification report by its active 48-char hex share token.
   */
  public async getPublicReportByToken(token: string): Promise<IReport | null> {
    if (!token || typeof token !== 'string' || !/^[a-f0-9]{48}$/i.test(token)) {
      return null;
    }

    const report = await Report.findOne({ shareableToken: token, isPublic: true });
    if (!report) return null;

    const sanitized: any = {
      _id: report._id,
      reportSlug: report.reportSlug,
      shareableToken: report.shareableToken,
      isPublic: true,
      generatedAt: report.generatedAt || report.createdAt,
      developerProfile: {
        name: report.developerProfile?.name,
        githubUsername: report.developerProfile?.githubUsername,
        avatarUrl: report.developerProfile?.avatarUrl,
        bio: report.developerProfile?.bio,
      },
      repositoryDetails: {
        name: report.repositoryDetails?.name,
        fullName: report.repositoryDetails?.fullName,
        owner: report.repositoryDetails?.owner,
        htmlUrl: report.repositoryDetails?.htmlUrl,
        description: report.repositoryDetails?.description,
        primaryLanguage: report.repositoryDetails?.primaryLanguage,
        starsCount: report.repositoryDetails?.starsCount,
        forksCount: report.repositoryDetails?.forksCount,
        defaultBranch: report.repositoryDetails?.defaultBranch,
        languages: report.repositoryDetails?.languages,
      },
      summary: report.summary,
      verificationCategories: report.verificationCategories,
      assessment: report.assessment,
      geminiAnalysisSummary: report.geminiAnalysisSummary,
      apiRoutes: report.apiRoutes,
      isOutdated: report.isOutdated,
    };

    return sanitizeReportForDisplay(sanitized);
  }

  /**
   * Lists all reports owned by the authenticated user.
   */
  public async listUserReports(userId: string, repositoryId?: string): Promise<IReport[]> {
    const query: Record<string, any> = { userId };
    if (repositoryId) query.repositoryId = repositoryId;

    const reports = await Report.find(query).sort({ createdAt: -1 });

    return reports.map((r) => {
      const obj: any = r.toObject();
      if (!obj.isPublic) {
        delete obj.shareableToken;
      }
      return sanitizeReportForDisplay(obj);
    });
  }

  /**
   * Toggles the public share status of a report.
   * Enabling always issues a fresh CSPRNG 48-char hex token.
   * Disabling immediately revokes and rotates the stored token.
   */
  public async toggleShare(
    reportId: string,
    userId: string,
    isPublic: boolean
  ): Promise<IReport | null> {
    const report =
      (await Report.findById(reportId)) || (await Report.findOne({ reportSlug: reportId }));

    if (!report) return null;

    if (report.userId.toString() !== userId) {
      throw new Error('UNAUTHORIZED_REPORT_ACCESS');
    }

    // Rotate token on both enable AND disable so revoked tokens can never be reused
    const newToken = crypto.randomBytes(24).toString('hex');
    const updated = await Report.findByIdAndUpdate(
      report._id,
      {
        isPublic,
        shareableToken: newToken,
      },
      { new: true }
    );

    if (!updated) return null;
    const obj: any = updated.toObject();
    if (!obj.isPublic) {
      delete obj.shareableToken;
    }
    return sanitizeReportForDisplay(obj);
  }
}

export const defaultReportService = new ReportService();
