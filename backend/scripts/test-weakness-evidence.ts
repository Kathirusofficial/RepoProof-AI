/**
 * RepoProof AI — Phase 3 Weakness Evidentiary Regression Test Suite
 * Tests strict evidence verification for vulnerability claims:
 * 1. Prohibits classifying injection risk as confirmed without user-controlled input + unsafe sink.
 * 2. Re-aligns exact line numbers to genuine source code bounds.
 * 3. Downgrades hypothetical recommendations to 'isConfirmed: false' (needs-manual-review).
 * 4. Ensures AI confidence scores cannot replace concrete code evidence.
 */

import { WeaknessValidator } from '../src/services/weaknessValidator';
import { IWeaknessItem } from '../src/types';

async function runQualityGateTests() {
  console.log('================================================================');
  console.log('REPOPROOF AI — WEAKNESS EVIDENTIARY QUALITY GATE TESTS');
  console.log('================================================================\n');

  let totalTests = 0;
  let passedTests = 0;

  function assert(name: string, condition: boolean, extra: string = '') {
    totalTests++;
    if (condition) {
      passedTests++;
      console.log(`[PASS] ${name}`);
      if (extra) console.log(`       Info: ${extra}`);
    } else {
      console.error(`[FAIL] ${name}`);
      if (extra) console.error(`       Details: ${extra}`);
    }
  }

  // Real source code of examples/multi-router/controllers/api_v1.js from expressjs/express
  const apiV1Content = [
    "'use strict'",
    "",
    "var express = require('../../..');",
    "",
    "var apiv1 = express.Router();",
    "",
    "apiv1.get('/', function(req, res) {",
    "  res.send('Hello from APIv1 root route.');",
    "});",
    "",
    "apiv1.get('/users', function(req, res) {",
    "  res.send('List of APIv1 users.');",
    "});",
    "",
    "module.exports = apiv1;",
    "",
  ].join('\n');

  const fileMap = new Map<string, string>();
  fileMap.set('examples/multi-router/controllers/api_v1.js', apiV1Content);

  // ---------------------------------------------------------------------------
  // TEST 1: Specifically inspect examples/multi-router/controllers/api_v1.js:7-13
  // Claim: "Lack of Input Validation / Injection Risk" on static /users endpoint
  // ---------------------------------------------------------------------------
  const hypotheticalInjectionWeakness: IWeaknessItem = {
    title: 'Lack of Input Validation in Route Handlers — Potential Injection Risk',
    category: 'input-validation',
    severity: 'medium',
    description: 'The controller example does not validate or sanitize incoming request input.',
    whyItMatters: 'Without validation, applications are susceptible to injection attacks or unexpected behavior.',
    location: {
      filePath: 'examples/multi-router/controllers/api_v1.js',
      lineStart: 7,
      lineEnd: 13,
    },
    verbatimSnippet: `apiv1.get('/users', function(req, res) {\n  res.send('List of APIv1 users.');\n});`,
    recommendation: 'Integrate input validation middleware.',
    confidence: 0.90,
    isConfirmed: true, // Initially claimed by LLM as confirmed!
  };

  const validated1 = WeaknessValidator.validateSingleWeakness(hypotheticalInjectionWeakness, fileMap);

  assert(
    '1. Demotes unevidenced injection claim on static route to needs-manual-review (isConfirmed: false)',
    validated1.isConfirmed === false,
    `isConfirmed: ${validated1.isConfirmed} (Expected false)`
  );

  assert(
    '2. Re-aligns exact line bounds: apiv1.get("/users") is lines 11-13 (not 7-13)',
    validated1.location?.lineStart === 11 && validated1.location?.lineEnd === 13,
    `Actual lines: ${validated1.location?.lineStart} – ${validated1.location?.lineEnd}`
  );

  assert(
    '3. Updates whyItMatters to truthfully state static endpoint has no injection sink',
    Boolean(validated1.whyItMatters && validated1.whyItMatters.includes('Static endpoint returns hardcoded data with no direct injection sink')),
    `whyItMatters: "${validated1.whyItMatters?.substring(0, 70)}..."`
  );

  assert(
    '4. Confidence score capped at 0.70; AI confidence cannot override missing evidence',
    (validated1.confidence || 0) <= 0.70,
    `Confidence score: ${validated1.confidence}`
  );

  // ---------------------------------------------------------------------------
  // TEST 2: Genuine Vulnerability with Evidenced User Input and Unsafe Sink
  // ---------------------------------------------------------------------------
  const genuineVulnFile = [
    "app.get('/search', function(req, res) {",
    "  var query = req.query.q;",
    "  db.query('SELECT * FROM items WHERE name = ' + query);",
    "});",
  ].join('\n');

  fileMap.set('src/controllers/search.js', genuineVulnFile);

  const genuineWeakness: IWeaknessItem = {
    title: 'SQL Injection in Search Query',
    category: 'security',
    severity: 'critical',
    description: 'User-controlled input concatenated into database query without parameterization.',
    whyItMatters: 'Allows arbitrary database query execution.',
    location: {
      filePath: 'src/controllers/search.js',
      lineStart: 1,
      lineEnd: 4,
    },
    verbatimSnippet: [
      "app.get('/search', function(req, res) {",
      "  var query = req.query.q;",
      "  db.query('SELECT * FROM items WHERE name = ' + query);",
      "});",
    ].join('\n'),
    recommendation: 'Use parameterized queries.',
    confidence: 0.95,
    isConfirmed: true,
  };

  const validated2 = WeaknessValidator.validateSingleWeakness(genuineWeakness, fileMap);

  assert(
    '5. Confirms real vulnerability where user input (req.query) and unsafe sink (db.query) are evidenced',
    validated2.isConfirmed === true,
    `isConfirmed: ${validated2.isConfirmed} (Expected true for real user input + sink)`
  );

  // ---------------------------------------------------------------------------
  // TEST 3: Non-existent File Citation (Hallucination Defense)
  // ---------------------------------------------------------------------------
  const hallucinatedWeakness: IWeaknessItem = {
    title: 'Unauthenticated Admin Endpoint',
    category: 'security',
    severity: 'high',
    description: 'Admin endpoint has no auth middleware.',
    location: {
      filePath: 'src/routes/admin_nonexistent.js',
      lineStart: 1,
      lineEnd: 5,
    },
    verbatimSnippet: 'router.delete("/all", adminController.deleteAll);',
    recommendation: 'Add auth middleware.',
    confidence: 0.99,
    isConfirmed: true,
  };

  const validated3 = WeaknessValidator.validateSingleWeakness(hallucinatedWeakness, fileMap);

  assert(
    '6. Non-existent file citation is strictly demoted to isConfirmed: false',
    validated3.isConfirmed === false,
    `isConfirmed: ${validated3.isConfirmed} for missing file`
  );

  // ---------------------------------------------------------------------------
  // SUMMARY
  // ---------------------------------------------------------------------------
  console.log('\n================================================================');
  console.log('QUALITY GATE TEST SUMMARY');
  console.log('================================================================');
  console.log(`Total Quality Gate Tests: ${totalTests}`);
  console.log(`Passed:                   ${passedTests}`);
  console.log(`Failed:                   ${totalTests - passedTests}`);
  console.log(`Success Rate:             ${Math.round((passedTests / totalTests) * 100)}%`);

  if (totalTests === passedTests) {
    console.log('\n✅ ALL QUALITY GATE & EVIDENCE REGRESSION TESTS PASSED');
    process.exit(0);
  } else {
    console.log(`\n❌ ${totalTests - passedTests} TESTS FAILED`);
    process.exit(1);
  }
}

runQualityGateTests().catch((err) => {
  console.error('Fatal Quality Gate test error:', err);
  process.exit(1);
});
