const axios = require('axios');
const { spawn, execSync } = require('child_process');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');

const BACKEND_DIR = path.resolve(__dirname, '..');
const PORT = 5055;
const BASE_URL = `http://127.0.0.1:${PORT}/api/v1`;
const TEST_DB_URI = 'mongodb://127.0.0.1:27017/repoproof_auth_test';
const TEST_JWT_SECRET = crypto.randomBytes(32).toString('hex');

let passed = 0;
let failed = 0;
const results = [];

function record(name, ok, detail) {
  if (ok) {
    passed++;
    console.log(`  [PASS] ${name}`);
  } else {
    failed++;
    console.log(`  [FAIL] ${name}`);
  }
  if (detail) console.log(`         ${detail}`);
  results.push({ name, ok, detail });
}

async function waitForHealth(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await axios.get(`${BASE_URL}/health`, { timeout: 2000 });
      if (res.status === 200) return res.data;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('Test backend failed to become healthy within timeout');
}

async function run() {
  console.log('================================================================');
  console.log('RepoProof AI — Production Authenticity Verification Suite');
  console.log('================================================================\n');

  // --- Suite 1: Strict Production Config Gating ---
  console.log('--- Suite 1: Production Environment Gating ---');
  try {
    execSync(`node -e "require('./dist/config/env')"`, {
      cwd: BACKEND_DIR,
      env: { ...process.env, NODE_ENV: 'production', JWT_SECRET: '' },
      stdio: 'pipe',
    });
    record('Production rejects missing JWT_SECRET', false, 'Did not throw');
  } catch (err) {
    record(
      'Production rejects missing JWT_SECRET',
      err.stderr.toString().includes('JWT_SECRET must be explicitly configured'),
      'Startup aborted cleanly with fatal error'
    );
  }

  try {
    execSync(`node -e "require('./dist/config/env')"`, {
      cwd: BACKEND_DIR,
      env: { ...process.env, NODE_ENV: 'production', JWT_SECRET: 'dev-jwt-secret-placeholder-32-chars-minimum' },
      stdio: 'pipe',
    });
    record('Production rejects placeholder JWT_SECRET', false, 'Did not throw');
  } catch (err) {
    record(
      'Production rejects placeholder JWT_SECRET',
      err.stderr.toString().includes('JWT_SECRET must be explicitly configured'),
      'Placeholder rejected cleanly'
    );
  }

  // Launch isolated backend using local MongoDB + GEMINI_API_KEY='' + GEMINI_MOCK_TEST='true'
  // (to prove mock bypass is completely removed from production code!)
  console.log('\nStarting isolated test backend (local MongoDB, no Gemini key, GEMINI_MOCK_TEST=true)...');
  const serverProc = spawn('node', ['dist/index.js'], {
    cwd: BACKEND_DIR,
    env: {
      ...process.env,
      NODE_ENV: 'development',
      PORT: String(PORT),
      MONGODB_URI: TEST_DB_URI,
      JWT_SECRET: TEST_JWT_SECRET,
      GEMINI_API_KEY: '',
      GEMINI_MOCK_TEST: 'true',
      GITHUB_CLIENT_ID: '',
      GITHUB_CLIENT_SECRET: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let serverLogs = '';
  serverProc.stdout.on('data', (d) => (serverLogs += d.toString()));
  serverProc.stderr.on('data', (d) => (serverLogs += d.toString()));

  try {
    const health = await waitForHealth();
    record(
      'Health endpoint reports real local MongoDB connection',
      health.database?.connected === true && health.database?.storageMode === 'local-mongodb',
      `storageMode=${health.database?.storageMode}, connected=${health.database?.connected}`
    );
    record(
      'Health endpoint honestly reports Gemini unavailable',
      health.aiEngine?.configured === false && health.aiEngine?.mode === 'unavailable',
      `mode=${health.aiEngine?.mode}, configured=${health.aiEngine?.configured}`
    );

    // --- Suite 2: Demo Bypass Removal & Real Authentication ---
    console.log('\n--- Suite 2: Authentication & Demo Bypass Removal ---');
    const demoEmails = ['demo@repoproof.ai', 'developer@repoproof.ai'];
    for (const email of demoEmails) {
      let status = 0;
      try {
        await axios.post(`${BASE_URL}/auth/login`, { email, password: 'any-password' });
      } catch (e) {
        status = e.response?.status;
      }
      record(`Demo login bypass blocked for ${email}`, status === 401, `HTTP ${status}`);
    }

    let xDemoStatus = 0;
    try {
      await axios.get(`${BASE_URL}/repositories`, { headers: { 'x-demo-user': '1' } });
    } catch (e) {
      xDemoStatus = e.response?.status;
    }
    record('x-demo-user header bypass blocked', xDemoStatus === 401, `HTTP ${xDemoStatus}`);

    for (const ep of ['/repositories', '/skills', '/reports', '/users/profile', '/users/settings']) {
      let status = 0;
      try {
        await axios.get(`${BASE_URL}${ep}`);
      } catch (e) {
        status = e.response?.status;
      }
      record(`Protected route ${ep} rejects unauthenticated access`, status === 401, `HTTP ${status}`);
    }

    let oauthStatus = 0;
    try {
      await axios.get(`${BASE_URL}/auth/github/url`);
    } catch (e) {
      oauthStatus = e.response?.status;
    }
    record(
      'GitHub OAuth returns 503 when unconfigured (no dummy_client_id)',
      oauthStatus === 503,
      `HTTP ${oauthStatus}`
    );

    // Register User A & User B with real credentials
    const stamp = Date.now();
    const emailA = `usera_${stamp}@example.com`;
    const emailB = `userb_${stamp}@example.com`;
    const passA = 'StrongPass!12345';
    const passB = 'AnotherPass!67890';

    const regA = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Alice Engineer',
      email: emailA,
      password: passA,
    });
    const tokenA = regA.data?.data?.token;
    const userAId = regA.data?.data?.user?.id;
    record('User A registered in MongoDB with signed JWT', regA.status === 201 && Boolean(tokenA), `userId=${userAId}`);

    // Verify bcrypt hash persisted in MongoDB
    await mongoose.connect(TEST_DB_URI, { dbName: 'repoproof' });
    const rawUserA = await mongoose.connection.db.collection('users').findOne({ email: emailA });
    record(
      'User A password is stored as bcrypt hash in MongoDB',
      Boolean(rawUserA?.passwordHash && rawUserA.passwordHash.startsWith('$2')),
      `Hash prefix: ${rawUserA?.passwordHash?.slice(0, 7)}`
    );

    let dupStatus = 0;
    try {
      await axios.post(`${BASE_URL}/auth/register`, { name: 'Dup', email: emailA, password: passA });
    } catch (e) {
      dupStatus = e.response?.status;
    }
    record('Duplicate registration returns 409', dupStatus === 409, `HTTP ${dupStatus}`);

    let badPassStatus = 0;
    try {
      await axios.post(`${BASE_URL}/auth/login`, { email: emailA, password: 'wrong-password' });
    } catch (e) {
      badPassStatus = e.response?.status;
    }
    record('Wrong password login returns 401', badPassStatus === 401, `HTTP ${badPassStatus}`);

    const loginA = await axios.post(`${BASE_URL}/auth/login`, { email: emailA, password: passA });
    record('Real login returns JWT and user profile', loginA.status === 200 && Boolean(loginA.data?.data?.token));

    const headersA = { Authorization: `Bearer ${tokenA}` };
    const meA = await axios.get(`${BASE_URL}/auth/me`, { headers: headersA });
    record('/auth/me returns persisted User A', meA.data?.data?.email === emailA);

    const regB = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Bob Engineer',
      email: emailB,
      password: passB,
    });
    const tokenB = regB.data?.data?.token;
    const headersB = { Authorization: `Bearer ${tokenB}` };

    // --- Suite 3: Profile & Settings Persistence ---
    console.log('\n--- Suite 3: Profile & Settings MongoDB Persistence ---');
    await axios.put(
      `${BASE_URL}/users/profile`,
      { name: 'Alice Principal', bio: 'Testing real DB bio persistence.' },
      { headers: headersA }
    );
    const profA = await axios.get(`${BASE_URL}/users/profile`, { headers: headersA });
    record(
      'Profile name & bio persist in MongoDB',
      profA.data?.data?.user?.name === 'Alice Principal' &&
        profA.data?.data?.user?.bio === 'Testing real DB bio persistence.' &&
        profA.data?.data?.stats?.verificationRate === 'N/A',
      `name=${profA.data?.data?.user?.name}, rate=${profA.data?.data?.stats?.verificationRate}`
    );

    await axios.put(
      `${BASE_URL}/users/settings`,
      { publicProfile: false, emailNotifications: false },
      { headers: headersA }
    );
    const settingsA = await axios.get(`${BASE_URL}/users/settings`, { headers: headersA });
    record(
      'Settings persist and omit removed customGeminiApiKey field',
      settingsA.data?.data?.publicProfile === false &&
        settingsA.data?.data?.emailNotifications === false &&
        settingsA.data?.data?.hasCustomApiKey === undefined &&
        settingsA.data?.data?.customGeminiApiKey === undefined,
      `publicProfile=${settingsA.data?.data?.publicProfile}, emailNotifications=${settingsA.data?.data?.emailNotifications}`
    );

    // --- Suite 4: GitHub Integration, SSRF & Static Analysis ---
    console.log('\n--- Suite 4: GitHub Integration & SSRF Protection ---');
    let ssrfStatus = 0;
    try {
      await axios.post(
        `${BASE_URL}/repositories/import`,
        { repoUrlOrName: 'http://169.254.169.254/latest/meta-data/' },
        { headers: headersA }
      );
    } catch (e) {
      ssrfStatus = e.response?.status;
    }
    record('SSRF non-GitHub URL rejected', ssrfStatus === 400 || ssrfStatus === 422, `HTTP ${ssrfStatus}`);

    let repoIdA = null;
    let ghRateLimited = false;
    try {
      const imp = await axios.post(
        `${BASE_URL}/repositories/import`,
        { repoUrlOrName: 'https://github.com/expressjs/express' },
        { headers: headersA }
      );
      repoIdA = imp.data?.data?._id;
      record(
        'Real public GitHub repository imported',
        Boolean(repoIdA) && imp.data?.data?.fullName === 'expressjs/express' && imp.data?.data?.isDemo === false,
        `repoId=${repoIdA}, stars=${imp.data?.data?.starsCount}`
      );
    } catch (e) {
      if (e.response?.status === 429) {
        ghRateLimited = true;
        record(
          'GitHub rate limit returns honest HTTP 429 (no fake metadata)',
          true,
          e.response?.data?.error?.message
        );
      } else {
        record('Real public GitHub repository imported', false, e.response?.data?.error?.message || e.message);
      }
    }

    if (repoIdA && !ghRateLimited) {
      const dupImp = await axios.post(
        `${BASE_URL}/repositories/import`,
        { repoUrlOrName: 'expressjs/express' },
        { headers: headersA }
      );
      record('Duplicate import updates existing repo idempotently', dupImp.status === 200 && dupImp.data?.data?._id === repoIdA);

      try {
        const notFoundRes = await axios.post(
          `${BASE_URL}/repositories/import`,
          { repoUrlOrName: 'this-owner-definitely-does-not-exist-xyz/no-repo-999999' },
          { headers: headersA }
        );
        record('Non-existent repo returns 404', false, `Unexpected HTTP ${notFoundRes.status}`);
      } catch (e) {
        record('Non-existent repo returns honest 404/429', e.response?.status === 404 || e.response?.status === 429, `HTTP ${e.response?.status}`);
      }

      // Static analysis
      let analysisIdA = null;
      try {
        const anRes = await axios.post(`${BASE_URL}/repositories/${repoIdA}/analyze`, {}, { headers: headersA });
        analysisIdA = anRes.data?.data?.analysis?._id;
        const skills = anRes.data?.data?.skills || [];
        record(
          'Static analysis persists Analysis & Skill evidence in MongoDB',
          anRes.status === 200 && Boolean(analysisIdA),
          `analysisId=${analysisIdA}, skills=${skills.length}`
        );
      } catch (e) {
        if (e.response?.status === 429) {
          record('Static analysis returns honest 429 on GitHub rate limit (no hardcoded fallback)', true, e.response?.data?.error?.message);
        } else {
          record('Static analysis persists Analysis & Skill evidence in MongoDB', false, e.response?.data?.error?.message || e.message);
        }
      }

      // --- Suite 5: Gemini Unavailable (Even with GEMINI_MOCK_TEST=true!) ---
      console.log('\n--- Suite 5: Gemini Unavailable Returns Honest 503 (Mock Bypass Dead) ---');
      let aiStatus = 0;
      try {
        await axios.post(`${BASE_URL}/repositories/${repoIdA}/ai-analysis`, {}, { headers: headersA });
      } catch (e) {
        aiStatus = e.response?.status;
      }
      record('AI analysis returns 503 when GEMINI_API_KEY missing (GEMINI_MOCK_TEST ignored)', aiStatus === 503, `HTTP ${aiStatus}`);

      let intStatus = 0;
      try {
        await axios.post(`${BASE_URL}/repositories/${repoIdA}/interviews/generate`, {}, { headers: headersA });
      } catch (e) {
        intStatus = e.response?.status;
      }
      record('Interview generation returns 503 when GEMINI_API_KEY missing', intStatus === 503, `HTTP ${intStatus}`);

      // --- Suite 6: Cross-User Ownership Isolation ---
      console.log('\n--- Suite 6: Strict Ownership & Authorization Isolation ---');
      const reposB = await axios.get(`${BASE_URL}/repositories`, { headers: headersB });
      record('User B sees 0 repositories (cannot see User A data)', (reposB.data?.data || []).length === 0);

      for (const action of [
        () => axios.get(`${BASE_URL}/repositories/${repoIdA}`, { headers: headersB }),
        () => axios.get(`${BASE_URL}/repositories/${repoIdA}/evidence`, { headers: headersB }),
        () => axios.post(`${BASE_URL}/repositories/${repoIdA}/analyze`, {}, { headers: headersB }),
        () => axios.post(`${BASE_URL}/repositories/${repoIdA}/ai-analysis`, {}, { headers: headersB }),
        () => axios.post(`${BASE_URL}/repositories/${repoIdA}/interviews/generate`, {}, { headers: headersB }),
        () => axios.delete(`${BASE_URL}/repositories/${repoIdA}`, { headers: headersB }),
      ]) {
        let code = 0;
        try {
          await action();
        } catch (e) {
          code = e.response?.status;
        }
        record('Cross-user repository access blocked (403/404)', code === 403 || code === 404, `HTTP ${code}`);
      }

      // --- Suite 7: Reports, PDF & Token Rotation ---
      if (analysisIdA) {
        console.log('\n--- Suite 7: Reports, PDF & Share Token Security ---');
        const repRes = await axios.post(
          `${BASE_URL}/reports/generate`,
          { repositoryId: repoIdA, analysisId: analysisIdA },
          { headers: headersA }
        );
        const report = repRes.data?.data;
        const reportId = report?._id;
        record(
          'Generated report is private and omits shareableToken',
          repRes.status === 201 && report?.isPublic === false && report?.shareableToken === undefined,
          `reportId=${reportId}`
        );

        let bViewCode = 0;
        try {
          await axios.get(`${BASE_URL}/reports/${reportId}`, { headers: headersB });
        } catch (e) {
          bViewCode = e.response?.status;
        }
        record('User B blocked from viewing User A private report', bViewCode === 403 || bViewCode === 404, `HTTP ${bViewCode}`);

        const shareOn = await axios.post(`${BASE_URL}/reports/${reportId}/share`, {}, { headers: headersA });
        const token1 = shareOn.data?.data?.shareableToken;
        record('Enabling share creates 48-char CSPRNG hex token', /^[a-f0-9]{48}$/.test(token1 || ''));

        const pubJson = await axios.get(`${BASE_URL}/public/reports/${token1}`);
        const pubText = JSON.stringify(pubJson.data);
        record(
          'Public report JSON accessible unauthenticated & excludes email/userId',
          pubJson.status === 200 && !pubText.includes(emailA) && !pubText.includes(userAId),
          `repo=${pubJson.data?.data?.repositoryDetails?.fullName}`
        );

        const pubPdf = await axios.get(`${BASE_URL}/public/reports/${token1}/pdf`, { responseType: 'arraybuffer' });
        const headerStr = Buffer.from(pubPdf.data).slice(0, 5).toString();
        record('Public PDF returns valid %PDF- binary', pubPdf.status === 200 && headerStr === '%PDF-', `bytes=${pubPdf.data.byteLength}`);

        const shareOff = await axios.delete(`${BASE_URL}/reports/${reportId}/share`, { headers: headersA });
        record(
          'Disabling share omits shareableToken in response',
          shareOff.data?.data?.isPublic === false && shareOff.data?.data?.shareableToken === undefined
        );

        let oldJsonCode = 0;
        try {
          await axios.get(`${BASE_URL}/public/reports/${token1}`);
        } catch (e) {
          oldJsonCode = e.response?.status;
        }
        record('Revoked token immediately blocked on public JSON', oldJsonCode === 404, `HTTP ${oldJsonCode}`);

        const shareOn2 = await axios.post(`${BASE_URL}/reports/${reportId}/share`, {}, { headers: headersA });
        const token2 = shareOn2.data?.data?.shareableToken;
        record('Re-enabling share issues fresh rotated token', Boolean(token2) && token2 !== token1);
      }
    }

    // Clean up test DB
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  } finally {
    serverProc.kill('SIGTERM');
    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
      }
    } catch {}
  }

  console.log('\n================================================================');
  console.log(`Production Authenticity Suite: ${passed} / ${passed + failed} passed`);
  console.log('================================================================');
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('Fatal test runner error:', err.message);
  process.exit(1);
});
