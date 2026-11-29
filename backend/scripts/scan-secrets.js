const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('================================================================');
console.log('REPOPROOF AI — PRE-PUSH REPOSITORY SECRET & CREDENTIAL SCAN');
console.log('================================================================\n');

// 1. Get candidate files for commit via git add --dry-run
const dryRunOutput = execSync('git add --dry-run .', { encoding: 'utf8' });
const files = dryRunOutput
  .split('\n')
  .map(l => l.trim())
  .filter(l => l.startsWith("add '"))
  .map(l => l.replace(/^add '(.*)'$/, '$1'));

console.log(`Auditing ${files.length} candidate files staged for Git commit...\n`);

// 2. High-precision multi-provider regex definitions
const secretRules = [
  {
    name: 'MongoDB Atlas SRV URI with embedded password',
    pattern: /mongodb\+srv:\/\/[a-zA-Z0-9_.-]+:[^@\s<>]+@[a-zA-Z0-9_.-]+/i,
    isAllowed: (snippet) => snippet.includes('<username>') || snippet.includes('<password>')
  },
  {
    name: 'Standard MongoDB URI with embedded password',
    pattern: /mongodb:\/\/[a-zA-Z0-9_.-]+:[^@\s<>]+@[a-zA-Z0-9_.-]+/i,
    isAllowed: (snippet) => snippet.includes('<username>') || snippet.includes('<password>')
  },
  {
    name: 'Google Gemini / Cloud API Key (Live)',
    pattern: /AIza[0-9A-Za-z\\-_]{35}/,
    isAllowed: (snippet) => snippet.includes('AIzaSyYourGeminiApiKeyHere')
  },
  {
    name: 'GitHub Classic Token (Live)',
    pattern: /gh[pousr]_[A-Za-z0-9_]{36,255}/,
    isAllowed: (snippet) => snippet.includes('ghp_your_optional')
  },
  {
    name: 'GitHub Fine-grained PAT',
    pattern: /github_pat_[A-Za-z0-9_]{20,}/,
    isAllowed: () => false
  },
  {
    name: 'AWS Access Key ID',
    pattern: /(?:A3T[A-Z0-9]|AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16}/,
    isAllowed: () => false
  },
  {
    name: 'Private Key Block',
    pattern: /-----BEGIN (?:RSA|EC|DSA|OPENSSH|PGP) PRIVATE KEY-----/,
    isAllowed: () => false
  },
  {
    name: 'Slack Token',
    pattern: /xox[baprs]-[0-9a-zA-Z]{10,48}/,
    isAllowed: () => false
  },
  {
    name: 'Hardcoded Production JWT Secret assignment',
    pattern: /JWT_SECRET\s*=\s*['"][^'"]{20,}['"]/,
    isAllowed: (snippet) => snippet.includes('repoproof-super-secure')
  }
];

let totalViolations = 0;
const findings = [];

for (const relPath of files) {
  if (!fs.existsSync(relPath)) continue;
  
  const content = fs.readFileSync(relPath, 'utf8');
  const lines = content.split('\n');

  lines.forEach((line, index) => {
    for (const rule of secretRules) {
      if (rule.pattern.test(line)) {
        if (!rule.isAllowed(line)) {
          totalViolations++;
          findings.push({
            file: relPath,
            line: index + 1,
            rule: rule.name,
            snippet: line.trim().substring(0, 80)
          });
        }
      }
    }
  });
}

console.log('----------------------------------------------------------------');
console.log(`Scan Complete: ${findings.length} secret violations detected.`);
console.log('----------------------------------------------------------------\n');

if (findings.length === 0) {
  console.log('✅ ZERO SECRETS DETECTED: All candidate files are clean and safe to commit.\n');
} else {
  console.log('❌ SECRET EXPOSURE DETECTED:');
  findings.forEach(f => {
    console.log(`   [FAIL] ${f.file}:${f.line} -> ${f.rule}`);
    console.log(`          Excerpt: ${f.snippet.replace(/[a-zA-Z0-9]{8,}$/, '***REDACTED***')}`);
  });
}

// 3. Verify no binary dumps, build outputs, node_modules or personal files are present
console.log('Verifying exclusion of database dumps, personal files, and build outputs:');
const forbiddenPatterns = [
  { desc: 'Database Dumps (.sql, .dump, .sqlite, .db)', test: (f) => /\.(sql|dump|sqlite|db)$/i.test(f) },
  { desc: 'Node modules directory', test: (f) => f.includes('node_modules') },
  { desc: 'Build outputs (dist/, build/)', test: (f) => f.includes('/dist/') || f.startsWith('dist/') || f.includes('/build/') || f.startsWith('build/') },
  { desc: 'Unsanitized environment files (.env)', test: (f) => path.basename(f).startsWith('.env') && !path.basename(f).endsWith('.example') },
  { desc: 'Temporary files & logs (.log, .tmp, .bak, test.txt)', test: (f) => /\.(log|tmp|bak)$/i.test(f) || path.basename(f) === 'test.txt' },
  { desc: 'OS metadata (.DS_Store, Thumbs.db)', test: (f) => /\.(DS_Store|Thumbs\.db)$/i.test(f) }
];

let suspiciousCount = 0;
for (const f of files) {
  for (const check of forbiddenPatterns) {
    if (check.test(f)) {
      console.log(`   [FAIL] Inappropriate file found: ${f} (${check.desc})`);
      suspiciousCount++;
    }
  }
}

if (suspiciousCount === 0) {
  console.log('   ✅ All clean: 0 database dumps, 0 node_modules, 0 build outputs, 0 personal/temp files found.\n');
} else {
  console.log(`   ❌ Detected ${suspiciousCount} inappropriate files in staging candidates.\n`);
}

// 4. Verify that local secret files are strictly ignored by Git
const envFilesToCheck = ['.env', 'backend/.env', 'frontend/.env', 'test.txt'];
console.log('Verifying .gitignore exclusion for local secret and temp files:');
let allIgnored = true;
envFilesToCheck.forEach(envFile => {
  const exists = fs.existsSync(envFile);
  let ignored = false;
  try {
    const res = execSync(`git check-ignore "${envFile}"`, { encoding: 'utf8' });
    ignored = res.trim().length > 0;
  } catch {
    ignored = false;
  }
  if (!ignored) allIgnored = false;
  console.log(`   ${envFile}: exists = ${exists}, properly ignored by Git = ${ignored}`);
});

process.exit(totalViolations === 0 && suspiciousCount === 0 && allIgnored ? 0 : 1);
