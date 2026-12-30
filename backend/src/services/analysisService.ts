import { GitHubService, defaultGitHubService } from './githubService';
import { defaultIntelligenceEngine, FetchedFile } from './intelligenceEngine';
import { defaultGeminiService } from './geminiService';
import { GeminiContextBuilder } from './geminiContextBuilder';
import { WeaknessValidator } from './weaknessValidator';
import { Analysis } from '../models/Analysis';
import { Skill } from '../models/Skill';
import { Repository } from '../models/Repository';
import { logger } from '../utils/logger';
import { IAnalysis, ISkill, IAIAnalysisData, IWeaknessItem } from '../types';

export class AnalysisService {
  private github: GitHubService;

  constructor(github?: GitHubService) {
    this.github = github || defaultGitHubService;
  }

  public async runAnalysis(
    repositoryId: string,
    userId: string,
    branch?: string
  ): Promise<{ analysis: any; skills: any[] }> {
    logger.info(`Starting real repository static intelligence analysis for repo: ${repositoryId}, user: ${userId}`);

    const repo = await Repository.findById(repositoryId);
    if (!repo) {
      const err: any = new Error(`Repository with ID "${repositoryId}" not found.`);
      err.status = 404;
      throw err;
    }

    if (repo.userId.toString() !== userId) {
      const err: any = new Error('You do not have permission to analyze this repository.');
      err.status = 403;
      throw err;
    }

    const { owner, repo: repoName } = this.github.parseOwnerAndRepo(
      repo.fullName || `${repo.owner}/${repo.name}`
    );
    const targetBranch = branch || repo.defaultBranch || 'main';

    // 1. Fetch actual repository tree from GitHub REST API (no hardcoded fallback)
    const treeResult = await this.github.getRepositoryTree(owner, repoName, targetBranch);
    const tree = treeResult.tree;
    const filePaths = tree.map((t) => t.path);

    // 2. Intelligently select key candidate files to inspect (up to 12–16 relevant files)
    const priorityKeywords = [
      'package.json',
      'requirements.txt',
      'pyproject.toml',
      'go.mod',
      'cargo.toml',
      'pom.xml',
      'dockerfile',
      'docker-compose',
      'tsconfig.json',
    ];

    const isPriorityManifest = (p: string) => {
      const lower = p.toLowerCase();
      const filename = lower.split('/').pop() || '';
      return priorityKeywords.some((kw) => filename === kw || filename.startsWith(kw));
    };

    const isRouteOrController = (p: string) => {
      const lower = p.toLowerCase();
      return (
        lower.includes('route') ||
        lower.includes('router') ||
        lower.includes('controller') ||
        lower.includes('handler') ||
        lower.includes('api/')
      );
    };

    const isModelOrSchema = (p: string) => {
      const lower = p.toLowerCase();
      return (
        lower.includes('model') ||
        lower.includes('schema') ||
        lower.includes('entity') ||
        lower.endsWith('.prisma')
      );
    };

    const isEntryPoint = (p: string) => {
      const lower = p.toLowerCase();
      return (
        lower.startsWith('src/index') ||
        lower.startsWith('src/app') ||
        lower.startsWith('src/main') ||
        lower.startsWith('lib/express') ||
        lower.startsWith('lib/application') ||
        lower.startsWith('lib/router') ||
        lower === 'index.ts' ||
        lower === 'index.js' ||
        lower === 'app.ts' ||
        lower === 'app.js' ||
        lower === 'main.go' ||
        lower === 'main.py' ||
        lower === 'app.py'
      );
    };

    const isTestFile = (p: string) => {
      const lower = p.toLowerCase();
      return (
        lower.includes('test') ||
        lower.includes('spec') ||
        lower.endsWith('.test.ts') ||
        lower.endsWith('.test.js')
      );
    };

    const manifests = filePaths.filter(isPriorityManifest).slice(0, 3);
    const routes = filePaths.filter(isRouteOrController).slice(0, 4);
    const entryPoints = filePaths.filter(isEntryPoint).slice(0, 3);
    const models = filePaths.filter(isModelOrSchema).slice(0, 2);
    const tests = filePaths.filter(isTestFile).slice(0, 2);
    const coreSourceFiles = filePaths
      .filter(
        (p) =>
          /\.(ts|tsx|js|jsx|py|go|rs|java|rb|php)$/i.test(p) &&
          !p.toLowerCase().includes('test')
      )
      .slice(0, 4);

    const candidateSet = new Set<string>([
      ...entryPoints,
      ...routes,
      ...coreSourceFiles,
      ...manifests,
      ...models,
      ...tests,
    ]);

    if (candidateSet.size < 6) {
      const generalCodeFiles = filePaths
        .filter((p) => /\.(ts|tsx|js|jsx|py|go|rs|java|rb|php)$/i.test(p))
        .slice(0, 6 - candidateSet.size);
      for (const f of generalCodeFiles) {
        candidateSet.add(f);
      }
    }

    // 3. Fetch real source file contents from GitHub contents API
    const fetchedFiles: FetchedFile[] = [];
    for (const filePath of Array.from(candidateSet)) {
      const blob = await this.github.getFileContent(owner, repoName, filePath, targetBranch);
      if (blob && blob.content) {
        fetchedFiles.push({
          path: filePath,
          content: blob.content,
          size: blob.size,
        });
      }
    }

    if (fetchedFiles.length === 0) {
      const err: any = new Error(
        `No readable source files could be fetched from "${repo.fullName}" on branch "${targetBranch}". Check GitHub API rate limits or file sizes.`
      );
      err.status = 502;
      throw err;
    }

    // 4. Execute deterministic static intelligence analysis on real source code
    const analysisResult = defaultIntelligenceEngine.analyze(repo.fullName, tree, fetchedFiles);

    // 5. Persist Analysis record in MongoDB
    const analysisData: Partial<IAnalysis> = {
      repositoryId,
      userId,
      status: 'completed',
      branch: targetBranch,
      isDemo: false,
      fileTreeSummary: {
        totalFiles: tree.length,
        totalLines: fetchedFiles.reduce((acc, f) => acc + f.content.split('\n').length, 0),
        filteredCodeFiles: tree.length,
      },
      detectedFrameworks: analysisResult.detectedFrameworks,
      detectedArchitecture: analysisResult.detectedArchitecture,
      detectedAPIRoutes: analysisResult.detectedAPIRoutes,
      detectedDatabases: analysisResult.detectedDatabases,
      detectedAuthPatterns: analysisResult.detectedAuthPatterns,
      detectedTestingFrameworks: analysisResult.detectedTestingFrameworks,
      detectedConfigFiles: analysisResult.detectedConfigFiles,
      qualityMetrics: analysisResult.qualityMetrics,
      weaknesses: analysisResult.weaknesses,
      completedAt: new Date(),
    };

    const savedAnalysis = await Analysis.create(analysisData);

    // 6. Persist verified skills with exact line citations in MongoDB
    const skillsToSave: Partial<ISkill>[] = analysisResult.skills.map((s) => ({
      analysisId: savedAnalysis._id.toString(),
      repositoryId,
      userId,
      skillName: s.skillName,
      category: s.category,
      confidenceScore: s.confidenceScore,
      proficiencyLevel: s.proficiencyLevel,
      verificationStatus: s.verificationStatus,
      isDemo: false,
      evidenceList: s.evidenceList,
    }));

    await Skill.deleteMany({ repositoryId, userId });
    const savedSkills =
      skillsToSave.length > 0 ? await Skill.insertMany(skillsToSave) : [];

    // 7. Update repository record
    await Repository.findByIdAndUpdate(repositoryId, {
      lastAnalyzedAt: new Date(),
      analysisStatus: 'completed',
    });

    return {
      analysis: savedAnalysis,
      skills: savedSkills,
    };
  }

  public async runAIAnalysis(
    repositoryId: string,
    userId: string,
    branch?: string
  ): Promise<{ analysis: any; weaknesses: IWeaknessItem[] }> {
    logger.info(`Starting deep Gemini AI analysis for repo: ${repositoryId}, user: ${userId}`);

    const repo = await Repository.findById(repositoryId);
    if (!repo) {
      const err: any = new Error(`Repository with ID "${repositoryId}" not found.`);
      err.status = 404;
      throw err;
    }

    if (repo.userId.toString() !== userId) {
      const err: any = new Error('You do not have permission to analyze this repository.');
      err.status = 403;
      throw err;
    }

    // Fail fast if Gemini is not configured before doing expensive GitHub calls
    if (!defaultGeminiService.isConfigured()) {
      const err: any = new Error(
        'Google Gemini API key is not configured on the backend. Set GEMINI_API_KEY to enable live AI analysis.'
      );
      err.name = 'GeminiUnavailableError';
      err.code = 'GEMINI_API_KEY_NOT_CONFIGURED';
      throw err;
    }

    // 1. Ensure static analysis exists
    let existingAnalysis: any = await Analysis.findOne({ repositoryId, userId }).sort({ createdAt: -1 });
    if (!existingAnalysis) {
      const phase2Result = await this.runAnalysis(repositoryId, userId, branch);
      existingAnalysis = phase2Result.analysis;
    }

    if (!existingAnalysis) {
      throw new Error(`Unable to initialize static analysis record for repository "${repositoryId}".`);
    }

    const { owner, repo: repoName } = this.github.parseOwnerAndRepo(
      repo.fullName || `${repo.owner}/${repo.name}`
    );
    const targetBranch = branch || repo.defaultBranch || 'main';

    // 2. Fetch real skills & file tree from GitHub
    const skills = await Skill.find({ repositoryId, userId });
    const treeResult = await this.github.getRepositoryTree(owner, repoName, targetBranch);
    const filePaths = (treeResult.tree || []).map((t) => t.path);

    // Sample key code files (up to 8 relevant files)
    const candidatePaths = filePaths
      .filter(Boolean)
      .filter((p) => {
        const lower = (p || '').toLowerCase();
        return (
          lower.endsWith('package.json') ||
          lower.endsWith('requirements.txt') ||
          lower.endsWith('pom.xml') ||
          lower.endsWith('go.mod') ||
          lower.includes('router') ||
          lower.includes('route') ||
          lower.includes('controller') ||
          lower.includes('server') ||
          lower.includes('app') ||
          lower.includes('model') ||
          lower.includes('test')
        );
      })
      .slice(0, 8);

    const keyFiles: Array<{ path: string; content: string }> = [];
    for (const p of candidatePaths) {
      const blob = await this.github.getFileContent(owner, repoName, p, targetBranch);
      if (blob && blob.content) {
        keyFiles.push({ path: p, content: blob.content });
      }
    }

    if (keyFiles.length === 0) {
      const err: any = new Error(
        `Unable to retrieve source code context from GitHub for "${repo.fullName}". Cannot perform grounded AI analysis without real source files.`
      );
      err.status = 502;
      throw err;
    }

    // 3. Build secure context from actual repository data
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
      analysis: existingAnalysis.toObject ? (existingAnalysis.toObject() as any) : existingAnalysis,
      fileTree: filePaths,
      keyFiles,
      verifiedSkills: skills.map((s) => (s.toObject ? (s.toObject() as any) : s)),
    });

    // 4. Execute live Gemini AI Deep Analysis (no mocks!)
    const geminiResult = await defaultGeminiService.runDeepAnalysis(context, repo.fullName);

    // 5. Build file content map for strict evidence verification
    const fileMap = new Map<string, string>();
    for (const kf of keyFiles) {
      fileMap.set(kf.path, kf.content);
    }

    for (const w of geminiResult.weaknesses) {
      if (w.location?.filePath && !fileMap.has(w.location.filePath)) {
        const blob = await this.github.getFileContent(
          owner,
          repoName,
          w.location.filePath,
          targetBranch
        );
        if (blob && blob.content) {
          fileMap.set(w.location.filePath, blob.content);
        }
      }
    }

    // Enforce strict evidence verification & demote unevidenced claims
    const validatedWeaknesses = WeaknessValidator.validateWeaknesses(
      geminiResult.weaknesses,
      fileMap
    );

    const existingWeaknesses = (existingAnalysis.weaknesses || []).map((w: any) => ({
      ...(w.toObject ? w.toObject() : w),
      isConfirmed: typeof w.isConfirmed === 'boolean' ? w.isConfirmed : false,
    }));

    const seenTitles = new Set<string>();
    const dedupedWeaknesses: IWeaknessItem[] = [];
    for (const w of [...existingWeaknesses, ...validatedWeaknesses]) {
      const titleStr = w?.title || 'Technical Observation';
      const normalized = titleStr.toLowerCase().trim();
      if (!seenTitles.has(normalized)) {
        seenTitles.add(normalized);
        dedupedWeaknesses.push({ ...w, title: titleStr });
      }
    }

    const aiAnalysisPayload: IAIAnalysisData = {
      ...geminiResult.aiAnalysis,
      status: 'completed',
      modelUsed: defaultGeminiService.getModelName(),
      completedAt: new Date(),
    };

    const updatedAnalysis = await Analysis.findByIdAndUpdate(
      existingAnalysis._id,
      {
        aiAnalysis: aiAnalysisPayload,
        weaknesses: dedupedWeaknesses,
        aiMetadata: {
          modelUsed: defaultGeminiService.getModelName(),
          promptTokens: geminiResult.usage.promptTokens,
          candidateTokens: geminiResult.usage.candidateTokens,
          processingTimeMs: geminiResult.usage.processingTimeMs,
        },
      },
      { new: true }
    );

    return {
      analysis: updatedAnalysis,
      weaknesses: dedupedWeaknesses,
    };
  }
}

export const defaultAnalysisService = new AnalysisService();
