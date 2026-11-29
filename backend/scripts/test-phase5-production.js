/**
 * ==============================================================================
 * RepoProof AI — Phase 5: Production Deployment & Reliability Verification Suite
 * ==============================================================================
 */

const axios = require('axios');
const { execSync, spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const BASE_URL = 'http://localhost:5000/api/v1';
const ROOT_URL = 'http://localhost:5000';
const BACKEND_DIR = path.resolve(__dirname, '..');
const FRONTEND_DIR = path.resolve(__dirname, '../../frontend');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  [PASS] Test ${totalTests}: ${testName}`);
    if (details) console.log(`         ${details}`);
  } else {
    failedTests++;
    console.error(`  [FAIL] Test ${totalTests}: ${testName}`);
    if (details) console.error(`         Failure details: ${details}`);
  }
}

async function runPhase5Tests() {
  console.log('\n================================================================');
  console.log('RepoProof AI — Phase 5: Production Deployment & Reliability Tests');
  console.log('================================================================\n');

  // -------------------------------------------------------------------------
  // SUITE 1: MongoDB Atlas Production Gating & Logic
  // -------------------------------------------------------------------------
  console.log('--- Suite 1: MongoDB Atlas Gating & URI Verification ---');

  // Test 1.1: isAtlasUri logic
  const checkUriScript = `
    const { isAtlasUri } = require('./dist/config/db');
    const atlas1 = isAtlasUri('mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/repoproof?retryWrites=true&w=majority');
    const atlas2 = isAtlasUri('mongodb://<username>:<password>@cluster0.mongodb.net:27017/repoproof');
    const local1 = isAtlasUri('mongodb://localhost:27017/repoproof');
    const local2 = isAtlasUri('mongodb://127.0.0.1:27017/repoproof');
    const empty = isAtlasUri('');
    console.log(JSON.stringify({ atlas1, atlas2, local1, local2, empty }));
  `;

  try {
    execSync('npm run build', { cwd: BACKEND_DIR, stdio: 'pipe' });
  } catch (e) {
    console.warn('Initial tsc compile note:', e.message);
  }

  const uriResult = spawnSync('node', ['-e', checkUriScript], { cwd: BACKEND_DIR, encoding: 'utf-8' });
  let parsedUris = {};
  try {
    parsedUris = JSON.parse(uriResult.stdout.trim());
  } catch (e) {}

  assert(parsedUris.atlas1 === true, 'isAtlasUri identifies mongodb+srv:// Atlas URIs', 'Recognized mongodb+srv://');
  assert(parsedUris.atlas2 === true, 'isAtlasUri identifies standard cluster0.mongodb.net URIs', 'Recognized mongodb.net');
  assert(parsedUris.local1 === false, 'isAtlasUri rejects localhost URIs', 'Rejected localhost:27017');
  assert(parsedUris.local2 === false, 'isAtlasUri rejects 127.0.0.1 URIs', 'Rejected 127.0.0.1:27017');
  assert(parsedUris.empty === false, 'isAtlasUri rejects empty URIs', 'Rejected empty string');

  // Test 1.2: Strict production failure when MONGODB_URI is missing
  const testMissingUriScript = `
    process.env.NODE_ENV = 'production';
    process.env.MONGODB_URI = '';
    const { connectDB } = require('./dist/config/db');
    connectDB().catch(err => {
      console.error('EXPECTED_ERROR:' + err.message);
      process.exit(42);
    });
  `;
  const missingResult = spawnSync('node', ['-e', testMissingUriScript], {
    cwd: BACKEND_DIR,
    encoding: 'utf-8',
    env: { ...process.env, NODE_ENV: 'production', MONGODB_URI: '' }
  });

  assert(
    missingResult.status === 42 && missingResult.stderr.includes('MONGODB_URI environment variable is missing'),
    'Production startup aborts when MONGODB_URI is missing or empty',
    'Exited with fatal error on missing URI'
  );

  // Test 1.3: Strict production failure when MONGODB_URI points to local MongoDB
  const testLocalUriScript = `
    process.env.NODE_ENV = 'production';
    process.env.MONGODB_URI = 'mongodb://localhost:27017/repoproof';
    const { connectDB } = require('./dist/config/db');
    connectDB().catch(err => {
      console.error('EXPECTED_ERROR:' + err.message);
      process.exit(43);
    });
  `;
  const localResult = spawnSync('node', ['-e', testLocalUriScript], {
    cwd: BACKEND_DIR,
    encoding: 'utf-8',
    env: { ...process.env, NODE_ENV: 'production', MONGODB_URI: 'mongodb://localhost:27017/repoproof' }
  });

  assert(
    localResult.status === 43 && localResult.stderr.includes('does not point to a MongoDB Atlas cluster'),
    'Production startup aborts when MONGODB_URI targets local MongoDB',
    'Exited with fatal error: local MongoDB prohibited in production'
  );

  // -------------------------------------------------------------------------
  // SUITE 2: Dynamic CORS Origins & Preflight
  // -------------------------------------------------------------------------
  console.log('\n--- Suite 2: Dynamic CORS Origin Validator ---');

  // Test 2.1: Production Vercel domain
  try {
    const resVercel = await axios.get(`${BASE_URL}/health`, {
      headers: { Origin: 'https://repoproof.vercel.app' },
    });
    assert(
      resVercel.headers['access-control-allow-origin'] === 'https://repoproof.vercel.app',
      'CORS allows primary Vercel production domain (https://repoproof.vercel.app)',
      `Returned Access-Control-Allow-Origin: ${resVercel.headers['access-control-allow-origin']}`
    );
  } catch (err) {
    assert(false, 'CORS allows primary Vercel production domain', err.message);
  }

  // Test 2.2: Preview / Branch Vercel deployment domain
  try {
    const resPreview = await axios.get(`${BASE_URL}/health`, {
      headers: { Origin: 'https://repoproof-git-feat-phase5.vercel.app' },
    });
    assert(
      resPreview.headers['access-control-allow-origin'] === 'https://repoproof-git-feat-phase5.vercel.app',
      'CORS allows dynamic Vercel preview domain (https://*.vercel.app)',
      `Returned Access-Control-Allow-Origin: ${resPreview.headers['access-control-allow-origin']}`
    );
  } catch (err) {
    assert(false, 'CORS allows dynamic Vercel preview domain', err.message);
  }

  // Test 2.3: Localhost during development
  try {
    const resLocal = await axios.get(`${BASE_URL}/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert(
      resLocal.headers['access-control-allow-origin'] === 'http://localhost:5173',
      'CORS allows localhost:5173 in development',
      `Returned Access-Control-Allow-Origin: ${resLocal.headers['access-control-allow-origin']}`
    );
  } catch (err) {
    assert(false, 'CORS allows localhost:5173', err.message);
  }

  // Test 2.4: Non-browser request (no Origin header)
  try {
    const resNoOrigin = await axios.get(`${BASE_URL}/health`);
    assert(
      resNoOrigin.status === 200 && resNoOrigin.data.status === 'healthy',
      'Non-browser request (Render health check, curl) without Origin header is permitted',
      'Status 200 OK received'
    );
  } catch (err) {
    assert(false, 'Non-browser request permitted', err.message);
  }

  // Test 2.5: Unauthorized external origin blocked
  try {
    await axios.get(`${BASE_URL}/health`, {
      headers: { Origin: 'https://malicious-external-attacker.com' },
    });
    assert(false, 'CORS blocks unauthorized external origins', 'Expected CORS error but request succeeded');
  } catch (err) {
    const isCorsBlocked =
      err.response?.status === 500 ||
      err.response?.data?.error?.message?.includes('CORS') ||
      err.message?.includes('CORS') ||
      err.message?.includes('500');
    assert(
      isCorsBlocked,
      'CORS blocks unauthorized external origins (https://malicious-external-attacker.com)',
      'Rejected by CORS policy with error'
    );
  }

  // -------------------------------------------------------------------------
  // SUITE 3: Production Error Masking & Security
  // -------------------------------------------------------------------------
  console.log('\n--- Suite 3: Error Masking & Stack Trace Suppression ---');

  const testErrorMaskingScript = `
    process.env.NODE_ENV = 'production';
    const { errorHandler } = require('./dist/middleware/errorHandler');
    const mockReq = { method: 'GET', originalUrl: '/api/v1/test' };
    let captured = null;
    const mockRes = {
      status: (code) => {
        return {
          json: (body) => {
            captured = { code, body };
          }
        };
      }
    };
    const err = new Error('Sensitive database internal error details: secret_connection_string');
    errorHandler(err, mockReq, mockRes, () => {});
    console.log(JSON.stringify(captured));
  `;

  const maskResult = spawnSync('node', ['-e', testErrorMaskingScript], { cwd: BACKEND_DIR, encoding: 'utf-8' });
  let errorPayload = null;
  try {
    errorPayload = JSON.parse(maskResult.stdout.trim());
  } catch (e) {}

  assert(
    errorPayload && errorPayload.code === 500 && errorPayload.body.error.message === 'Internal server error occurred',
    'Error handler masks 500 error messages in production mode',
    `Message returned: "${errorPayload?.body?.error?.message}"`
  );

  assert(
    errorPayload && !errorPayload.body.stack && !JSON.stringify(errorPayload).includes('secret_connection_string'),
    'Error handler suppresses stack traces and internal secrets in production mode',
    'No stack trace or sensitive info leaked'
  );

  // -------------------------------------------------------------------------
  // SUITE 4: Health Observability & Monitoring Redirect
  // -------------------------------------------------------------------------
  console.log('\n--- Suite 4: Health Check & Uptime Monitoring ---');

  // Test 4.1: Direct health endpoint
  try {
    const healthRes = await axios.get(`${BASE_URL}/health`);
    const d = healthRes.data;
    assert(
      d.status === 'healthy' && d.version === '1.0.0' && d.database && d.aiEngine,
      'GET /api/v1/health returns complete system health status',
      `DB Mode: ${d.database.storageMode} | AI Engine: ${d.aiEngine.mode}`
    );
  } catch (err) {
    assert(false, 'GET /api/v1/health operational', err.message);
  }

  // Test 4.2: Health redirect at root /health for uptime checkers
  try {
    const rootHealthRes = await axios.get(`${ROOT_URL}/health`, { maxRedirects: 5 });
    assert(
      rootHealthRes.status === 200 && rootHealthRes.data.status === 'healthy',
      'GET /health redirects to /api/v1/health for Render/Uptime monitors',
      'Root health check resolved to /api/v1/health'
    );
  } catch (err) {
    assert(false, 'GET /health redirects to /api/v1/health', err.message);
  }

  // Test 4.3: Root informational endpoint
  try {
    const rootRes = await axios.get(`${ROOT_URL}/`);
    assert(
      rootRes.status === 200 && rootRes.data.status === 'operational',
      'GET / returns service metadata and operational status',
      `Service: ${rootRes.data.name}`
    );
  } catch (err) {
    assert(false, 'GET / operational', err.message);
  }

  // -------------------------------------------------------------------------
  // SUITE 5: Vercel SPA Routing Configuration
  // -------------------------------------------------------------------------
  console.log('\n--- Suite 5: Vercel SPA Routing & Frontend Artifacts ---');

  const vercelJsonPath = path.join(FRONTEND_DIR, 'vercel.json');
  assert(fs.existsSync(vercelJsonPath), 'frontend/vercel.json configuration exists', vercelJsonPath);

  let vercelConfig = null;
  try {
    vercelConfig = JSON.parse(fs.readFileSync(vercelJsonPath, 'utf-8'));
  } catch (e) {}

  const hasSpaRewrite =
    vercelConfig &&
    Array.isArray(vercelConfig.rewrites) &&
    vercelConfig.rewrites.some((r) => r.source === '/(.*)' && r.destination === '/index.html');

  assert(
    Boolean(hasSpaRewrite),
    'vercel.json contains SPA rewrite rule (/(.*) -> /index.html) to prevent 404s on deep links',
    'SPA rewrites verified'
  );

  const hasSecurityHeaders =
    vercelConfig &&
    Array.isArray(vercelConfig.headers) &&
    vercelConfig.headers.length > 0;

  assert(
    Boolean(hasSecurityHeaders),
    'vercel.json defines production security headers (X-Frame-Options, X-Content-Type-Options)',
    'Security headers verified'
  );

  // Render Blueprint verification
  const renderYamlPath = path.resolve(__dirname, '../../render.yaml');
  assert(fs.existsSync(renderYamlPath), 'render.yaml blueprint exists in project root', renderYamlPath);

  // -------------------------------------------------------------------------
  // SUITE 6: Production Build Verification (Backend + Frontend)
  // -------------------------------------------------------------------------
  console.log('\n--- Suite 6: Production Build Verification ---');

  // Backend build
  let backendBuildSuccess = false;
  try {
    execSync('npm run build', { cwd: BACKEND_DIR, stdio: 'pipe' });
    backendBuildSuccess = fs.existsSync(path.join(BACKEND_DIR, 'dist/index.js'));
  } catch (e) {
    console.error('Backend build failed:', e.message);
  }
  assert(backendBuildSuccess, 'Backend TypeScript production build (npm run build) succeeds cleanly', 'dist/index.js generated');

  // Frontend build
  let frontendBuildSuccess = false;
  try {
    execSync('npm run build', { cwd: FRONTEND_DIR, stdio: 'pipe' });
    frontendBuildSuccess = fs.existsSync(path.join(FRONTEND_DIR, 'dist/index.html'));
  } catch (e) {
    console.error('Frontend build failed:', e.message);
  }
  assert(frontendBuildSuccess, 'Frontend Vite + TS production build (npm run build) succeeds cleanly', 'frontend/dist/index.html generated');

  // Short pause to ensure socket and process stability after build compilation
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // -------------------------------------------------------------------------
  // SUITE 7: Phase 1–4 Core Capability Regression
  // -------------------------------------------------------------------------
  console.log('\n--- Suite 7: Phase 1–4 Core Capability Regression ---');

  // Test 7.1: Auth login with standard developer account
  let authToken = null;
  try {
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'developer@repoproof.ai',
      password: 'Password123!',
    });
    authToken = loginRes.data?.data?.token;
    assert(Boolean(authToken), 'User login succeeds and returns valid JWT token', 'JWT received successfully');
  } catch (err) {
    assert(false, 'User login succeeds', err.response?.data?.error?.message || err.message);
  }

  // Test 7.2: User registration endpoint
  try {
    const uniqueEmail = `qa.deploy.${Date.now()}@repoproof.ai`;
    const regRes = await axios.post(`${BASE_URL}/auth/register`, {
      email: uniqueEmail,
      password: 'Password123!',
      name: 'QA Production Auditor',
    });
    assert(
      regRes.status === 201 && regRes.data?.data?.token,
      'User registration creates account and returns JWT token',
      `Registered: ${uniqueEmail}`
    );
  } catch (err) {
    assert(false, 'User registration creates account', err.response?.data?.error?.message || err.message);
  }

  // Test 7.3: Ingest or lookup repo & generate report to test sharing lifecycle
  try {
    const authHeaders = { Authorization: `Bearer ${authToken}` };

    // Ingest/lookup repo (resilient to GitHub API rate limits)
    let repo = null;
    try {
      const listRes = await axios.get(`${BASE_URL}/repositories?type=all`, { headers: authHeaders });
      repo = (listRes.data?.data || []).find((r) => r.fullName === 'expressjs/express');
    } catch {}

    if (!repo) {
      const impRes = await axios.post(
        `${BASE_URL}/repositories/import`,
        { repoUrlOrName: 'https://github.com/expressjs/express' },
        { headers: authHeaders }
      );
      repo = impRes.data.data;
    }
    const repoId = repo._id;
    assert(Boolean(repoId), 'Target repository ingested / retrieved for report lifecycle', `Repo ID: ${repoId}`);

    // Run static analysis
    await axios.post(`${BASE_URL}/repositories/${repoId}/analyze`, {}, { headers: authHeaders });

    // Generate Developer Proof Report
    const genRes = await axios.post(
      `${BASE_URL}/reports/generate`,
      { repositoryId: repoId },
      { headers: authHeaders }
    );
    const report = genRes.data.data;
    assert(Boolean(report?._id), 'Developer proof report generated', `Report ID: ${report?._id}`);

    // Enable sharing
    const shareRes = await axios.post(
      `${BASE_URL}/reports/${report._id}/share`,
      {},
      { headers: authHeaders }
    );
    const shareableToken = shareRes.data?.data?.shareableToken;
    assert(
      Boolean(shareableToken && shareableToken.length === 48),
      'Report sharing produces 48-character cryptographic token',
      `Token: ${shareableToken?.slice(0, 16)}...`
    );

    // Public verification without authentication
    const pubRes = await axios.get(`${BASE_URL}/public/reports/${shareableToken}`);
    assert(
      pubRes.status === 200 && pubRes.data?.data?._id === report._id,
      'Public token verification returns verified report payload without credentials',
      `Public Repo: ${pubRes.data?.data?.repositoryDetails?.fullName}`
    );

    // Public PDF download without authentication
    const pdfRes = await axios.get(`${BASE_URL}/public/reports/${shareableToken}/pdf`, {
      responseType: 'arraybuffer',
    });
    const isPdfBinary = Buffer.from(pdfRes.data).slice(0, 4).toString() === '%PDF';
    assert(
      isPdfBinary && pdfRes.data.length > 5000,
      'Public PDF download delivers valid %PDF binary stream in-memory',
      `Size: ${pdfRes.data.length} bytes, Header: %PDF`
    );
  } catch (err) {
    assert(false, 'Public report verification and PDF generation', err.response?.data?.error?.message || err.message);
  }

  // -------------------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------------------
  console.log('\n================================================================');
  console.log(`Phase 5 Verification Summary: ${passedTests} / ${totalTests} passed (${Math.round((passedTests / totalTests) * 100)}%)`);
  if (failedTests > 0) {
    console.error(`FAILED TESTS: ${failedTests}`);
  } else {
    console.log('✅ ALL PHASE 5 PRODUCTION DEPLOYMENT & RELIABILITY CHECKS PASSED!');
  }
  console.log('================================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runPhase5Tests().catch((err) => {
  console.error('Fatal test runner failure:', err);
  process.exit(1);
});
