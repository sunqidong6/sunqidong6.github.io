#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const portalDir = path.join(rootDir, 'portal');
const topicsDir = path.join(rootDir, 'topics');
const distDir = path.join(rootDir, 'dist');

function run(cmd, cwd) {
  console.log(`\n$ (${path.relative(rootDir, cwd) || '.'}) ${cmd}`);
  execSync(cmd, { cwd, stdio: 'inherit' });
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.DS_Store') {
      continue;
    }
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

// 1. Reset dist/
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

// 2. Copy portal/ -> dist/
console.log('[build-site] Copying portal/ -> dist/');
copyDir(portalDir, distDir);

// Disable Jekyll processing on GitHub Pages so files/dirs starting with _ work
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

// 3. Build or copy each topic under topics/
const builtTopics = [];
if (fs.existsSync(topicsDir)) {
  const entries = fs
    .readdirSync(topicsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const slug = entry.name;
    const topicPath = path.join(topicsDir, slug);
    const pkgPath = path.join(topicPath, 'package.json');
    const htmlPath = path.join(topicPath, 'index.html');
    const targetDir = path.join(distDir, 'topics', slug);

    if (fs.existsSync(pkgPath)) {
      const nodeModulesDir = path.join(topicPath, 'node_modules');
      const lockPath = path.join(topicPath, 'package-lock.json');
      if (!fs.existsSync(nodeModulesDir)) {
        run(fs.existsSync(lockPath) ? 'npm ci' : 'npm install', topicPath);
      }
      run('npm run build', topicPath);

      const topicDist = path.join(topicPath, 'dist');
      if (!fs.existsSync(topicDist)) {
        throw new Error(`[build-site] Expected build output at ${topicDist}`);
      }
      copyDir(topicDist, targetDir);
      builtTopics.push({ slug, mode: 'vite/node' });
    } else if (fs.existsSync(htmlPath)) {
      copyDir(topicPath, targetDir);
      builtTopics.push({ slug, mode: 'static-html' });
    } else {
      console.warn(`[build-site] Skipping topics/${slug} (no package.json or index.html)`);
    }
  }
}

console.log('\n[build-site] Build completed successfully:');
console.log(`  Portal -> dist/index.html`);
for (const t of builtTopics) {
  console.log(`  Topic  -> dist/topics/${t.slug}/ (${t.mode})`);
}
