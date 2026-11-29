const http = require('http');
const path = require('path');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const JWT_SECRET = process.env.JWT_SECRET || 'repoproof-super-secure-production-jwt-secret-key-32chars';
const token = jwt.sign({ userId: 'demo-user-id-001' }, JWT_SECRET);

function request(method, pathUrl, body = null) {
  return new Promise((resolve, reject) => {
    const fullPath = '/api/v1' + pathUrl;
    const req = http.request(
      {
        hostname: 'localhost',
        port: 5000,
        path: fullPath,
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'x-demo-user': 'true',
        },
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
