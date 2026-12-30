/**
 * RepoProof AI — MongoDB Database Isolation Tests
 * Verifies that connectDB() defaults to "repoproof" and respects MONGODB_DB_NAME
 * for safe preview/staging database isolation.
 *
 * Uses local MongoDB only (never connects to Atlas or exposes credentials).
 */

import { env } from '../src/config/env';
import { connectDB, disconnectDB, getDBStatus } from '../src/config/db';

async function runTests() {
  // Force local MongoDB target strictly for this isolated test process
  env.NODE_ENV = 'development';
  env.MONGODB_URI = 'mongodb://127.0.0.1:27017/ignored_uri_path';

  let passed = 0;
  let failed = 0;

  const assert = (name: string, cond: boolean, detail = '') => {
    if (cond) {
      passed++;
      console.log(`[PASS] ${name}${detail ? ' — ' + detail : ''}`);
    } else {
      failed++;
      console.error(`[FAIL] ${name}${detail ? ' — ' + detail : ''}`);
    }
  };

  const origDbName = process.env.MONGODB_DB_NAME;

  try {
    // Test 1: Unset MONGODB_DB_NAME defaults to "repoproof" (even if URI path differs)
    delete process.env.MONGODB_DB_NAME;
    const connectedDefault = await connectDB();
    const statusDefault = getDBStatus();
    assert(
      '1. Unset MONGODB_DB_NAME defaults to "repoproof"',
      connectedDefault === true && statusDefault.connected === true && statusDefault.name === 'repoproof',
      `connected=${connectedDefault}, dbName=${statusDefault.name}`
    );
    await disconnectDB();

    // Test 2: Empty/whitespace MONGODB_DB_NAME falls back to "repoproof"
    process.env.MONGODB_DB_NAME = '   ';
    const connectedBlank = await connectDB();
    const statusBlank = getDBStatus();
    assert(
      '2. Blank/whitespace MONGODB_DB_NAME falls back to "repoproof"',
      connectedBlank === true && statusBlank.connected === true && statusBlank.name === 'repoproof',
      `connected=${connectedBlank}, dbName=${statusBlank.name}`
    );
    await disconnectDB();

    // Test 3: MONGODB_DB_NAME=repoproof_preview selects "repoproof_preview"
    process.env.MONGODB_DB_NAME = 'repoproof_preview';
    const connectedPreview = await connectDB();
    const statusPreview = getDBStatus();
    assert(
      '3. MONGODB_DB_NAME=repoproof_preview selects "repoproof_preview"',
      connectedPreview === true && statusPreview.connected === true && statusPreview.name === 'repoproof_preview',
      `connected=${connectedPreview}, dbName=${statusPreview.name}`
    );
    await disconnectDB();
  } finally {
    if (origDbName === undefined) {
      delete process.env.MONGODB_DB_NAME;
    } else {
      process.env.MONGODB_DB_NAME = origDbName;
    }
    await disconnectDB();
  }

  console.log(`\nDB ISOLATION TEST SUMMARY: ${passed} / ${passed + failed} passed`);
  process.exit(failed === 0 ? 0 : 1);
}

runTests().catch((err) => {
  console.error('Fatal DB isolation test error:', err.message);
  process.exit(1);
});
