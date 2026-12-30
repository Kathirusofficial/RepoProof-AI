const http = require('http');

let authToken = '';

function request(method, pathUrl, body = null) {
  return new Promise((resolve, reject) => {
    const fullPath = '/api/v1' + pathUrl;
    const headers = { 'Content-Type': 'application/json' };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const req = http.request(
      {
        hostname: 'localhost',
        port: 5000,
        path: fullPath,
        method,
        headers,
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(data);
          } catch {
            json = data;
          }
          resolve({ status: res.statusCode, data: json });
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function run() {
  console.log('0. Registering ephemeral real test user...');
  const regRes = await request('POST', '/auth/register', {
    name: 'Pipeline Test User',
    email: `pipeline.${Date.now()}@repoproof.test`,
    password: 'StrongTestPassword123!',
  });
  authToken = regRes.data?.data?.token || '';
  if (!authToken) {
    console.error('Authentication failed:', regRes.data);
    process.exit(1);
  }

  console.log('1. Importing expressjs/express from GitHub...');
  const importRes = await request('POST', '/repositories/import', {
    repoUrlOrName: 'expressjs/express',
  });
  const repo = importRes.data?.data;
  const repoId = repo?._id;
  console.log('   Import status:', importRes.status, 'Repo ID:', repoId);

  if (!repoId) {
    console.error('Import failed:', importRes.data);
    return;
  }

  console.log('2. Running Phase 2 static code analysis...');
  const staticRes = await request('POST', `/repositories/${repoId}/analyze`);
  console.log('   Static analysis status:', staticRes.status);

  console.log('3. Running Live Gemini AI Deep Analysis (with WeaknessValidator active)...');
  const aiRes = await request('POST', `/repositories/${repoId}/ai-analysis`);
  console.log('   Live AI analysis status:', aiRes.status);
  console.log('   Model used:', aiRes.data?.data?.aiMetadata?.modelUsed);
  console.log('   Weaknesses returned count:', aiRes.data?.data?.weaknesses?.length);

  console.log('4. Fetching final verified weaknesses via GET /weaknesses...');
  const weakRes = await request('GET', `/repositories/${repoId}/weaknesses`);
  console.log('   Weaknesses response status:', weakRes.status);
  console.log('   Verified Weaknesses List:');
  console.log(JSON.stringify(weakRes.data?.data?.weaknesses, null, 2));
}

run().catch((err) => console.error('Fatal error:', err));
