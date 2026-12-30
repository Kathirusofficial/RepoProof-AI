const http = require('http');

/**
 * Manual live interview evaluation helper.
 * Requires explicit env vars (never uses hardcoded demo tokens or secrets):
 *   TEST_TOKEN, TEST_SESSION_ID, TEST_QUESTION_ID
 */
const token = process.env.TEST_TOKEN;
const sessionId = process.env.TEST_SESSION_ID;
const questionId = process.env.TEST_QUESTION_ID;

if (!token || !sessionId || !questionId) {
  console.error(
    'Missing required env vars. Provide TEST_TOKEN, TEST_SESSION_ID, and TEST_QUESTION_ID to run live evaluation.'
  );
  process.exit(1);
}

const payload = JSON.stringify({
  questionId,
  answer: 'Express treats mounted sub-routers as middleware functions. When app.use with a prefix like /api/v1 is used, Express strips the prefix from req.url internally before executing the sub-router middleware stack. This enables the sub-router to declare endpoints relative to its own root, ensuring modular decoupling and easy versioning.',
});

console.log('Submitting answer for live Gemini evaluation...');
const req = http.request(
  {
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/interviews/${encodeURIComponent(sessionId)}/answer`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload),
      Authorization: `Bearer ${token}`,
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
