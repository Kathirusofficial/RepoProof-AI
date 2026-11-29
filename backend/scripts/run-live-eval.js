const http = require('http');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'repoproof-super-secure-production-jwt-secret-key-32chars';
const token = jwt.sign({ userId: 'demo-user-id-001' }, JWT_SECRET);

const sessionId = 'session_1795930563875';
const questionId = 'q_1795930563871_0';

const payload = JSON.stringify({
  questionId,
  answer: 'Express treats mounted sub-routers as middleware functions. When app.use with a prefix like /api/v1 is used, Express strips the prefix from req.url internally before executing the sub-router middleware stack. This enables the sub-router to declare endpoints relative to its own root, ensuring modular decoupling and easy versioning.',
});

console.log('Submitting answer for live Gemini evaluation...');
const req = http.request(
  {
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/interviews/${sessionId}/answer`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload),
      Authorization: `Bearer ${token}`,
      'x-demo-user': 'true',
    },
  },
  (res) => {
    let data = '';
    res.on('data', (c) => (data += c));
    res.on('end', () => {
      console.log('HTTP Status:', res.statusCode);
      try {
        const json = JSON.parse(data);
        console.log('Live Gemini Evaluation Result:');
        console.log(JSON.stringify(json, null, 2));
      } catch {
        console.log(data);
      }
    });
  }
);

req.on('error', (err) => console.error('Error:', err.message));
req.write(payload);
req.end();
