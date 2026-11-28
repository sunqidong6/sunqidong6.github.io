#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'sources',
]);

const IGNORED_FILES = new Set([
  'scripts/check-privacy.mjs',
  'package-lock.json',
  '.privacy-blocklist.local.txt',
]);

const TEXT_EXTENSIONS = new Set([
  '.js',
  '.mjs',
  '.cjs',
  '.ts',
  '.tsx',
  '.jsx',
  '.json',
  '.html',
  '.css',
  '.md',
  '.yml',
  '.yaml',
  '.txt',
  '.svg',
]);

/** Universal public-repository hygiene rules (no private terms hardcoded). */
const BUILTIN_RULES = [
  {
    name: 'macOS/Linux absolute home path',
    regex: /(?<![\w])\/(?:Users|home)\/[A-Za-z0-9._-]+\//g,
  },
  {
    name: 'Windows absolute user path',
    regex: /[A-Za-z]:\\Users\\[A-Za-z0-9._-]+\\/g,
  },
  {
    name: 'Personal local-machine inventory phrasing',
    regex: /(?:实测你本机|经实查你的|你的本机基线|本机已装|你的本机现状)/g,
  },
  {
    name: 'Potential secret token or private key',
    regex: /(?:ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/g,
  },
];

function loadLocalBlocklist() {
  const filePath = path.join(rootDir, '.privacy-blocklist.local.txt');
  if (!fs.existsSync(filePath)) return [];
  return fs
    .readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((term) => ({
      name: `Local blocklist term`,
      term,
      regex: new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'),
    }));
}

function walk(dir, results = [], lockfiles = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    const rel = path.relative(rootDir, full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      walk(full, results, lockfiles);
    } else if (entry.isFile()) {
      if (entry.name === 'package-lock.json') {
        lockfiles.push({ full, rel });
        continue;
      }
      if (IGNORED_FILES.has(rel)) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (TEXT_EXTENSIONS.has(ext)) {
        results.push({ full, rel });
      }
    }
  }
  return { files: results, lockfiles };
}

const localRules = loadLocalBlocklist();
const allRules = [...BUILTIN_RULES, ...localRules];
const { files, lockfiles } = walk(rootDir);
const findings = [];

for (const { full, rel } of lockfiles) {
  const content = fs.readFileSync(full, 'utf8');
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const match = lines[i].match(/"resolved"\s*:\s*"([^"]+)"/);
    if (match && !match[1].startsWith('https://registry.npmjs.org/')) {
      findings.push({
        file: rel,
        line: i + 1,
        rule: 'Non-public npm registry URL in package-lock.json',
        sample: match[1],
      });
    }
  }
}

for (const { full, rel } of files) {
  const content = fs.readFileSync(full, 'utf8');
  const lines = content.split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const rule of allRules) {
      rule.regex.lastIndex = 0;
      const match = rule.regex.exec(line);
      if (match) {
        findings.push({
          file: rel,
          line: i + 1,
          rule: rule.name,
          sample: match[0],
        });
      }
    }
  }
}

if (findings.length > 0) {
  console.error(`\n[check:privacy] BLOCKED: found ${findings.length} potential privacy/sensitive issue(s):\n`);
  for (const item of findings.slice(0, 30)) {
    console.error(`  - ${item.file}:${item.line} [${item.rule}] -> ${JSON.stringify(item.sample)}`);
  }
  if (findings.length > 30) {
    console.error(`  ... and ${findings.length - 30} more.`);
  }
  console.error('\nFix or sanitize these references before building/publishing.\n');
  process.exit(1);
}

console.log(
  `[check:privacy] PASS (${files.length} files scanned, ${BUILTIN_RULES.length} built-in rules` +
    (localRules.length > 0 ? `, ${localRules.length} local rules` : '') +
    ')'
);
