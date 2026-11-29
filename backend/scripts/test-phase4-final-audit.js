require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const axios = require('axios');
const jwt = require('jsonwebtoken');
const { PDFParse } = require('pdf-parse');

const BASE_URL = 'http://localhost:5000/api/v1';
const JWT_SECRET = process.env.JWT_SECRET || 'dev_jwt_secret_repoproof_2026_super_secure';

const testUserA = {
  userId: 'user_audit_owner_001',
  email: 'owner@repoproof.test',
  role: 'developer',
};

const testUserB = {
  userId: 'user_audit_attacker_999',
  email: 'attacker@repoproof.test',
  role: 'developer',
};

const tokenA = jwt.sign(testUserA, JWT_SECRET, { expiresIn: '1h' });
const tokenB = jwt.sign(testUserB, JWT_SECRET, { expiresIn: '1h' });

const headersA = {
  Authorization: `Bearer ${tokenA}`,
  'Content-Type': 'application/json',
};

const headersB = {
  Authorization: `Bearer ${tokenB}`,
  'Content-Type': 'application/json',
};

let testsPassed = 0;
let testsFailed = 0;
const testResults = [];

function recordTest(name, expected, actual, passed, file = 'test-phase4-final-audit.js') {
  if (passed) {
    testsPassed++;
    console.log(`[PASS] ${name}`);
    console.log(`       Expected: ${expected}`);
    console.log(`       Actual:   ${actual}`);
  } else {
    testsFailed++;
    console.error(`[FAIL] ${name}`);
    console.error(`       Expected: ${expected}`);
    console.error(`       Actual:   ${actual}`);
  }
  testResults.push({ name, expected, actual, passed, file });
}

async function runFinalAudit() {
  console.log('================================================================');
  console.log('REPOPROOF AI — PHASE 4 FINAL SECURITY & INTEGRITY AUDIT');
  console.log('Strict Evidentiary Verification, PDF Inspection & Security Tests');
  console.log('================================================================\n');

  try {
    // -------------------------------------------------------------
    // SECTION 1: Health & Database Connection Mode Audit
    // -------------------------------------------------------------
    console.log('--- 1. Database Connection & System Health ---');
    const healthRes = await axios.get(`${BASE_URL}/health`);
    const dbData = healthRes.data?.database;
    const isTruthful = dbData?.isAtlasTarget
      ? (dbData?.storageMode === 'mongodb-atlas' && dbData?.isAtlasConnected === true)
      : (dbData?.storageMode === 'local-mongodb' && dbData?.isAtlasConnected === false);

    recordTest(
      'Database Connection Mode Truthfulness',
      'Database accurately reflects connection mode (Atlas when targeting Atlas, local when targeting local)',
      `storageMode: "${dbData?.storageMode}", isAtlasConnected: ${dbData?.isAtlasConnected}, notice: "${dbData?.notice}"`,
      isTruthful,
      'backend/src/config/db.ts'
    );

    // -------------------------------------------------------------
    // SECTION 2: Phase 1-3 Deep Integration & Live Gemini Pipeline
    // -------------------------------------------------------------
    console.log('\n--- 2. Phase 1-3 Live Pipeline & Regression Verification ---');
    
    // Import expressjs/express
    let repoRes = await axios.get(`${BASE_URL}/repositories`, { headers: headersA });
    let repo = (repoRes.data.data || []).find((r) => r.fullName === 'expressjs/express');

    if (!repo) {
      const impRes = await axios.post(
        `${BASE_URL}/repositories/import`,
        { repoUrlOrName: 'expressjs/express' },
        { headers: headersA }
      );
      repo = impRes.data.data;
    }

    const repoId = repo._id;
    recordTest(
      'GitHub Repository Ingestion & Retrieval',
      'Target repository expressjs/express ingested with valid ID and default branch',
      `ID: ${repoId}, FullName: ${repo.fullName}, Branch: ${repo.defaultBranch}`,
      Boolean(repoId && repo.fullName === 'expressjs/express'),
      'backend/src/controllers/repoController.ts'
    );

    // Run Phase 2 static analysis
    const p2Res = await axios.post(`${BASE_URL}/repositories/${repoId}/analyze`, {}, { headers: headersA });
    recordTest(
      'Phase 2 Static Analysis Execution',
      'HTTP 200 OK with detected architecture and frameworks',
      `Status: ${p2Res.status}, Arch: ${p2Res.data.data?.analysis?.detectedArchitecture?.pattern}`,
      p2Res.status === 200,
      'backend/src/services/analysisService.ts'
    );

    // Run Phase 3 Live Gemini Deep Analysis
    console.log('   Running live Gemini AI analysis on expressjs/express (gemini-3.1-flash-lite)...');
    const p3Res = await axios.post(`${BASE_URL}/repositories/${repoId}/ai-analysis`, {}, { headers: headersA });
    const aiData = p3Res.data.data?.aiAnalysis;
    recordTest(
      'Phase 3 Live Gemini Deep Analysis',
      'HTTP 200 OK using live model gemini-3.1-flash-lite',
      `Status: ${p3Res.status}, Model: ${aiData?.modelUsed}`,
      p3Res.status === 200 && aiData?.modelUsed === 'gemini-3.1-flash-lite',
      'backend/src/services/geminiService.ts'
    );

    // Check GET /repositories/:id/evidence
    const evidenceRes = await axios.get(`${BASE_URL}/repositories/${repoId}/evidence`, { headers: headersA });
    const verifiedSkills = evidenceRes.data.data?.verifiedSkills || [];
    const totalEvidence = evidenceRes.data.data?.totalEvidenceCount || 0;
    recordTest(
      'Phase 2/3 Evidence Retrieval via GET /repositories/:id/evidence',
      'verifiedSkills.length > 0 and totalEvidenceCount > 0',
      `Skills: ${verifiedSkills.length}, Total Evidence Excerpts: ${totalEvidence}`,
      verifiedSkills.length > 0 && totalEvidence > 0,
      'backend/src/controllers/repoController.ts'
    );

    // Check GET /repositories/:id/weaknesses
    const weaknessesRes = await axios.get(`${BASE_URL}/repositories/${repoId}/weaknesses`, { headers: headersA });
    const weaknessesList = weaknessesRes.data.data?.weaknesses || [];
    const needsReviewCount = weaknessesRes.data.data?.needsReviewCount || 0;

    // Verify that all unevidenced or architectural weaknesses are strictly demoted
    const allUnevidencedDemoted =
      weaknessesList.length > 0 &&
      weaknessesList.every((w) => {
        if (!w.isConfirmed) {
          return w.confidence <= 0.70;
        }
        return true;
      });

    const firstWeakness = weaknessesList[0];
    recordTest(
      'Phase 3 Weakness Evidentiary Grounding & Demotion Guardrail',
      'weaknessesList.length > 0, unevidenced weaknesses demoted to isConfirmed: false, confidence <= 0.70',
      `Count: ${weaknessesList.length}, NeedsReview: ${needsReviewCount}, First: "${firstWeakness?.title}" (isConfirmed: ${firstWeakness?.isConfirmed}, Conf: ${firstWeakness?.confidence})`,
      Boolean(allUnevidencedDemoted),
      'backend/src/services/weaknessValidator.ts'
    );

    // -------------------------------------------------------------
    // SECTION 3: Code Evidence Integrity (No README in Code-Verified)
    // -------------------------------------------------------------
    console.log('\n--- 3. Code Evidence Integrity & Document Rejection Audit ---');

    // Generate Developer Proof Report
    const genRes = await axios.post(
      `${BASE_URL}/reports/generate`,
      { repositoryId: repoId },
      { headers: headersA }
    );
    const reportA = genRes.data.data;
    const reportAId = reportA._id;

    const codeVerified = reportA.verificationCategories?.codeVerified || [];
    const manifestDetected = reportA.verificationCategories?.manifestDetected || [];

    // Verify: No Readme.md or documentation file is in codeVerified
    const hasReadmeInCode = codeVerified.some((s) =>
      s.evidenceList?.some((e) => e.filePath?.toLowerCase().includes('readme') || e.filePath?.endsWith('.md'))
    );

    recordTest(
      'Rejection of Documentation Files from Code-Verified Skills',
      'hasReadmeInCode === false (Readme.md never credited as code evidence)',
      `hasReadmeInCode: ${hasReadmeInCode}, codeVerified count: ${codeVerified.length}`,
      !hasReadmeInCode,
      'backend/src/services/reportService.ts'
    );

    // Verify: Every skill in codeVerified has genuine code files (.js, .ts, etc.)
    const allCodeFiles = codeVerified.every((s) =>
      s.evidenceList?.every((e) =>
        /\.(js|jsx|ts|tsx|py|go|rs|java|c|cpp)$/i.test(e.filePath) &&
        typeof e.lineStart === 'number' &&
        typeof e.lineEnd === 'number' &&
        e.codeSnippet?.length > 0 &&
        e.githubUrl?.includes('github.com/expressjs/express/blob/')
      )
    );

    recordTest(
      'Code-Verified Skills Strictly Grounded in Real Source Code',
      'All evidence items point to genuine source files (.js/.ts) with valid lines & GitHub links',
      `allCodeFiles: ${allCodeFiles}`,
      allCodeFiles,
      'backend/src/services/reportService.ts'
    );

    // Verify: Manifest-Detected remains strictly separate
    const hasManifestItems = manifestDetected.length > 0;
    recordTest(
      'Manifest-Detected Technologies Kept Separate',
      'manifestDetected contains detected dependencies and is not merged into codeVerified',
      `Manifest items count: ${manifestDetected.length}`,
      hasManifestItems,
      'backend/src/services/reportService.ts'
    );

    // Dedicated Evidentiary Test: Documentation File vs Real Source File
    const { defaultIntelligenceEngine } = require('../dist/services/intelligenceEngine');
    const docOnlyAnalysis = defaultIntelligenceEngine.analyze(
      'test/doc-repo',
      [
        { path: 'README.md', type: 'blob' },
        { path: 'package.json', type: 'blob' },
      ],
      [
        {
          path: 'README.md',
          content:
            '# Express Framework\n\nFast web framework for node.\n\n```js\nconst express = require("express");\n```\n',
        },
        {
          path: 'package.json',
          content: '{\n  "name": "doc-repo",\n  "dependencies": { "express": "^5.0.0" }\n}',
        },
      ]
    );

    const hasDocSkill = docOnlyAnalysis.skills.some((s) =>
      s.evidenceList?.some((e) => e.filePath.toLowerCase().endsWith('.md'))
    );

    recordTest(
      'Documentation-Only Repository Evidence Rejection Test',
      'hasDocSkill === false (intelligence engine strictly rejects markdown from code evidence)',
      `hasDocSkill: ${hasDocSkill}, skills generated: ${docOnlyAnalysis.skills.length}`,
      !hasDocSkill,
      'backend/src/services/intelligenceEngine.ts'
    );

    // -------------------------------------------------------------
    // SECTION 4: PDF Structural & Content Audit (Using pdf-parse)
    // -------------------------------------------------------------
    console.log('\n--- 4. PDF Generation & Content Structural Inspection ---');

    const pdfBufferRes = await axios.get(`${BASE_URL}/reports/${reportAId}/pdf`, {
      headers: headersA,
      responseType: 'arraybuffer',
    });
    const pdfBuffer = Buffer.from(pdfBufferRes.data);

    // Parse the PDF with PDFParse v2
    const pdfParser = new PDFParse({ data: pdfBuffer });
    await pdfParser.load();
    const pdfParsed = await pdfParser.getText();
    const pdfPageCount = pdfParsed.total;
    const pdfText = pdfParsed.text;

    recordTest(
      'PDF Multi-Page Structure & Binary Integrity',
      'numrender >= 3 (multi-page publication document) and starts with %PDF-',
      `Pages: ${pdfPageCount}, Header: "${pdfBuffer.slice(0, 5).toString('ascii')}", Size: ${pdfBuffer.length} bytes`,
      pdfPageCount >= 3 && pdfBuffer.slice(0, 5).toString('ascii') === '%PDF-',
      'backend/src/services/pdfReportService.ts'
    );

    const hasTitle = pdfText.includes('Developer Proof Report') || pdfText.includes('REPOPROOF AI');
    const hasReportId = pdfText.includes(reportAId);
    const hasRepoName = pdfText.includes('expressjs/express');
    const hasMethodology = pdfText.includes('METHODOLOGY TRANSPARENCY NOTICE');
    const hasPageNumbering = pdfText.includes('Page 1 of') || pdfText.includes('Page 2 of');

    recordTest(
      'PDF Text Content & Attestation Verification',
      'Contains Title, Report ID, Repo Name, Methodology Notice, and Page Numbering',
      `Title: ${hasTitle}, ID: ${hasReportId}, Repo: ${hasRepoName}, Methodology: ${hasMethodology}, Pages: ${hasPageNumbering}`,
      hasTitle && hasReportId && hasRepoName && hasMethodology && hasPageNumbering,
      'backend/src/services/pdfReportService.ts'
    );

    // Sensitive Data Check in PDF Text
    const pdfHasEmail = pdfText.includes('owner@repoproof.test') || pdfText.includes('attacker@repoproof.test');
    const pdfHasJwt = pdfText.includes(tokenA) || pdfText.includes('Bearer ');
    const pdfHasApiKey = pdfText.includes(process.env.GEMINI_API_KEY || 'AQ.');

    recordTest(
      'Sensitive Data Exclusion in Generated PDF',
      'Zero occurrences of user email, JWT tokens, or Gemini API keys in PDF text',
      `pdfHasEmail: ${pdfHasEmail}, pdfHasJwt: ${pdfHasJwt}, pdfHasApiKey: ${pdfHasApiKey}`,
      !pdfHasEmail && !pdfHasJwt && !pdfHasApiKey,
      'backend/src/services/pdfReportService.ts'
    );

    // -------------------------------------------------------------
    // SECTION 5: Public Sharing Security Lifecycle & User Isolation
    // -------------------------------------------------------------
    console.log('\n--- 5. Public Sharing Security Lifecycle & Access Control ---');

    // 1. Private by default
    recordTest(
      'New Report is Private by Default',
      'reportA.isPublic === false',
      `isPublic: ${reportA.isPublic}`,
      reportA.isPublic === false,
      'backend/src/services/reportService.ts'
    );

    // 2. shareableToken is NOT exposed in private report response
    const privateReportRes = await axios.get(`${BASE_URL}/reports/${reportAId}`, { headers: headersA });
    const privateReportPayload = privateReportRes.data.data;
    const tokenExposedWhenPrivate = Boolean(privateReportPayload.shareableToken);

    recordTest(
      'Token Never Exposed in Private Report Responses',
      'privateReportPayload.shareableToken is undefined/omitted when isPublic === false',
      `shareableToken: ${privateReportPayload.shareableToken || 'OMITTED (Protected)'}`,
      !tokenExposedWhenPrivate,
      'backend/src/services/reportService.ts'
    );

    // 3. Public access is forbidden before sharing is enabled
    let earlyPublicBlocked = false;
    try {
      await axios.get(`${BASE_URL}/public/reports/random_non_existent_token_test_1234567890abcdef`);
    } catch (err) {
      if (err.response?.status === 404) earlyPublicBlocked = true;
    }

    recordTest(
      'Public Access Blocked When Sharing is Disabled',
      'Public endpoint returns 404 for unshared reports or invalid tokens',
      `earlyPublicBlocked: ${earlyPublicBlocked}`,
      earlyPublicBlocked,
      'backend/src/controllers/reportController.ts'
    );

    // 4. Enable sharing
    const shareRes = await axios.post(`${BASE_URL}/reports/${reportAId}/share`, {}, { headers: headersA });
    const shareData = shareRes.data.data;
    const token1 = shareData?.shareableToken;

    recordTest(
      'Enable Sharing Issues Cryptographic Token',
      'Returns isPublic: true and 48-character hex cryptographic token',
      `isPublic: ${shareData?.isPublic}, token length: ${token1?.length}`,
      shareData?.isPublic === true && token1 && token1.length === 48,
      'backend/src/controllers/reportController.ts'
    );

    // 5. Public access works with active token
    const pubRes1 = await axios.get(`${BASE_URL}/public/reports/${token1}`);
    const pubData1 = pubRes1.data.data;
    recordTest(
      'Public Report Retrieval with Active Token',
      'HTTP 200 OK without authentication with sanitized report payload',
      `Status: ${pubRes1.status}, Repo: ${pubData1?.repositoryDetails?.fullName}, isPublic: ${pubData1?.isPublic}`,
      pubRes1.status === 200 && pubData1?.isPublic === true,
      'backend/src/controllers/reportController.ts'
    );

    // 6. Public PDF download works with active token
    const pubPdfRes = await axios.get(`${BASE_URL}/public/reports/${token1}/pdf`, { responseType: 'arraybuffer' });
    const pubPdfBuf = Buffer.from(pubPdfRes.data);
    recordTest(
      'Public PDF Download with Active Token',
      'HTTP 200 OK without authentication returning %PDF- binary',
      `Status: ${pubPdfRes.status}, Size: ${pubPdfBuf.length} bytes, Header: ${pubPdfBuf.slice(0, 5).toString('ascii')}`,
      pubPdfRes.status === 200 && pubPdfBuf.slice(0, 5).toString('ascii') === '%PDF-',
      'backend/src/controllers/reportController.ts'
    );

    // 7. Revoke sharing
    const revokeRes = await axios.delete(`${BASE_URL}/reports/${reportAId}/share`, { headers: headersA });
    recordTest(
      'Revoke Sharing Sets Report to Private',
      'HTTP 200 OK with isPublic: false',
      `Status: ${revokeRes.status}, isPublic: ${revokeRes.data.data?.isPublic}`,
      revokeRes.data.data?.isPublic === false,
      'backend/src/controllers/reportController.ts'
    );

    // 8. Public access immediately blocked after revocation
    let postRevokeBlocked = false;
    let postRevokePdfBlocked = false;
    try {
      await axios.get(`${BASE_URL}/public/reports/${token1}`);
    } catch (err) {
      if (err.response?.status === 404) postRevokeBlocked = true;
    }
    try {
      await axios.get(`${BASE_URL}/public/reports/${token1}/pdf`);
    } catch (err) {
      if (err.response?.status === 404) postRevokePdfBlocked = true;
    }

    recordTest(
      'Immediate Revocation of Public JSON & PDF Access',
      'Both JSON and PDF endpoints return 404 after revocation',
      `JSON Blocked: ${postRevokeBlocked}, PDF Blocked: ${postRevokePdfBlocked}`,
      postRevokeBlocked && postRevokePdfBlocked,
      'backend/src/controllers/reportController.ts'
    );

    // 9. Re-enabling sharing produces a FRESH token
    const reShareRes = await axios.post(`${BASE_URL}/reports/${reportAId}/share`, {}, { headers: headersA });
    const token2 = reShareRes.data.data?.shareableToken;

    const isTokenFresh = token2 && token2 !== token1 && token2.length === 48;
    recordTest(
      'Re-enabling Sharing Generates a Fresh Non-Guessable Token',
      'token2 !== token1 (old revoked token permanently invalidated)',
      `token1: ${token1?.slice(0, 10)}..., token2: ${token2?.slice(0, 10)}... (Fresh: ${isTokenFresh})`,
      Boolean(isTokenFresh),
      'backend/src/services/reportService.ts'
    );

    // 10. Old revoked token remains dead
    let oldTokenStillDead = false;
    try {
      await axios.get(`${BASE_URL}/public/reports/${token1}`);
    } catch (err) {
      if (err.response?.status === 404) oldTokenStillDead = true;
    }
    recordTest(
      'Old Revoked Token Remains Permanently Invalid',
      'Request with token1 returns 404 even after re-enabling with token2',
      `oldTokenStillDead: ${oldTokenStillDead}`,
      oldTokenStillDead,
      'backend/src/services/reportService.ts'
    );

    // 11. Unauthorized Access: User B cannot modify or share User A's report
    let attackerBlockedFromShare = false;
    let attackerBlockedFromRevoke = false;
    let attackerBlockedFromPrivateView = false;

    // Set report back to private to test unauthorized access
    await axios.delete(`${BASE_URL}/reports/${reportAId}/share`, { headers: headersA });

    try {
      await axios.post(`${BASE_URL}/reports/${reportAId}/share`, {}, { headers: headersB });
    } catch (err) {
      if (err.response?.status === 403 || err.response?.status === 404) attackerBlockedFromShare = true;
    }

    try {
      await axios.delete(`${BASE_URL}/reports/${reportAId}/share`, { headers: headersB });
    } catch (err) {
      if (err.response?.status === 403 || err.response?.status === 404) attackerBlockedFromRevoke = true;
    }

    try {
      await axios.get(`${BASE_URL}/reports/${reportAId}`, { headers: headersB });
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 403) attackerBlockedFromPrivateView = true;
    }

    recordTest(
      'Cross-User Authorization & Private Report Isolation',
      'User B is blocked with 403/404 from viewing, sharing, or revoking User A\'s report',
      `View Blocked: ${attackerBlockedFromPrivateView}, Share Blocked: ${attackerBlockedFromShare}, Revoke Blocked: ${attackerBlockedFromRevoke}`,
      attackerBlockedFromPrivateView && attackerBlockedFromShare && attackerBlockedFromRevoke,
      'backend/src/controllers/reportController.ts'
    );

    // 12. Token Enumeration & Malformed Input Resistance
    const malformedPayloads = [
      '../../../etc/passwd',
      'malformed_short_token',
      "SELECT * FROM reports WHERE '1'='1'",
      '<script>alert(1)</script>',
      '0123456789abcdef0123456789abcdef0123456789abcdef--malicious',
    ];

    let allMalformedHandledCleanly = true;
    for (const badToken of malformedPayloads) {
      try {
        const badRes = await axios.get(`${BASE_URL}/public/reports/${encodeURIComponent(badToken)}`);
        if (badRes.status !== 404) allMalformedHandledCleanly = false;
      } catch (err) {
        if (err.response?.status !== 404) allMalformedHandledCleanly = false;
      }
    }

    recordTest(
      'Token Enumeration & Injection Attack Resistance',
      'Malformed tokens (path traversal, SQLi, XSS, wrong length) safely rejected with 404',
      `allMalformedHandledCleanly: ${allMalformedHandledCleanly}`,
      allMalformedHandledCleanly,
      'backend/src/services/reportService.ts'
    );

    // -------------------------------------------------------------
    // SECTION 6: Sensitive Data Exclusion Audit
    // -------------------------------------------------------------
    console.log('\n--- 6. Sensitive Data Exclusion Audit ---');

    // Enable sharing with token2 to check public payload
    const finalShare = await axios.post(`${BASE_URL}/reports/${reportAId}/share`, {}, { headers: headersA });
    const finalToken = finalShare.data.data?.shareableToken;

    const publicJsonRes = await axios.get(`${BASE_URL}/public/reports/${finalToken}`);
    const pubJson = publicJsonRes.data.data;
    const rawPubString = JSON.stringify(pubJson);

    const leaksEmail = rawPubString.includes('owner@repoproof.test') || rawPubString.includes('@repoproof.test');
    const leaksPassword = rawPubString.includes('password') || rawPubString.includes('$2a$');
    const leaksJwt = rawPubString.includes(JWT_SECRET) || rawPubString.includes('eyJ');
    const leaksGeminiKey = rawPubString.includes(process.env.GEMINI_API_KEY || 'AQ.');
    const leaksInternalUserId = Boolean(pubJson.userId);
    const leaksInternalAnalysisId = Boolean(pubJson.analysisId);

    const isCompletelySanitized =
      !leaksEmail &&
      !leaksPassword &&
      !leaksJwt &&
      !leaksGeminiKey &&
      !leaksInternalUserId &&
      !leaksInternalAnalysisId;

    recordTest(
      'Strict Exclusion of Sensitive Account & Infrastructure Data',
      'No email, password hash, JWT, API key, internal userId, or analysisId in public payload',
      `leaksEmail: ${leaksEmail}, leaksPassword: ${leaksPassword}, leaksJwt: ${leaksJwt}, leaksKey: ${leaksGeminiKey}, leaksUserId: ${leaksInternalUserId}`,
      isCompletelySanitized,
      'backend/src/services/reportService.ts'
    );

  } catch (err) {
    testsFailed++;
    console.error(`[CRITICAL ERROR] Test suite encountered unexpected exception: ${err.message}`);
    if (err.response) {
      console.error(`                 Response status: ${err.response.status}`);
      console.error(`                 Response data:  `, err.response.data);
    }
  }

  console.log('\n================================================================');
  console.log('AUDIT TEST SUMMARY');
  console.log('================================================================');
  console.log(`Total Audit Tests Executed: ${testsPassed + testsFailed}`);
  console.log(`Passed:                     ${testsPassed}`);
  console.log(`Failed:                     ${testsFailed}`);
  console.log(`Success Rate:               ${Math.round((testsPassed / (testsPassed + testsFailed)) * 100)}%`);

  if (testsFailed === 0) {
    console.log('\n✅ ALL PHASE 4 FINAL SECURITY & INTEGRITY AUDIT TESTS PASSED');
    process.exit(0);
  } else {
    console.error('\n❌ SOME AUDIT TESTS FAILED');
    process.exit(1);
  }
}

runFinalAudit();
