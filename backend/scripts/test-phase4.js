require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const axios = require('axios');
const jwt = require('jsonwebtoken');

const BASE_URL = 'http://localhost:5000/api/v1';
const JWT_SECRET = process.env.JWT_SECRET || 'dev_jwt_secret_repoproof_2026_super_secure';

const testUserId = 'test-phase4-developer-001';
const authToken = jwt.sign(
  { userId: testUserId, email: 'developer@repoproof.test', role: 'developer' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const otherUserId = 'unauthorized-user-999';
const unauthorizedToken = jwt.sign(
  { userId: otherUserId, email: 'hacker@repoproof.test', role: 'developer' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const authHeaders = {
  Authorization: `Bearer ${authToken}`,
  'Content-Type': 'application/json',
};

const unauthorizedHeaders = {
  Authorization: `Bearer ${unauthorizedToken}`,
  'Content-Type': 'application/json',
};

let testReportId = null;
let testReportSlug = null;
let testShareToken = null;
let testRepositoryId = null;

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, testName, details = '') {
  if (condition) {
    testsPassed++;
    console.log(`[PASS] ${testName}`);
    if (details) console.log(`       Info: ${details}`);
  } else {
    testsFailed++;
    console.error(`[FAIL] ${testName}`);
    if (details) console.error(`       Error: ${details}`);
  }
}

async function runPhase4Tests() {
  console.log('================================================================');
  console.log('REPOPROOF AI — PHASE 4 COMPREHENSIVE AUTOMATED TEST SUITE');
  console.log('Developer Proof Report, PDF Engine & Secure Verification Sharing');
  console.log('================================================================\n');

  try {
    // 1. Health check
    const healthRes = await axios.get(`${BASE_URL}/health`);
    assert(
      healthRes.status === 200 && healthRes.data.status === 'healthy',
      'Test 1: Backend service & health check',
      `DB: ${healthRes.data.database?.type || 'active'} | AI: ${healthRes.data.aiEngine?.mode || 'live'}`
    );

    // 2. Fetch or import repository
    let repoRes = await axios.get(`${BASE_URL}/repositories`, { headers: authHeaders });
    let repoList = repoRes.data.data || [];
    let expressRepo = repoList.find((r) => r.fullName === 'expressjs/express');

    if (!expressRepo) {
      console.log('   Importing expressjs/express for Phase 4 tests...');
      const importRes = await axios.post(
        `${BASE_URL}/repositories/import`,
        { repoUrlOrName: 'expressjs/express' },
        { headers: authHeaders }
      );
      expressRepo = importRes.data.data;
    }

    testRepositoryId = expressRepo._id;
    assert(
      Boolean(testRepositoryId),
      'Test 2: Repository retrieval for Phase 4 target',
      `Target repository: ${expressRepo.fullName} (ID: ${testRepositoryId})`
    );

    // Ensure Phase 2 static analysis exists
    await axios.post(
      `${BASE_URL}/repositories/${testRepositoryId}/analyze`,
      {},
      { headers: authHeaders }
    );

    // 3. Test Report Generation (POST /reports/generate)
    const genRes = await axios.post(
      `${BASE_URL}/reports/generate`,
      { repositoryId: testRepositoryId },
      { headers: authHeaders }
    );

    const report = genRes.data.data;
    testReportId = report._id;
    testReportSlug = report.reportSlug;
    testShareToken = report.shareableToken;

    assert(
      genRes.status === 201 && Boolean(testReportId) && Boolean(testShareToken),
      'Test 3: Report generation with unique ID & share token',
      `Report ID: ${testReportId} | Slug: ${testReportSlug} | Token: ${testShareToken?.slice(0, 10)}...`
    );

    // 4. Test Skill Verification Categories Segregation
    const cats = report.verificationCategories;
    const hasCodeVerified = Array.isArray(cats?.codeVerified) && cats.codeVerified.length > 0;
    const hasManifest = Array.isArray(cats?.manifestDetected);
    const hasAiInferred = Array.isArray(cats?.aiInferred);
    const hasManualReview = Array.isArray(cats?.needsManualReview);

    assert(
      hasCodeVerified && hasManifest && hasAiInferred && hasManualReview,
      'Test 4: Strict segregation of 4 verification categories',
      `Code-Verified: ${cats.codeVerified.length} | Manifest: ${cats.manifestDetected.length} | AI-Inferred: ${cats.aiInferred.length} | Manual Review: ${cats.needsManualReview.length}`
    );

    // 5. Test Exact Evidence Paths, Line Numbers and GitHub links
    const firstSkill = cats.codeVerified[0];
    const firstEvidence = firstSkill?.evidenceList?.[0];
    const hasValidEvidence =
      firstEvidence?.filePath &&
      typeof firstEvidence.lineStart === 'number' &&
      typeof firstEvidence.lineEnd === 'number' &&
      firstEvidence.codeSnippet &&
      firstEvidence.githubUrl?.includes('github.com');

    assert(
      hasValidEvidence,
      'Test 5: Exact source code evidence paths, line numbers & GitHub URL links',
      `Path: ${firstEvidence?.filePath}:${firstEvidence?.lineStart}-${firstEvidence?.lineEnd} | URL: ${firstEvidence?.githubUrl}`
    );

    // 6. Test PDF Generation and Download (GET /reports/:id/pdf)
    const pdfRes = await axios.get(`${BASE_URL}/reports/${testReportId}/pdf`, {
      headers: authHeaders,
      responseType: 'arraybuffer',
    });

    const pdfBuffer = Buffer.from(pdfRes.data);
    const isPdfHeader = pdfBuffer.slice(0, 5).toString('ascii') === '%PDF-';
    const isReadableSize = pdfBuffer.length > 1000;

    assert(
      pdfRes.status === 200 &&
        pdfRes.headers['content-type'] === 'application/pdf' &&
        isPdfHeader &&
        isReadableSize,
      'Test 6: Multi-page PDF generation & download binary stream',
      `Content-Type: ${pdfRes.headers['content-type']} | Size: ${pdfBuffer.length} bytes | Header: %PDF- verified`
    );

    // 7. Test Report History Persistence
    // Generate a second report version to test history
    const gen2Res = await axios.post(
      `${BASE_URL}/reports/generate`,
      { repositoryId: testRepositoryId },
      { headers: authHeaders }
    );
    const report2 = gen2Res.data.data;

    const historyRes = await axios.get(`${BASE_URL}/reports?repositoryId=${testRepositoryId}`, {
      headers: authHeaders,
    });
    const historyList = historyRes.data.data || [];

    assert(
      historyList.length >= 2,
      'Test 7: Report history persistence across multiple generations',
      `Retrieved ${historyList.length} report versions for repository ${testRepositoryId}`
    );

    // 8. Test Share Link Creation (POST /reports/:id/share)
    const shareRes = await axios.post(
      `${BASE_URL}/reports/${testReportId}/share`,
      {},
      { headers: authHeaders }
    );
    assert(
      shareRes.status === 200 && shareRes.data.data?.isPublic === true,
      'Test 8: Enable public sharing and obtain share URL',
      `isPublic: ${shareRes.data.data?.isPublic} | URL: ${shareRes.data.data?.shareUrl}`
    );

    // 9. Test Public Access Without Authentication (GET /public/reports/:token)
    const publicRes = await axios.get(`${BASE_URL}/public/reports/${testShareToken}`);
    const pubReport = publicRes.data.data;

    assert(
      publicRes.status === 200 &&
        pubReport.isPublic === true &&
        pubReport.developerProfile?.name &&
        pubReport.repositoryDetails?.fullName === 'expressjs/express',
      'Test 9: Public report access without authentication',
      `Developer: ${pubReport.developerProfile?.name} | Repo: ${pubReport.repositoryDetails?.fullName}`
    );

    // 10. Test Sensitive Data Exclusion in Public Payloads
    const rawPublicJson = JSON.stringify(pubReport);
    const noEmail = !pubReport.email && !rawPublicJson.includes('developer@repoproof.test');
    const noTokens = !rawPublicJson.includes(JWT_SECRET) && !rawPublicJson.includes('password');
    const noApiKey = !rawPublicJson.includes(process.env.GEMINI_API_KEY || 'AQ.');

    assert(
      noEmail && noTokens && noApiKey,
      'Test 10: Sensitive data exclusion from public verification report',
      'Private email, credentials, and API keys are strictly excluded'
    );

    // 11. Test Public PDF Download Without Authentication (GET /public/reports/:token/pdf)
    const publicPdfRes = await axios.get(`${BASE_URL}/public/reports/${testShareToken}/pdf`, {
      responseType: 'arraybuffer',
    });
    const publicPdfBuffer = Buffer.from(publicPdfRes.data);
    assert(
      publicPdfRes.status === 200 &&
        publicPdfRes.headers['content-type'] === 'application/pdf' &&
        publicPdfBuffer.slice(0, 5).toString('ascii') === '%PDF-',
      'Test 11: Public verified PDF download without authentication',
      `Status: 200 OK | Size: ${publicPdfBuffer.length} bytes`
    );

    // 12. Test Share Link Revocation (DELETE /reports/:id/share)
    const revokeRes = await axios.delete(`${BASE_URL}/reports/${testReportId}/share`, {
      headers: authHeaders,
    });
    assert(
      revokeRes.status === 200 && revokeRes.data.data?.isPublic === false,
      'Test 12: Revoke share link and set report back to private',
      `isPublic: ${revokeRes.data.data?.isPublic}`
    );

    // 13. Test Private Report Protection
    let publicAccessDenied = false;
    try {
      await axios.get(`${BASE_URL}/public/reports/${testShareToken}`);
    } catch (err) {
      if (err.response?.status === 404) publicAccessDenied = true;
    }
    assert(
      publicAccessDenied,
      'Test 13: Private report protection prevents public access after revocation',
      'Public endpoint returned 404 for revoked/private report'
    );

    // 14. Test Unauthorized Access by Another User
    let unauthorizedBlocked = false;
    try {
      await axios.delete(`${BASE_URL}/reports/${testReportId}/share`, {
        headers: unauthorizedHeaders,
      });
    } catch (err) {
      if (err.response?.status === 403 || err.response?.status === 404) unauthorizedBlocked = true;
    }
    assert(
      unauthorizedBlocked,
      'Test 14: Unauthorized report modification strictly forbidden',
      'Non-owner token rejected with 403 Forbidden or 404 Not Found'
    );

    // 15. Test Transparent Assessment Methodology (No Employability Score)
    const methNote = report.assessment?.methodologyNote;
    const hasBreadth = typeof report.assessment?.technicalBreadth?.score === 'number';
    const noFakeEmployability = !report.employabilityScore && !report.placementGuarantee;

    assert(
      hasBreadth && Boolean(methNote) && noFakeEmployability,
      'Test 15: Transparent methodology without fake employability scores or guarantees',
      `Methodology: "${methNote?.slice(0, 70)}..."`
    );

    // 16. Test Phase 1, 2, 3 Regressions
    const evidenceRes = await axios.get(`${BASE_URL}/repositories/${testRepositoryId}/evidence`, {
      headers: authHeaders,
    });
    const weaknessesRes = await axios.get(`${BASE_URL}/repositories/${testRepositoryId}/weaknesses`, {
      headers: authHeaders,
    });

    assert(
      evidenceRes.status === 200 && weaknessesRes.status === 200,
      'Test 16: Phase 1, 2, and 3 regression verification',
      `Evidence count: ${evidenceRes.data.data?.length || 0} | Weaknesses count: ${weaknessesRes.data.data?.length || 0}`
    );

  } catch (err) {
    testsFailed++;
    console.error(`[EXCEPTION] Unhandled error in test suite: ${err.message}`);
    if (err.response) {
      console.error(`            Status: ${err.response.status}`);
      console.error(`            Response data:`, err.response.data);
    }
  }

  console.log('\n================================================================');
  console.log('PHASE 4 TEST SUMMARY');
  console.log('================================================================');
  console.log(`Total Tests Executed: ${testsPassed + testsFailed}`);
  console.log(`Passed:               ${testsPassed}`);
  console.log(`Failed:               ${testsFailed}`);
  console.log(`Success Rate:         ${Math.round((testsPassed / (testsPassed + testsFailed)) * 100)}%`);

  if (testsFailed === 0) {
    console.log('\n✅ ALL PHASE 4 COMPREHENSIVE TESTS PASSED SUCCESSFULLY');
    process.exit(0);
  } else {
    console.error('\n❌ SOME PHASE 4 TESTS FAILED');
    process.exit(1);
  }
}

runPhase4Tests();
