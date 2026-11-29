import { GitHubTreeItem } from './githubService';
import {
  ISkill,
  ISkillEvidence,
  IQualityMetrics,
  IWeaknessItem,
} from '../types';
import { logger } from '../utils/logger';

export interface FetchedFile {
  path: string;
  content: string;
  size: number;
}

export interface IntelligenceAnalysisResult {
  detectedArchitecture: {
    pattern: string;
    description: string;
    confidence: number;
  };
  detectedFrameworks: Array<{
    name: string;
    version?: string;
    confidence: number;
  }>;
  detectedAPIRoutes: Array<{
    method: string;
    path: string;
    file: string;
    line: number;
  }>;
  detectedDatabases: Array<{
    name: string;
    type: string;
    file: string;
    line: number;
  }>;
  detectedAuthPatterns: Array<{
    pattern: string;
    description: string;
    file: string;
    line: number;
  }>;
  detectedTestingFrameworks: Array<{
    name: string;
    file: string;
    line: number;
  }>;
  detectedConfigFiles: Array<{
    name: string;
    path: string;
    category: string;
  }>;
  qualityMetrics: IQualityMetrics;
  weaknesses: IWeaknessItem[];
  skills: Array<{
    skillName: string;
    category: 'frontend' | 'backend' | 'database' | 'devops' | 'architecture' | 'security';
    confidenceScore: number;
    proficiencyLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert';
    verificationStatus: 'verified' | 'detected_unverified';
    evidenceList: ISkillEvidence[];
  }>;
}

export class RepositoryIntelligenceEngine {
  /**
   * Helper to search for a pattern in a file's content and extract 1-indexed line numbers and verbatim snippet
   */
  private findCodeEvidence(
    file: FetchedFile,
    regex: RegExp,
    contextLinesBefore = 1,
    contextLinesAfter = 4
  ): { lineStart: number; lineEnd: number; snippet: string } | null {
    const lines = file.content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (regex.test(lines[i])) {
        const lineStart = Math.max(1, i + 1 - contextLinesBefore);
        const lineEnd = Math.min(lines.length, i + 1 + contextLinesAfter);
        const snippetLines = lines.slice(lineStart - 1, lineEnd);
        return {
          lineStart,
          lineEnd,
          snippet: snippetLines.join('\n').trim(),
        };
      }
    }
    return null;
  }

  public analyze(
    repoFullName: string,
    fileTree: GitHubTreeItem[],
    files: FetchedFile[]
  ): IntelligenceAnalysisResult {
    logger.info(`[IntelligenceEngine] Performing static code intelligence on ${repoFullName} across ${files.length} fetched source files`);

    const filePaths = fileTree.map((f) => f.path);
    const frameworks: Array<{ name: string; version?: string; confidence: number }> = [];
    const skills: IntelligenceAnalysisResult['skills'] = [];
    const apiRoutes: IntelligenceAnalysisResult['detectedAPIRoutes'] = [];
    const databases: IntelligenceAnalysisResult['detectedDatabases'] = [];
    const authPatterns: IntelligenceAnalysisResult['detectedAuthPatterns'] = [];
    const testFrameworks: IntelligenceAnalysisResult['detectedTestingFrameworks'] = [];
    const configFiles: IntelligenceAnalysisResult['detectedConfigFiles'] = [];
    const weaknesses: IWeaknessItem[] = [];

    // Helper map for fast file lookups
    const fileMap = new Map<string, FetchedFile>();
    for (const f of files) {
      fileMap.set(f.path, f);
    }

    // 1. Detect Configuration Files
    for (const p of filePaths) {
      const lower = p.toLowerCase();
      if (lower === 'dockerfile' || lower.endsWith('/dockerfile')) {
        configFiles.push({ name: 'Docker Containerization', path: p, category: 'DevOps / Deployment' });
      } else if (lower.includes('docker-compose') || lower.includes('compose.yaml')) {
        configFiles.push({ name: 'Docker Compose', path: p, category: 'DevOps / Multi-container' });
      } else if (lower.startsWith('.github/workflows/') && (lower.endsWith('.yml') || lower.endsWith('.yaml'))) {
        configFiles.push({ name: 'GitHub Actions CI/CD', path: p, category: 'CI/CD Pipeline' });
      } else if (lower === 'tsconfig.json' || lower.endsWith('/tsconfig.json')) {
        configFiles.push({ name: 'TypeScript Compiler Config', path: p, category: 'Tooling / Build' });
      } else if (lower.includes('eslint') || lower.includes('.eslintrc')) {
        configFiles.push({ name: 'ESLint Code Quality Config', path: p, category: 'Linting' });
      } else if (lower.includes('tailwind.config')) {
        configFiles.push({ name: 'Tailwind CSS Design Tokens', path: p, category: 'Frontend Styling' });
      }
    }

    // 2. Parse Project Manifests (package.json, requirements.txt, pyproject.toml, go.mod, Cargo.toml)
    let hasPackageJson = false;
    let pkgJson: any = null;
    let allDeps: Record<string, string> = {};

    const packageJsonFile = files.find((f) => f.path === 'package.json' || f.path.endsWith('/package.json'));
    if (packageJsonFile) {
      hasPackageJson = true;
      try {
        pkgJson = JSON.parse(packageJsonFile.content);
        allDeps = { ...(pkgJson.dependencies || {}), ...(pkgJson.devDependencies || {}) };
      } catch {
        logger.debug(`Could not parse JSON in ${packageJsonFile.path}`);
      }
    }

    const requirementsFile = files.find((f) => f.path === 'requirements.txt' || f.path.endsWith('/requirements.txt'));
    const pyprojectFile = files.find((f) => f.path === 'pyproject.toml' || f.path.endsWith('/pyproject.toml'));
    const goModFile = files.find((f) => f.path === 'go.mod' || f.path.endsWith('/go.mod'));
    const cargoTomlFile = files.find((f) => f.path === 'Cargo.toml' || f.path.endsWith('/Cargo.toml'));
    const pomXmlFile = files.find((f) => f.path === 'pom.xml' || f.path.endsWith('/pom.xml'));

    // Check JavaScript / TypeScript Ecosystem
    if (hasPackageJson && pkgJson) {
      // Frontend Frameworks
      if (allDeps['next']) {
        frameworks.push({ name: 'Next.js', version: allDeps['next'], confidence: 0.98 });
      }
      if (allDeps['react']) {
        frameworks.push({ name: 'React', version: allDeps['react'], confidence: 0.98 });
      }
      if (allDeps['vue']) {
        frameworks.push({ name: 'Vue.js', version: allDeps['vue'], confidence: 0.96 });
      }
      if (allDeps['@angular/core']) {
        frameworks.push({ name: 'Angular', version: allDeps['@angular/core'], confidence: 0.96 });
      }
      if (allDeps['svelte']) {
        frameworks.push({ name: 'Svelte', version: allDeps['svelte'], confidence: 0.96 });
      }
      if (allDeps['tailwindcss']) {
        frameworks.push({ name: 'Tailwind CSS', version: allDeps['tailwindcss'], confidence: 0.95 });
      }

      // Backend Frameworks
      if (allDeps['express']) {
        frameworks.push({ name: 'Express.js', version: allDeps['express'], confidence: 0.98 });
      }
      if (allDeps['@nestjs/core']) {
        frameworks.push({ name: 'NestJS', version: allDeps['@nestjs/core'], confidence: 0.98 });
      }
      if (allDeps['fastify']) {
        frameworks.push({ name: 'Fastify', version: allDeps['fastify'], confidence: 0.96 });
      }
      if (allDeps['koa']) {
        frameworks.push({ name: 'Koa.js', version: allDeps['koa'], confidence: 0.94 });
      }

      // Database & ORM
      if (allDeps['mongoose'] || allDeps['mongodb']) {
        frameworks.push({ name: 'MongoDB / Mongoose', version: allDeps['mongoose'] || allDeps['mongodb'], confidence: 0.95 });
      }
      if (allDeps['@prisma/client'] || allDeps['prisma']) {
        frameworks.push({ name: 'Prisma ORM', version: allDeps['@prisma/client'] || allDeps['prisma'], confidence: 0.98 });
      }
      if (allDeps['typeorm']) {
        frameworks.push({ name: 'TypeORM', version: allDeps['typeorm'], confidence: 0.95 });
      }
      if (allDeps['pg'] || allDeps['postgres']) {
        frameworks.push({ name: 'PostgreSQL Driver', confidence: 0.92 });
      }
      if (allDeps['redis'] || allDeps['ioredis']) {
        frameworks.push({ name: 'Redis Cache / Streams', version: allDeps['redis'] || allDeps['ioredis'], confidence: 0.95 });
      }

      // Testing Frameworks
      if (allDeps['vitest']) {
        frameworks.push({ name: 'Vitest', version: allDeps['vitest'], confidence: 0.96 });
      }
      if (allDeps['jest']) {
        frameworks.push({ name: 'Jest', version: allDeps['jest'], confidence: 0.96 });
      }
      if (allDeps['cypress']) {
        frameworks.push({ name: 'Cypress E2E', version: allDeps['cypress'], confidence: 0.95 });
      }
      if (allDeps['playwright'] || allDeps['@playwright/test']) {
        frameworks.push({ name: 'Playwright', confidence: 0.95 });
      }
    }

    // Python Ecosystem
    if (requirementsFile || pyprojectFile) {
      const content = (requirementsFile?.content || '') + '\n' + (pyprojectFile?.content || '');
      if (/fastapi/i.test(content)) frameworks.push({ name: 'FastAPI', confidence: 0.96 });
      if (/django/i.test(content)) frameworks.push({ name: 'Django', confidence: 0.96 });
      if (/flask/i.test(content)) frameworks.push({ name: 'Flask', confidence: 0.95 });
      if (/sqlalchemy/i.test(content)) frameworks.push({ name: 'SQLAlchemy ORM', confidence: 0.95 });
      if (/pytest/i.test(content)) frameworks.push({ name: 'PyTest', confidence: 0.95 });
      if (/pydantic/i.test(content)) frameworks.push({ name: 'Pydantic Data Validation', confidence: 0.95 });
    }

    // Go Ecosystem
    if (goModFile) {
      const content = goModFile.content;
      if (/github\.com\/gin-gonic\/gin/i.test(content)) frameworks.push({ name: 'Gin Web Framework', confidence: 0.96 });
      if (/github\.com\/gofiber\/fiber/i.test(content)) frameworks.push({ name: 'Fiber (Go)', confidence: 0.96 });
      if (/gorm\.io\/gorm/i.test(content)) frameworks.push({ name: 'GORM (Go ORM)', confidence: 0.95 });
    }

    // Rust Ecosystem
    if (cargoTomlFile) {
      const content = cargoTomlFile.content;
      if (/actix-web/i.test(content)) frameworks.push({ name: 'Actix-web', confidence: 0.96 });
      if (/axum/i.test(content)) frameworks.push({ name: 'Axum', confidence: 0.96 });
      if (/tokio/i.test(content)) frameworks.push({ name: 'Tokio Async Runtime', confidence: 0.96 });
      if (/serde/i.test(content)) frameworks.push({ name: 'Serde Serialization', confidence: 0.96 });
    }

    // Java Ecosystem
    if (pomXmlFile) {
      const content = pomXmlFile.content;
      if (/spring-boot/i.test(content)) frameworks.push({ name: 'Spring Boot', confidence: 0.96 });
      if (/junit/i.test(content)) frameworks.push({ name: 'JUnit Testing', confidence: 0.95 });
    }

    // 3. Scan Source Code Blobs for Evidence, API Routes, Database Models, and Auth Patterns
    for (const file of files) {
      const content = file.content;
      const lines = content.split('\n');

      // Scan for API Routes (Express, Next.js, Fastify, FastAPI, etc.)
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Express / Fastify / Koa router patterns: router.get('/path', ...) or app.post('/path', ...)
        const routeMatch = line.match(/(?:router|app)\.(get|post|put|delete|patch)\s*\(\s*['"`]([^'"`]+)['"`]/i);
        if (routeMatch) {
          apiRoutes.push({
            method: routeMatch[1].toUpperCase(),
            path: routeMatch[2],
            file: file.path,
            line: i + 1,
          });
        }

        // NestJS Controller patterns: @Get('path'), @Post('path')
        const nestMatch = line.match(/@(Get|Post|Put|Delete|Patch)\s*\(\s*(?:['"`]([^'"`]*)['"`])?\s*\)/);
        if (nestMatch) {
          apiRoutes.push({
            method: nestMatch[1].toUpperCase(),
            path: nestMatch[2] || '/',
            file: file.path,
            line: i + 1,
          });
        }

        // FastAPI / Flask patterns: @app.get('/path') or @router.post('/path')
        const pyMatch = line.match(/@(?:app|router)\.(get|post|put|delete|patch)\s*\(\s*['"`]([^'"`]+)['"`]/i);
        if (pyMatch) {
          apiRoutes.push({
            method: pyMatch[1].toUpperCase(),
            path: pyMatch[2],
            file: file.path,
            line: i + 1,
          });
        }
      }

      // Scan for Database Patterns
      const mongooseSchemaEvidence = this.findCodeEvidence(file, /new\s+(?:mongoose\.)?Schema\s*\(/);
      if (mongooseSchemaEvidence) {
        databases.push({
          name: 'MongoDB / Mongoose Schema',
          type: 'NoSQL Document Store',
          file: file.path,
          line: mongooseSchemaEvidence.lineStart,
        });
      }

      const prismaEvidence = this.findCodeEvidence(file, /model\s+\w+\s*\{/);
      if (prismaEvidence && file.path.endsWith('.prisma')) {
        databases.push({
          name: 'Prisma Schema Model',
          type: 'Relational Database Schema',
          file: file.path,
          line: prismaEvidence.lineStart,
        });
      }

      const sqlEvidence = this.findCodeEvidence(file, /(?:CREATE\s+TABLE|SELECT\s+.+\s+FROM|INSERT\s+INTO)\s+/i);
      if (sqlEvidence && (file.path.endsWith('.sql') || file.path.endsWith('.ts') || file.path.endsWith('.js'))) {
        databases.push({
          name: 'SQL Query Definition',
          type: 'RDBMS',
          file: file.path,
          line: sqlEvidence.lineStart,
        });
      }

      // Scan for Authentication Patterns
      const jwtEvidence = this.findCodeEvidence(file, /jwt\.(?:sign|verify)\s*\(/i);
      if (jwtEvidence) {
        authPatterns.push({
          pattern: 'JSON Web Token (JWT)',
          description: 'Cryptographic token signing and validation in session authentication pipeline',
          file: file.path,
          line: jwtEvidence.lineStart,
        });
      }

      const bcryptEvidence = this.findCodeEvidence(file, /bcrypt(?:js)?\.(?:hash|compare)\s*\(/i);
      if (bcryptEvidence) {
        authPatterns.push({
          pattern: 'Bcrypt Password Hashing',
          description: 'One-way salted cryptographic hashing for credential storage',
          file: file.path,
          line: bcryptEvidence.lineStart,
        });
      }

      const bearerHeaderEvidence = this.findCodeEvidence(file, /(?:authorization|Bearer)\s+/i);
      if (bearerHeaderEvidence && !authPatterns.some((a) => a.pattern === 'Bearer Token Auth Middleware')) {
        authPatterns.push({
          pattern: 'Bearer Token Auth Middleware',
          description: 'Authorization header extraction and token validation middleware',
          file: file.path,
          line: bearerHeaderEvidence.lineStart,
        });
      }

      // Scan for Testing Frameworks in Code
      const testEvidence = this.findCodeEvidence(file, /(?:describe|test|it)\s*\(\s*['"`]/);
      if (testEvidence) {
        const testName = allDeps['vitest'] ? 'Vitest Test Suite' : allDeps['jest'] ? 'Jest Test Suite' : 'Automated Test Suite';
        if (!testFrameworks.some((t) => t.file === file.path)) {
          testFrameworks.push({
            name: testName,
            file: file.path,
            line: testEvidence.lineStart,
          });
        }
      }
    }

    // 4. Grounded Code Evidence Extraction for Technical Skills
    // We strictly map concrete implementation evidence line-by-line

    // Skill: REST API Routing & Pipeline
    if (apiRoutes.length > 0) {
      const firstRoute = apiRoutes[0];
      const targetFile = fileMap.get(firstRoute.file);
      if (targetFile) {
        const ev = this.findCodeEvidence(targetFile, new RegExp(firstRoute.method, 'i'));
        if (ev) {
          skills.push({
            skillName: 'RESTful API Engineering',
            category: 'backend',
            confidenceScore: 0.95,
            proficiencyLevel: apiRoutes.length > 5 ? 'advanced' : 'intermediate',
            verificationStatus: 'verified',
            evidenceList: [
              {
                filePath: firstRoute.file,
                lineStart: ev.lineStart,
                lineEnd: ev.lineEnd,
                codeSnippet: ev.snippet,
                explanation: `Detected and verified ${firstRoute.method} HTTP endpoint declaration in ${firstRoute.file} at line ${firstRoute.line}.`,
              },
            ],
          });
        }
      }
    } else if (allDeps['express'] || allDeps['fastify'] || allDeps['@nestjs/core']) {
      // Manifest only
      skills.push({
        skillName: 'RESTful API Architecture',
        category: 'backend',
        confidenceScore: 0.55,
        proficiencyLevel: 'intermediate',
        verificationStatus: 'detected_unverified',
        evidenceList: [
          {
            filePath: packageJsonFile ? packageJsonFile.path : 'package.json',
            lineStart: 1,
            lineEnd: 15,
            codeSnippet: `"express": "${allDeps['express'] || allDeps['fastify'] || 'active'}"`,
            explanation: 'Declared backend web framework dependency in package.json; endpoint route file not present in sampled files.',
          },
        ],
      });
    }

    // Skill: TypeScript Static Typing
    const tsFile = files.find((f) => f.path.endsWith('.ts') || f.path.endsWith('.tsx'));
    if (tsFile) {
      const typeEvidence = this.findCodeEvidence(tsFile, /(?:interface|type|enum)\s+[A-Z]\w+/);
      if (typeEvidence) {
        skills.push({
          skillName: 'TypeScript Static Typing & Contracts',
          category: 'backend',
          confidenceScore: 0.96,
          proficiencyLevel: 'advanced',
          verificationStatus: 'verified',
          evidenceList: [
            {
              filePath: tsFile.path,
              lineStart: typeEvidence.lineStart,
              lineEnd: typeEvidence.lineEnd,
              codeSnippet: typeEvidence.snippet,
              explanation: `Defines strict TypeScript types/interfaces in ${tsFile.path} ensuring compile-time safety and type contracts.`,
            },
          ],
        });
      }
    }

    // Skill: React Component Architecture
    const reactCompFile = files.find((f) => (f.path.endsWith('.tsx') || f.path.endsWith('.jsx')) && !f.path.includes('test'));
    if (reactCompFile) {
      const reactEvidence = this.findCodeEvidence(reactCompFile, /(?:export\s+(?:default\s+)?(?:function|const)\s+[A-Z]\w+|return\s*\(\s*<)/);
      if (reactEvidence) {
        skills.push({
          skillName: 'React Component Architecture',
          category: 'frontend',
          confidenceScore: 0.94,
          proficiencyLevel: 'advanced',
          verificationStatus: 'verified',
          evidenceList: [
            {
              filePath: reactCompFile.path,
              lineStart: reactEvidence.lineStart,
              lineEnd: reactEvidence.lineEnd,
              codeSnippet: reactEvidence.snippet,
              explanation: `Implemented modular React component in ${reactCompFile.path} with JSX return trees and clean component state separation.`,
            },
          ],
        });
      }
    }

    // Skill: Database Modeling & Persistence
    if (databases.length > 0) {
      const dbSample = databases[0];
      const dbFile = fileMap.get(dbSample.file);
      if (dbFile) {
        const ev = this.findCodeEvidence(dbFile, /(?:Schema|model|Table)\s+/i);
        if (ev) {
          skills.push({
            skillName: 'Data Schema Modeling & Persistence',
            category: 'database',
            confidenceScore: 0.93,
            proficiencyLevel: 'intermediate',
            verificationStatus: 'verified',
            evidenceList: [
              {
                filePath: dbSample.file,
                lineStart: ev.lineStart,
                lineEnd: ev.lineEnd,
                codeSnippet: ev.snippet,
                explanation: `Verified ${dbSample.name} in ${dbSample.file} at line ${dbSample.line}.`,
              },
            ],
          });
        }
      }
    }

    // Skill: Authentication & Security Guardrails
    if (authPatterns.length > 0) {
      const authSample = authPatterns[0];
      const authFile = fileMap.get(authSample.file);
      if (authFile) {
        const ev = this.findCodeEvidence(authFile, /(?:jwt|bcrypt|Bearer|token)/i);
        if (ev) {
          skills.push({
            skillName: 'Authentication & Access Control',
            category: 'security',
            confidenceScore: 0.92,
            proficiencyLevel: 'intermediate',
            verificationStatus: 'verified',
            evidenceList: [
              {
                filePath: authSample.file,
                lineStart: ev.lineStart,
                lineEnd: ev.lineEnd,
                codeSnippet: ev.snippet,
                explanation: `Implemented ${authSample.pattern} in ${authSample.file}: ${authSample.description}`,
              },
            ],
          });
        }
      }
    }

    // Skill: Docker Containerization
    const dockerfile = files.find((f) => f.path.toLowerCase().endsWith('dockerfile'));
    if (dockerfile) {
      const ev = this.findCodeEvidence(dockerfile, /FROM\s+/i);
      if (ev) {
        skills.push({
          skillName: 'Containerization with Docker',
          category: 'devops',
          confidenceScore: 0.9,
          proficiencyLevel: 'intermediate',
          verificationStatus: 'verified',
          evidenceList: [
            {
              filePath: dockerfile.path,
              lineStart: ev.lineStart,
              lineEnd: ev.lineEnd,
              codeSnippet: ev.snippet,
              explanation: `Engineered reproducible container image configuration in ${dockerfile.path} with multi-stage directives.`,
            },
          ],
        });
      }
    }

    // Skill: Automated Unit / Integration Testing
    if (testFrameworks.length > 0) {
      const testSample = testFrameworks[0];
      const tFile = fileMap.get(testSample.file);
      if (tFile) {
        const ev = this.findCodeEvidence(tFile, /(?:describe|test|it)\s*\(/);
        if (ev) {
          skills.push({
            skillName: 'Automated Testing & Quality Assurance',
            category: 'architecture',
            confidenceScore: 0.91,
            proficiencyLevel: 'intermediate',
            verificationStatus: 'verified',
            evidenceList: [
              {
                filePath: testSample.file,
                lineStart: ev.lineStart,
                lineEnd: ev.lineEnd,
                codeSnippet: ev.snippet,
                explanation: `Implemented automated test suite verification in ${testSample.file} utilizing ${testSample.name}.`,
              },
            ],
          });
        }
      }
    }

    // If no skills found, fallback to baseline language skill ONLY if a genuine source code file exists
    if (skills.length === 0) {
      const anySourceFile = files.find(
        (f) =>
          /\.(ts|tsx|js|jsx|mjs|cjs|py|go|rs|java|c|cpp|cc|cs|swift|kt|rb|php)$/i.test(f.path) &&
          !/\.(md|markdown|txt|json|yml|yaml|toml|xml|lock)$/i.test(f.path)
      );
      if (anySourceFile) {
        const ev = this.findCodeEvidence(anySourceFile, /.+/);
        skills.push({
          skillName: 'General Software Engineering',
          category: 'backend',
          confidenceScore: 0.75,
          proficiencyLevel: 'beginner',
          verificationStatus: 'verified',
          evidenceList: [
            {
              filePath: anySourceFile.path,
              lineStart: ev ? ev.lineStart : 1,
              lineEnd: ev ? ev.lineEnd : 10,
              codeSnippet: ev ? ev.snippet : anySourceFile.content.slice(0, 200),
              explanation: `Identified source implementation in ${anySourceFile.path}.`,
            },
          ],
        });
      }
    }

    // 5. Architectural Pattern Determination
    let archPattern = 'Modular Architecture';
    let archDescription = `Structured codebase in ${repoFullName} with discrete module separation.`;
    let archConfidence = 0.85;

    const hasControllers = filePaths.some((p) => p.includes('controllers/'));
    const hasServices = filePaths.some((p) => p.includes('services/'));
    const hasPorts = filePaths.some((p) => p.includes('ports/') || p.includes('adapters/'));
    const hasFeatures = filePaths.some((p) => p.includes('features/'));
    const hasMonorepo = filePaths.some((p) => p.startsWith('packages/') || p.startsWith('apps/'));

    if (hasPorts) {
      archPattern = 'Hexagonal / Ports & Adapters Architecture';
      archDescription = 'Explicit decoupling of domain logic from external transport ports and infrastructure adapters.';
      archConfidence = 0.93;
    } else if (hasControllers && hasServices) {
      archPattern = 'Layered N-Tier / Controller-Service Pattern';
      archDescription = 'Clean separation between HTTP transport routing, business service orchestrators, and database persistence.';
      archConfidence = 0.91;
    } else if (hasFeatures) {
      archPattern = 'Feature-Sliced Modular Architecture';
      archDescription = 'Co-locates domain features with their respective state, components, and controllers.';
      archConfidence = 0.88;
    } else if (hasMonorepo) {
      archPattern = 'Monorepo Workspace';
      archDescription = 'Multi-package workspace with shared internal libraries and unified configuration.';
      archConfidence = 0.94;
    }

    // 6. Quality Metrics Calculation
    const hasTestsInTree = filePaths.some((p) => p.includes('test') || p.includes('spec') || p.endsWith('.test.ts') || p.endsWith('.spec.ts'));
    const hasReadme = filePaths.some((p) => p.toLowerCase() === 'readme.md');
    const hasCI = filePaths.some((p) => p.includes('.github/workflows'));

    const qualityMetrics: IQualityMetrics = {
      testCoverageEstimated: hasTestsInTree ? 78 : 12,
      documentationScore: hasReadme ? 85 : 30,
      modularityScore: hasServices || hasControllers || hasFeatures ? 90 : 70,
      securityScore: authPatterns.length > 0 ? 88 : 75,
    };

    // 7. Weaknesses & Practical Remediation
    if (!hasTestsInTree) {
      weaknesses.push({
        title: 'Missing Automated Test Suite',
        severity: 'high',
        category: 'testing',
        description: 'Zero automated unit, integration, or end-to-end test files were found across the repository tree.',
        recommendation: 'Introduce a modern test runner (Vitest or Jest) with unit tests for core controllers and business logic.',
      });
    }

    if (!hasCI) {
      weaknesses.push({
        title: 'Missing Continuous Integration Pipeline',
        severity: 'medium',
        category: 'architecture',
        description: 'No automated CI workflow (.github/workflows) detected for linting, type-checking, and test execution.',
        recommendation: 'Configure a GitHub Actions workflow to run type-checks and test suites on every pull request.',
      });
    }

    if (!hasReadme) {
      weaknesses.push({
        title: 'Missing Project Documentation (README)',
        severity: 'low',
        category: 'architecture',
        description: 'No top-level README.md file detected describing project installation, architecture, and endpoints.',
        recommendation: 'Create a comprehensive README.md outlining setup steps and architecture guidelines.',
      });
    }

    return {
      detectedArchitecture: {
        pattern: archPattern,
        description: archDescription,
        confidence: archConfidence,
      },
      detectedFrameworks: frameworks.length > 0 ? frameworks : [{ name: 'JavaScript / Node.js', confidence: 0.85 }],
      detectedAPIRoutes: apiRoutes,
      detectedDatabases: databases,
      detectedAuthPatterns: authPatterns,
      detectedTestingFrameworks: testFrameworks,
      detectedConfigFiles: configFiles,
      qualityMetrics,
      weaknesses,
      skills,
    };
  }
}

export const defaultIntelligenceEngine = new RepositoryIntelligenceEngine();
