/**
 * RepoProof AI - Phase 3 Deep Engine & Schema Verification
 * Tests GeminiContextBuilder, GeminiService, Mock Mode, Schema Validation,
 * and Error Boundaries directly via TypeScript.
 */

import { GeminiContextBuilder } from '../src/services/geminiContextBuilder';
import { GeminiService, GeminiUnavailableError } from '../src/services/geminiService';
import { IAIAnalysisData, IWeaknessItem, IInterviewSessionQuestion } from '../src/types';

async function runEngineTests() {
  console.log('================================================================');
  console.log('REPOPROOF AI — PHASE 3 ENGINE & PROMPT DEFENSE TESTS');
  console.log('================================================================\n');

  let passedCount = 0;
  let totalCount = 0;

  function assert(testName: string, condition: boolean, extra: string = '') {
    totalCount++;
    if (condition) {
      passedCount++;
      console.log(`[PASS] ${testName}`);
      if (extra) console.log(`       Info: ${extra}`);
    } else {
      console.error(`[FAIL] ${testName}`);
      if (extra) console.error(`       Details: ${extra}`);
    }
  }

  // ---------------------------------------------------------------------------
  // TEST 1: GeminiContextBuilder Token Limits & Prioritization
  // ---------------------------------------------------------------------------
  const mockRepo = {
    name: 'test-express-api',
    fullName: 'developer/test-express-api',
    owner: 'developer',
    defaultBranch: 'main',
    description: 'Production Node.js REST API with Redis cache',
    primaryLanguage: 'TypeScript',
    starsCount: 42,
    forksCount: 5,
    languages: { TypeScript: 85000, JavaScript: 15000 },
  };

  const mockAnalysis = {
    detectedArchitecture: { pattern: 'Layered MVC Controller Pattern' },
    detectedFrameworks: [{ name: 'express', version: '^4.18.2' }],
    detectedAPIRoutes: [
      { method: 'GET', path: '/api/v1/users', file: 'src/routes/users.ts', line: 14 },
      { method: 'POST', path: '/api/v1/auth/login', file: 'src/routes/auth.ts', line: 28 },
    ],
    detectedDatabases: [{ name: 'mongodb', type: 'nosql' }],
    detectedAuthPatterns: [{ pattern: 'JWT Bearer Authorization' }],
    detectedTestingFrameworks: [{ name: 'jest' }],
    detectedConfigFiles: [{ name: 'package.json', path: 'package.json' }],
  };

  // Create an oversized file to verify token truncation
  const largeContent = 'const x = 1;\n'.repeat(500); // ~6500 characters
  const keyFiles = [
    { path: 'package.json', content: '{"name": "test-express-api", "dependencies": {"express": "^4.18.2"}}' },
    { path: 'src/server.ts', content: largeContent },
  ];

  const fileTree = ['package.json', 'src/server.ts', 'src/routes/users.ts', 'src/routes/auth.ts'];
  const verifiedSkills = [
    {
      skillName: 'TypeScript REST API Architecture',
      confidenceScore: 0.95,
      evidenceList: [
        {
          filePath: 'src/routes/users.ts',
          lineStart: 10,
          lineEnd: 25,
          codeSnippet: 'router.get("/users", userController.getUsers);',
          explanation: 'Demonstrates modular route definitions with decoupled controllers.',
        },
      ],
    },
  ];

  const context = GeminiContextBuilder.buildRepositoryContext({
    repo: mockRepo,
    analysis: mockAnalysis,
    fileTree,
    keyFiles,
    verifiedSkills,
  });

  assert(
    '1. ContextBuilder contains repository identity and architecture signals',
    context.fullContextPrompt.includes('developer/test-express-api') && context.fullContextPrompt.includes('Layered MVC Controller Pattern'),
    `Context length: ${context.fullContextPrompt.length} chars`
  );

  assert(
    '2. ContextBuilder contains API routes and detected dependencies',
    context.fullContextPrompt.includes('/api/v1/users') && context.fullContextPrompt.includes('express (^4.18.2)'),
    'API routes and dependency signals embedded'
  );

  assert(
    '3. ContextBuilder enforces per-file length truncation (~3000 chars)',
    context.fullContextPrompt.includes('[TRUNCATED DUE TO SIZE LIMIT]'),
    'Large file correctly bounded'
  );

  assert(
    '4. ContextBuilder isolates untrusted source files in security XML fences',
    context.fullContextPrompt.includes('<<<UNTRUSTED_REPOSITORY_FILE path="package.json"') &&
      context.fullContextPrompt.includes('<<<UNTRUSTED_REPOSITORY_FILE path="src/server.ts"'),
    'Security fences active around repository file content'
  );

  // ---------------------------------------------------------------------------
  // TEST 2: Missing GEMINI_API_KEY Throws Explicit Truthful Error
  // ---------------------------------------------------------------------------
  const unconfiguredService = new GeminiService('');
  let thrownError: any = null;
  try {
    // When GEMINI_MOCK_TEST is not set in this instance
    process.env.GEMINI_MOCK_TEST = 'false';
    await unconfiguredService.runDeepAnalysis(context, mockRepo.fullName);
  } catch (err: any) {
    thrownError = err;
  }

  assert(
    '5. GeminiService throws GeminiUnavailableError when GEMINI_API_KEY is missing (Truthful Telemetry)',
    thrownError instanceof GeminiUnavailableError && thrownError.code === 'GEMINI_API_KEY_NOT_CONFIGURED',
    `Caught error: ${thrownError?.code} - "${thrownError?.message}"`
  );

  // ---------------------------------------------------------------------------
  // TEST 3: Mock Testing Engine Pipeline (Schema & Persistence Verification)
  // ---------------------------------------------------------------------------
  process.env.GEMINI_MOCK_TEST = 'true';
  const mockService = new GeminiService('');

  const deepAnalysisResult = await mockService.runDeepAnalysis(context, mockRepo.fullName);

  assert(
    '6. Deep Technical Analysis returns structured AIAnalysisData',
    Boolean(deepAnalysisResult.aiAnalysis.projectPurpose) &&
      Boolean(deepAnalysisResult.aiAnalysis.architectureOverview) &&
      deepAnalysisResult.aiAnalysis.mainModules.length > 0 &&
      deepAnalysisResult.aiAnalysis.technicalStrengths.length > 0,
    `Purpose: "${deepAnalysisResult.aiAnalysis.projectPurpose.substring(0, 60)}..."`
  );

  assert(
    '7. Technical Weakness detection returns grounded findings with file references',
    deepAnalysisResult.weaknesses.length > 0 &&
      Boolean(deepAnalysisResult.weaknesses[0].location?.filePath) &&
      Boolean(deepAnalysisResult.weaknesses[0].whyItMatters) &&
      Boolean(deepAnalysisResult.weaknesses[0].recommendation),
    `Found ${deepAnalysisResult.weaknesses.length} weaknesses. Top finding: "${deepAnalysisResult.weaknesses[0].title}" at ${deepAnalysisResult.weaknesses[0].location?.filePath}`
  );

  // ---------------------------------------------------------------------------
  // TEST 4: Code-Grounded Interview Question Generation
  // ---------------------------------------------------------------------------
  const generatedQuestions = await mockService.generateCodeGroundedQuestions(
    context,
    mockRepo.fullName,
    { difficulty: 'mixed', category: 'all', count: 4 }
  );

  assert(
    '8. Generates requested number of interview questions grounded in code',
    generatedQuestions.length === 4,
    `Generated ${generatedQuestions.length} questions`
  );

  const firstQ = generatedQuestions[0];
  assert(
    '9. Each interview question has fileCitation, codeSnippet, whyRelevant and rubric',
    Boolean(firstQ.fileCitation) &&
      Boolean(firstQ.codeSnippet) &&
      Boolean(firstQ.whyRelevant) &&
      firstQ.evaluationRubric.criteria.length >= 2,
    `Q1 Citation: ${firstQ.fileCitation} | Rubric criteria count: ${firstQ.evaluationRubric.criteria.length}`
  );

  // ---------------------------------------------------------------------------
  // TEST 5: Rubric-Based Candidate Answer Evaluation
  // ---------------------------------------------------------------------------
  const candidateAnswer =
    'I applied the adapter pattern here to isolate the database operations from the HTTP controllers. By using dependency injection, we can easily swap the storage implementation in tests and avoid tight coupling.';

  const evaluationResult = await mockService.evaluateInterviewAnswer(firstQ, candidateAnswer);

  assert(
    '10. Evaluation returns numeric score (0-100) and rubric criteria points breakdown',
    evaluationResult.score >= 0 &&
      evaluationResult.score <= 100 &&
      Array.isArray(evaluationResult.rubricBreakdown) &&
      evaluationResult.rubricBreakdown.length > 0,
    `Score: ${evaluationResult.score}/100 | Breakdown items: ${evaluationResult.rubricBreakdown.length}`
  );

  assert(
    '11. Evaluation provides structured feedback: whatWasCorrect, whatWasMissing, improvedAnswer',
    Boolean(evaluationResult.whatWasCorrect) &&
      Boolean(evaluationResult.whatWasMissing) &&
      Boolean(evaluationResult.improvedAnswer),
    `What Was Correct: "${evaluationResult.whatWasCorrect.substring(0, 50)}..."`
  );

  // ---------------------------------------------------------------------------
  // SUMMARY
  // ---------------------------------------------------------------------------
  console.log('\n================================================================');
  console.log('ENGINE TEST SUMMARY');
  console.log('================================================================');
  console.log(`Total Engine Tests: ${totalCount}`);
  console.log(`Passed:             ${passedCount}`);
  console.log(`Failed:             ${totalCount - passedCount}`);
  console.log(`Success Rate:       ${Math.round((passedCount / totalCount) * 100)}%`);

  if (totalCount === passedCount) {
    console.log('\n✅ ALL 11 ENGINE & SECURITY TESTS PASSED');
    process.exit(0);
  } else {
    console.log(`\n❌ ${totalCount - passedCount} TESTS FAILED`);
    process.exit(1);
  }
}

runEngineTests().catch((err) => {
  console.error('Fatal engine test error:', err);
  process.exit(1);
});
