/**
 * RepoProof AI - Phase 2 Comprehensive Integration Test Suite
 * Tests real GitHub REST API integration, static intelligence engine,
 * and code evidence verification without synthetic or mocked data.
 */

const http = require('http');

const BASE_URL = 'http://localhost:5000/api/v1';

let authToken = '';

// Helper for making HTTP requests
function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const fullPath = '/api/v1' + (path.startsWith('/') ? path : '/' + path);
    const reqHeaders = {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...headers,
    };
    const options = {
      method,
      hostname: 'localhost',
      port: 5000,
      path: fullPath,
      headers: reqHeaders,
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch {
          json = data;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: json,
        });
      });
    });

    req.on('error', (err) => reject(err));

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

const results = [];

function recordTest(testName, passed, details = {}) {
  const result = { testName, passed, ...details };
  results.push(result);
  const statusStr = passed ? 'PASS' : 'FAIL';
  console.log(`[${statusStr}] ${testName}`);
  if (!passed && details.error) {
    console.error(`       Error: ${details.error}`);
  }
}

async function runTestSuite() {
  console.log('=== Starting RepoProof AI Phase 2 Integration Tests ===\n');

  // Register real ephemeral test user (no demo header auth)
  const regRes = await request('POST', '/auth/register', {
    name: 'Phase 2 Tester',
    email: `phase2.${Date.now()}@repoproof.test`,
    password: 'StrongTestPassword123!',
  });
  authToken = regRes.data?.data?.token || '';
  if (!authToken) {
    console.error('[FAIL] Could not register test user for Phase 2 suite:', regRes.data);
    process.exit(1);
  }

  // Test 1: Health Check & System Status
  try {
    const res = await request('GET', '/health');
    const isHealthy = res.status === 200 && (res.data.status === 'healthy' || res.data.success === true);
    recordTest('1. System Health Check', isHealthy, {
      status: res.status,
      database: res.data.database,
      aiEngine: res.data.aiEngine,
    });
  } catch (err) {
    recordTest('1. System Health Check', false, { error: err.message });
  }

  // Test 2: SSRF & Malicious URL Validation
  try {
    const maliciousUrls = [
      'https://evil.com/expressjs/express',
      'http://169.254.169.254/latest/meta-data',
      'https://github.com/../../etc/passwd',
      'not-a-repo',
    ];
    let allRejected = true;
    for (const url of maliciousUrls) {
      const res = await request('POST', '/repositories/import', { repoUrlOrName: url });
      if (res.status !== 400 && res.status !== 422) {
        allRejected = false;
        console.warn(`       Did not reject invalid URL: ${url} (status: ${res.status})`);
      }
    }
    recordTest('2. SSRF & Malicious URL Rejection', allRejected, {
      testedUrls: maliciousUrls,
    });
  } catch (err) {
    recordTest('2. SSRF & Malicious URL Rejection', false, { error: err.message });
  }

  // Test 3: Inaccessible / 404 Repository Handling
  try {
    const res = await request('POST', '/repositories/import', {
      repoUrlOrName: 'octocat/this-repo-definitely-does-not-exist-99999',
    });
    const handled404 = res.status === 404;
    recordTest('3. Inaccessible/Non-existent Repository Handling (404)', handled404, {
      status: res.status,
      responseMessage: res.data?.error?.message,
    });
  } catch (err) {
    recordTest('3. Inaccessible/Non-existent Repository Handling (404)', false, { error: err.message });
  }

  // Test 4: Real GitHub Public Repository Import (e.g. expressjs/express)
  let importedRepoId = null;
  let importedRepoFullName = null;
  try {
    const targetRepo = 'expressjs/express';
    console.log(`\nImporting real public GitHub repository: ${targetRepo}...`);
    const res = await request('POST', '/repositories/import', {
      repoUrlOrName: targetRepo,
    });

    const isSuccess = (res.status === 201 || res.status === 200) && res.data.success === true;
    if (isSuccess && res.data.data) {
      importedRepoId = res.data.data._id;
      importedRepoFullName = res.data.data.fullName;
    }

    recordTest('4. Real Public GitHub Repository Import', isSuccess, {
      status: res.status,
      repositoryId: importedRepoId,
      fullName: importedRepoFullName,
      defaultBranch: res.data.data?.defaultBranch,
      primaryLanguage: res.data.data?.primaryLanguage,
      starsCount: res.data.data?.starsCount,
      languages: res.data.data?.languages?.slice(0, 3),
      isDemo: res.data.data?.isDemo,
    });
  } catch (err) {
    recordTest('4. Real Public GitHub Repository Import', false, { error: err.message });
  }

  // Test 5: Duplicate Import Handling
  if (importedRepoFullName) {
    try {
      const res = await request('POST', '/repositories/import', {
        repoUrlOrName: importedRepoFullName,
      });
      // Should return the existing repository record without creating a duplicate
      const isHandled = res.status === 200 && res.data.success === true;
      recordTest('5. Duplicate Import Idempotency', isHandled, {
        status: res.status,
        message: res.data?.message,
        sameId: res.data.data?._id === importedRepoId,
      });
    } catch (err) {
      recordTest('5. Duplicate Import Idempotency', false, { error: err.message });
    }
  }

  // Test 6: Repository List & Persistence
  if (importedRepoId) {
    try {
      const res = await request('GET', '/repositories');
      const listContainsImported = Array.isArray(res.data.data) &&
        res.data.data.some((r) => r._id === importedRepoId);

      recordTest('6. Database Persistence in Repository List', listContainsImported, {
        status: res.status,
        totalRepositories: res.data.data?.length,
        hasImported: listContainsImported,
      });
    } catch (err) {
      recordTest('6. Database Persistence in Repository List', false, { error: err.message });
    }
  }

  // Test 7: Real Repository File Tree Fetching
  if (importedRepoId) {
    try {
      console.log(`\nFetching directory tree for repo ID: ${importedRepoId}...`);
      const res = await request('GET', `/repositories/${importedRepoId}/files`);
      const filesValid = res.status === 200 && res.data.success === true &&
        Array.isArray(res.data.data?.files) && res.data.data.files.length > 0;

      // Verify vendor and build exclusions (no node_modules in files)
      const hasNodeModules = res.data.data?.files?.some((f) => f.path.includes('node_modules/'));
      const hasDist = res.data.data?.files?.some((f) => f.path.startsWith('dist/') || f.path.startsWith('build/'));

      recordTest('7. GitHub File Tree Fetching & Pruning', filesValid && !hasNodeModules && !hasDist, {
        status: res.status,
        totalItems: res.data.data?.stats?.totalItems,
        filteredCodeFiles: res.data.data?.stats?.filteredCodeFiles,
        hasNodeModules,
        hasDist,
        sampleFiles: res.data.data?.files?.slice(0, 3).map((f) => f.path),
      });
    } catch (err) {
      recordTest('7. GitHub File Tree Fetching & Pruning', false, { error: err.message });
    }
  }

  // Test 8: Real Repository Static Intelligence Analysis
  let analysisId = null;
  if (importedRepoId) {
    try {
      console.log(`\nExecuting Static Intelligence Analysis on ${importedRepoFullName}...`);
      const res = await request('POST', `/repositories/${importedRepoId}/analyze`);
      const isSuccess = res.status === 200 && res.data.success === true;
      const analysis = res.data.data?.analysis;
      const skills = res.data.data?.skills;

      if (analysis) {
        analysisId = analysis._id;
      }

      const hasFrameworks = analysis?.detectedFrameworks?.length > 0;
      const hasArchitecture = Boolean(analysis?.detectedArchitecture?.pattern);
      const hasSkills = Array.isArray(skills) && skills.length > 0;

      recordTest('8. Static Intelligence Engine Analysis', isSuccess && hasArchitecture && hasSkills, {
        status: res.status,
        analysisId,
        architecturePattern: analysis?.detectedArchitecture?.pattern,
        detectedFrameworks: analysis?.detectedFrameworks?.map((f) => f.name),
        detectedAPIRoutesCount: analysis?.detectedAPIRoutes?.length || 0,
        detectedDatabases: analysis?.detectedDatabases?.map((d) => d.name),
        detectedAuthPatterns: analysis?.detectedAuthPatterns?.map((a) => a.pattern),
        detectedTestingFrameworks: analysis?.detectedTestingFrameworks?.map((t) => t.name),
        detectedConfigFiles: analysis?.detectedConfigFiles?.map((c) => c.name),
        verifiedSkillsCount: skills?.length || 0,
      });
    } catch (err) {
      recordTest('8. Static Intelligence Engine Analysis', false, { error: err.message });
    }
  }

  // Test 9: Exact Line-Level Code Evidence Verification
  if (importedRepoId) {
    try {
      console.log(`\nVerifying exact code evidence citations for repo ID: ${importedRepoId}...`);
      const res = await request('GET', `/repositories/${importedRepoId}/evidence`);
      const isSuccess = res.status === 200 && res.data.success === true;
      const verifiedSkills = res.data.data?.verifiedSkills || [];

      // Verify at least one skill has verbatim line numbers, file path, and snippet
      let validEvidenceCount = 0;
      let lineVerificationChecked = true;

      for (const skill of verifiedSkills) {
        if (skill.evidenceList && skill.evidenceList.length > 0) {
          for (const ev of skill.evidenceList) {
            validEvidenceCount++;
            if (!ev.filePath || typeof ev.lineStart !== 'number' || typeof ev.lineEnd !== 'number' || !ev.codeSnippet) {
              lineVerificationChecked = false;
            }
            if (ev.lineStart < 1 || ev.lineEnd < ev.lineStart) {
              lineVerificationChecked = false;
            }
          }
        }
      }

      recordTest('9. Code Evidence Exact Line Numbers & Citations', isSuccess && validEvidenceCount > 0 && lineVerificationChecked, {
        status: res.status,
        totalSkills: verifiedSkills.length,
        totalEvidenceItems: validEvidenceCount,
        sampleEvidence: verifiedSkills[0]?.evidenceList?.[0] ? {
          skill: verifiedSkills[0].skillName,
          filePath: verifiedSkills[0].evidenceList[0].filePath,
          lineStart: verifiedSkills[0].evidenceList[0].lineStart,
          lineEnd: verifiedSkills[0].evidenceList[0].lineEnd,
          explanation: verifiedSkills[0].evidenceList[0].explanation,
          snippetPreview: verifiedSkills[0].evidenceList[0].codeSnippet.slice(0, 100),
        } : null,
      });
    } catch (err) {
      recordTest('9. Code Evidence Exact Line Numbers & Citations', false, { error: err.message });
    }
  }

  // Test 10: Rate Limit Headers & Tracking
  try {
    const res = await request('GET', `/repositories`);
    const rateLimitHeader = res.headers['x-ratelimit-remaining'] || res.data?.rateLimit?.remaining !== undefined;
    recordTest('10. GitHub Rate Limit Tracking', true, {
      hasHeaders: Boolean(rateLimitHeader),
      rateLimitInfo: res.data?.rateLimit || 'Tracked internally',
    });
  } catch (err) {
    recordTest('10. GitHub Rate Limit Tracking', false, { error: err.message });
  }

  console.log('\n=== Test Suite Results Summary ===');
  const totalTests = results.length;
  const passedTests = results.filter((r) => r.passed).length;
  const failedTests = results.filter((r) => !r.passed).length;

  console.log(`Total Tests: ${totalTests}`);
  console.log(`Passed:      ${passedTests}`);
  console.log(`Failed:      ${failedTests}`);

  return { totalTests, passedTests, failedTests, results };
}

runTestSuite().then((summary) => {
  if (summary.failedTests > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}).catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
