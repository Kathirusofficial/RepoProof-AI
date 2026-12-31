/**
 * RepoProof AI - Phase 3 Deep Engine & Schema Verification
 * Tests GeminiContextBuilder, GeminiService, Mock Mode, Schema Validation,
 * and Error Boundaries directly via TypeScript.
 */

import axios from 'axios';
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
  // TEST 2: Missing GEMINI_API_KEY Throws Explicit Truthful Error (Even With Legacy Flag)
  // ---------------------------------------------------------------------------
  const unconfiguredService = new GeminiService('');
  let thrownError: any = null;
  try {
    process.env.GEMINI_MOCK_TEST = 'true';
    await unconfiguredService.runDeepAnalysis(context, mockRepo.fullName);
  } catch (err: any) {
    thrownError = err;
  } finally {
    delete process.env.GEMINI_MOCK_TEST;
  }

  assert(
    '5. GeminiService throws GeminiUnavailableError when key is empty (even if GEMINI_MOCK_TEST=true)',
    thrownError instanceof GeminiUnavailableError && thrownError.code === 'GEMINI_API_KEY_NOT_CONFIGURED',
    `Caught error: ${thrownError?.code} - "${thrownError?.message}"`
  );

  // ---------------------------------------------------------------------------
  // TEST 3: Isolated Stubbed axios.post (NEVER calls live Gemini API)
  // ---------------------------------------------------------------------------
  const originalAxiosPost = axios.post;
  let capturedCalls = 0;

  const mockResponses: Record<string, any> = {
    deepAnalysis: {
      projectPurpose: 'Express REST API with modular routing and Redis cache.',
      architectureOverview: 'Layered MVC controller pattern separating HTTP routes from services.',
      frontendDesign: 'Not observed in scanned files',
      backendDesign: 'Express application with modular routes under src/routes.',
      mainModules: [
        {
          name: 'Users Router',
          description: 'Handles user retrieval routes',
          responsibilities: ['Expose GET /api/v1/users'],
        },
      ],
      apiDesignObservations: 'REST endpoints declared in src/routes/users.ts.',
      databaseObservations: 'MongoDB usage detected.',
      authObservations: 'JWT Bearer authorization detected.',
      errorHandlingObservations: 'Needs manual review across route handlers.',
      testingObservations: 'Jest detected.',
      techStackExplanation: 'TypeScript + Express + MongoDB.',
      technicalStrengths: ['Decoupled route and controller layers'],
      areasForImprovement: ['Add schema validation on request bodies'],
      weaknesses: [
        {
          title: 'Potential missing input validation',
          category: 'input-validation',
          severity: 'medium',
          description: 'Route handler may lack explicit schema validation.',
          whyItMatters: 'Unvalidated payloads can cause runtime errors.',
          location: { filePath: 'src/routes/users.ts', lineStart: 10, lineEnd: 15 },
          verbatimSnippet: 'router.get("/users", userController.getUsers);',
          recommendation: 'Validate request parameters with Zod.',
          confidence: 0.7,
          isConfirmed: false,
        },
      ],
    },
    interviewQuestions: [
      {
        question: 'Why does src/routes/users.ts delegate to userController.getUsers?',
        category: 'Architecture & Design',
        difficulty: 'intermediate',
        whyRelevant: 'Directly grounded in src/routes/users.ts routing pattern.',
        fileCitation: 'src/routes/users.ts:10-25',
        lineRange: { start: 10, end: 25 },
        codeSnippet: 'router.get("/users", userController.getUsers);',
        expectedAnswerPoints: ['Separation of concerns', 'Testability'],
        followUpQuestion: 'How would you handle async errors in Express 4?',
        evaluationRubric: {
          criteria: ['Technical correctness', 'Trade-off awareness'],
          scoringGuide: 'Score based on depth of engineering reasoning.',
        },
      },
      {
        question: 'How does express (^4.18.2) handle middleware error propagation?',
        category: 'Error Handling',
        difficulty: 'intermediate',
        whyRelevant: 'Express 4 is declared in package.json.',
        fileCitation: 'package.json:1',
        lineRange: { start: 1, end: 1 },
        codeSnippet: '{"express": "^4.18.2"}',
        expectedAnswerPoints: ['next(err) forwarding', '4-arg error middleware'],
        followUpQuestion: 'What changes in Express 5 for async rejections?',
        evaluationRubric: {
          criteria: ['Technical correctness', 'API awareness'],
          scoringGuide: 'Score 0-100 on accuracy.',
        },
      },
      {
        question: 'How should src/server.ts handle graceful shutdown?',
        category: 'Reliability',
        difficulty: 'advanced',
        whyRelevant: 'Entrypoint file detected in repository tree.',
        fileCitation: 'src/server.ts:1-10',
        lineRange: { start: 1, end: 10 },
        codeSnippet: 'const x = 1;',
        expectedAnswerPoints: ['SIGTERM handler', 'Close HTTP server before DB'],
        followUpQuestion: 'How would you enforce a drain timeout?',
        evaluationRubric: {
          criteria: ['Operational rigor', 'Trade-off awareness'],
          scoringGuide: 'Score 0-100.',
        },
      },
      {
        question: 'How would you structure JWT verification in src/routes/auth.ts?',
        category: 'Security',
        difficulty: 'advanced',
        whyRelevant: 'Auth route exists in analysis signals.',
        fileCitation: 'src/routes/auth.ts:28',
        lineRange: { start: 20, end: 35 },
        codeSnippet: 'POST /api/v1/auth/login',
        expectedAnswerPoints: ['Pin algorithms to HS256', 'Handle TokenExpiredError'],
        followUpQuestion: 'Why reject unsigned or alg-switched tokens?',
        evaluationRubric: {
          criteria: ['Security rigor', 'Practical mitigation'],
          scoringGuide: 'Score 0-100.',
        },
      },
    ],
    evaluation: {
      score: 82,
      whatWasCorrect: 'Clearly explained adapter isolation and dependency injection for testing.',
      whatWasMissing: 'Could discuss error-handling boundaries and contract tests.',
      improvedAnswer: 'Pair DI with typed interfaces and integration tests for adapter contracts.',
      followUpQuestion: 'How would you validate schema parity between mock and real adapters?',
      rubricBreakdown: [
        { criterion: 'Technical correctness', awarded: true, points: 45 },
        { criterion: 'Trade-off awareness', awarded: true, points: 37 },
      ],
    },
  };

  (axios as any).post = async (_url: string, body: any) => {
    capturedCalls++;
    const promptText: string = body?.contents?.[0]?.parts?.[0]?.text || '';
    let payload: any;
    if (promptText.includes('Evaluate a candidate\'s answer')) {
      payload = mockResponses.evaluation;
    } else if (promptText.includes('technical interview questions')) {
      payload = mockResponses.interviewQuestions;
    } else {
      payload = mockResponses.deepAnalysis;
    }
    return {
      data: {
        candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
        usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50 },
      },
    };
  };

  try {
    const stubbedService = new GeminiService('isolated-unit-test-stub-key', 'stub-model');

    const deepAnalysisResult = await stubbedService.runDeepAnalysis(context, mockRepo.fullName);

    assert(
      '6. Deep Technical Analysis returns structured AIAnalysisData (stubbed HTTP)',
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

    // -------------------------------------------------------------------------
    // TEST 4: Code-Grounded Interview Question Generation (stubbed HTTP)
    // -------------------------------------------------------------------------
    const generatedQuestions = await stubbedService.generateCodeGroundedQuestions(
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

    // -------------------------------------------------------------------------
    // TEST 5: Rubric-Based Candidate Answer Evaluation (stubbed HTTP)
    // -------------------------------------------------------------------------
    const candidateAnswer =
      'I applied the adapter pattern here to isolate the database operations from the HTTP controllers. By using dependency injection, we can easily swap the storage implementation in tests and avoid tight coupling.';

    const evaluationResult = await stubbedService.evaluateInterviewAnswer(firstQ, candidateAnswer);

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

    assert(
      '12. Unit tests used isolated axios stub (zero live Gemini calls)',
      capturedCalls === 3,
      `Stubbed HTTP calls intercepted: ${capturedCalls}`
    );
  } finally {
    (axios as any).post = originalAxiosPost;
  }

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
    console.log(`\n✅ ALL ${totalCount} ENGINE & SECURITY TESTS PASSED`);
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
