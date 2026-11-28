#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const sourcesDir = path.join(rootDir, 'sources');
const mattDir = path.join(sourcesDir, 'mattpocock-skills');
const pstackRoot = path.join(sourcesDir, 'cursor-plugins');
const pstackDir = path.join(pstackRoot, 'pstack');
const outDir = path.join(rootDir, 'src', 'data', 'generated');

fs.mkdirSync(outDir, { recursive: true });

function gitShortHead(repoDir) {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: repoDir, encoding: 'utf8' }).trim();
  } catch {
    return 'main';
  }
}

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) {
    return { meta: {}, body: content };
  }
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (val === 'true') val = true;
    else if (val === 'false') val = false;
    meta[key] = val;
  }
  return { meta, body: content.slice(match[0].length) };
}

function firstParagraph(body) {
  const lines = body
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && !l.startsWith('>') && !l.startsWith('```') && !l.startsWith('|'));
  return (lines[0] || '').slice(0, 180);
}

const mattCommit = gitShortHead(mattDir);
const pstackCommit = gitShortHead(pstackRoot);

const PSTACK_PRINCIPLE_GROUPS = {
  'principle-laziness-protocol': 'core',
  'principle-foundational-thinking': 'core',
  'principle-redesign-from-first-principles': 'core',
  'principle-attack-the-premise': 'core',
  'principle-subtract-before-you-add': 'core',
  'principle-minimize-reader-load': 'core',
  'principle-outcome-oriented-execution': 'core',
  'principle-experience-first': 'core',
  'principle-exhaust-the-design-space': 'core',
  'principle-build-the-lever': 'core',
  'principle-model-the-domain': 'architecture',
  'principle-boundary-discipline': 'architecture',
  'principle-type-system-discipline': 'architecture',
  'principle-make-operations-idempotent': 'architecture',
  'principle-migrate-callers-then-delete-legacy-apis': 'architecture',
  'principle-separate-before-serializing-shared-state': 'architecture',
  'principle-prove-it-works': 'verification',
  'principle-fix-root-causes': 'verification',
  'principle-sequence-verifiable-units': 'verification',
  'principle-test-behavior-not-implementation': 'verification',
  'principle-explain-the-number': 'verification',
  'principle-guard-the-context-window': 'delegation',
  'principle-never-block-on-the-human': 'delegation',
  'principle-encode-lessons-in-structure': 'meta',
};

const PSTACK_PLAYBOOK_GROUPS = {
  'investigation': '诊断取证',
  'bug-fix': '诊断取证',
  'perf-issue': '诊断取证',
  'hillclimb': '诊断取证',
  'runtime-forensics': '诊断取证',
  'trace-forensics': '诊断取证',
  'feature': '研发变更',
  'refactoring': '研发变更',
  'prototype': '研发变更',
  'visual-parity': '研发变更',
  'authoring-a-skill': '元技能与评测',
  'eval': '元技能与评测',
  'opening-a-pr': '交付与值守',
  'babysit': '交付与值守',
  'shipping': '交付与值守',
  'autonomous-run': '交付与值守',
  'autopilot-full': '交付与值守',
  'autopilot-stack': '交付与值守',
  'session-pickup': '会话与卫生',
  'pause-safely': '会话与卫生',
  'multi-phase-plan': '会话与卫生',
  'worktree-cleanup': '会话与卫生',
};

const RECOMMENDED_CORE_SKILLS = new Set([
  'code-review',
  'codebase-design',
  'diagnosing-bugs',
  'domain-modeling',
  'grilling',
  'implement-spec',
  'pr',
  'research',
  'tdd',
  'writing-for-agents',
]);

// 1. Catalog all skills & playbooks from both repos
const catalog = [];

// mattpocock/skills
const mattBuckets = ['engineering', 'productivity', 'misc', 'in-progress'];
const mattCounts = {};
for (const bucket of mattBuckets) {
  const bucketPath = path.join(mattDir, 'skills', bucket);
  if (!fs.existsSync(bucketPath)) continue;
  const entries = fs.readdirSync(bucketPath, { withFileTypes: true }).filter((d) => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name));
  mattCounts[bucket] = entries.length;
  for (const entry of entries) {
    const skillMd = path.join(bucketPath, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) continue;
    const raw = fs.readFileSync(skillMd, 'utf8');
    const { meta, body } = parseFrontmatter(raw);
    const relPath = `skills/${bucket}/${entry.name}/SKILL.md`;
    const userInvokedOnly = meta['disable-model-invocation'] === true;
    catalog.push({
      id: `matt:${entry.name}`,
      repo: 'mattpocock',
      kind: 'skill',
      name: String(meta.name || entry.name),
      bucket,
      invocation: userInvokedOnly ? 'user-only' : 'model+user',
      description: String(meta.description || firstParagraph(body)),
      relPath,
      lines: raw.split(/\r?\n/).length,
      url: `https://github.com/mattpocock/skills/blob/${mattCommit}/${relPath}`,
      recommendedCore: RECOMMENDED_CORE_SKILLS.has(entry.name),
    });
  }
}

// pstack skills
const pstackSkillsDir = path.join(pstackDir, 'skills');
const pstackSkillDirs = fs.readdirSync(pstackSkillsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name));
let pstackPrinciplesCount = 0;
let pstackWorkflowsCount = 0;

for (const entry of pstackSkillDirs) {
  const skillMd = path.join(pstackSkillsDir, entry.name, 'SKILL.md');
  if (!fs.existsSync(skillMd)) continue;
  const raw = fs.readFileSync(skillMd, 'utf8');
  const { meta, body } = parseFrontmatter(raw);
  const relPath = `pstack/skills/${entry.name}/SKILL.md`;
  const isPrinciple = entry.name.startsWith('principle-');
  const isRouter = entry.name === 'poteto-mode';
  if (isPrinciple) pstackPrinciplesCount += 1;
  else if (!isRouter) pstackWorkflowsCount += 1;

  const userInvokedOnly = meta['disable-model-invocation'] === true;
  catalog.push({
    id: `pstack:${entry.name}`,
    repo: 'pstack',
    kind: isRouter ? 'router' : isPrinciple ? 'principle' : 'skill',
    name: String(meta.name || entry.name),
    bucket: isRouter ? 'orchestrator' : isPrinciple ? `principle:${PSTACK_PRINCIPLE_GROUPS[entry.name] || 'core'}` : 'workflow',
    invocation: userInvokedOnly ? 'user-only' : 'model+user',
    description: String(meta.description || firstParagraph(body)),
    relPath,
    lines: raw.split(/\r?\n/).length,
    url: `https://github.com/cursor/plugins/blob/${pstackCommit}/${relPath}`,
    recommendedCore: false,
  });
}

// pstack playbooks
const playbooksDir = path.join(pstackDir, 'skills', 'poteto-mode', 'playbooks');
const playbookFiles = fs.readdirSync(playbooksDir).filter((f) => f.endsWith('.md')).sort();
for (const file of playbookFiles) {
  const slug = file.replace(/\.md$/, '');
  const fullPath = path.join(playbooksDir, file);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const relPath = `pstack/skills/poteto-mode/playbooks/${file}`;
  catalog.push({
    id: `pstack:playbook:${slug}`,
    repo: 'pstack',
    kind: 'playbook',
    name: slug,
    bucket: `playbook:${PSTACK_PLAYBOOK_GROUPS[slug] || '其他'}`,
    invocation: 'routed-by-mode',
    description: firstParagraph(raw),
    relPath,
    lines: raw.split(/\r?\n/).length,
    url: `https://github.com/cursor/plugins/blob/${pstackCommit}/${relPath}`,
    recommendedCore: false,
  });
}

// pstack agents
const agentsDir = path.join(pstackDir, 'agents');
const agentFiles = fs.existsSync(agentsDir) ? fs.readdirSync(agentsDir).filter((f) => f.endsWith('.md')).sort() : [];
for (const file of agentFiles) {
  const slug = file.replace(/\.md$/, '');
  const fullPath = path.join(agentsDir, file);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const { meta, body } = parseFrontmatter(raw);
  const relPath = `pstack/agents/${file}`;
  catalog.push({
    id: `pstack:agent:${slug}`,
    repo: 'pstack',
    kind: 'agent',
    name: String(meta.name || slug),
    bucket: 'subagent',
    invocation: 'subagent-type',
    description: String(meta.description || firstParagraph(body)),
    relPath,
    lines: raw.split(/\r?\n/).length,
    url: `https://github.com/cursor/plugins/blob/${pstackCommit}/${relPath}`,
    recommendedCore: false,
  });
}

// 2. Curated real source excerpts with exact line ranges for the 18 lessons
const EXCERPT_SPECS = [
  { id: 'matt-readme-philosophy', repo: 'mattpocock', relPath: 'README.md', startLine: 11, endLine: 25, label: 'mattpocock/README.md · 设计哲学' },
  { id: 'pstack-readme-philosophy', repo: 'pstack', relPath: 'pstack/README.md', startLine: 1, endLine: 14, label: 'pstack/README.md · 核心主张' },
  { id: 'pstack-no-planning', repo: 'pstack', relPath: 'pstack/README.md', startLine: 269, endLine: 278, label: 'pstack/README.md · 为何不做 Plan Skill' },
  { id: 'matt-readme-axis', repo: 'mattpocock', relPath: 'README.md', startLine: 209, endLine: 235, label: 'mattpocock/README.md · 调用权限二分轴' },
  { id: 'pstack-poteto-nonneg', repo: 'pstack', relPath: 'pstack/skills/poteto-mode/SKILL.md', startLine: 13, endLine: 34, label: 'poteto-mode/SKILL.md · 不可妥协触发器' },
  { id: 'pstack-poteto-autonomy', repo: 'pstack', relPath: 'pstack/skills/poteto-mode/SKILL.md', startLine: 74, endLine: 93, label: 'poteto-mode/SKILL.md · 自主边界与模型配置' },
  { id: 'pstack-poteto-playbooks', repo: 'pstack', relPath: 'pstack/skills/poteto-mode/SKILL.md', startLine: 102, endLine: 110, label: 'poteto-mode/SKILL.md · 回复规范与 22 份 Playbook' },
  { id: 'pstack-guide-prompt5', repo: 'pstack', relPath: 'pstack/docs/guide/02-poteto-mode.md', startLine: 40, endLine: 60, label: '02-poteto-mode.md · 五要素短 Prompt' },
  { id: 'pstack-principles-steer', repo: 'pstack', relPath: 'pstack/docs/guide/08-principles.md', startLine: 1, endLine: 28, label: '08-principles.md · 用原则名精准纠偏' },
  { id: 'pstack-worker-md', repo: 'pstack', relPath: 'pstack/skills/poteto-mode/worker.md', startLine: 1, endLine: 11, label: 'poteto-mode/worker.md · 子 Agent 铁律' },
  { id: 'pstack-arena-phases', repo: 'pstack', relPath: 'pstack/skills/arena/SKILL.md', startLine: 11, endLine: 45, label: 'arena/SKILL.md · 六阶段多模型赛马与嫁接' },
  { id: 'pstack-interrogate-brief', repo: 'pstack', relPath: 'pstack/skills/interrogate/SKILL.md', startLine: 7, endLine: 31, label: 'interrogate/SKILL.md · 只认运行证据的对抗审查' },
  { id: 'pstack-unslop-rules', repo: 'pstack', relPath: 'pstack/skills/unslop/SKILL.md', startLine: 7, endLine: 34, label: 'unslop/SKILL.md · 稳定编号的反 AI 腔规则' },
  { id: 'matt-ask-matt-flow', repo: 'mattpocock', relPath: 'skills/engineering/ask-matt/SKILL.md', startLine: 13, endLine: 41, label: 'ask-matt/SKILL.md · 主干道与 Context Hygiene' },
  { id: 'matt-grilling-frontier', repo: 'mattpocock', relPath: 'skills/productivity/grilling/SKILL.md', startLine: 6, endLine: 30, label: 'grilling/SKILL.md · 设计树与 Frontier 拷问' },
  { id: 'matt-grill-with-docs', repo: 'mattpocock', relPath: 'skills/engineering/grill-with-docs/SKILL.md', startLine: 1, endLine: 7, label: 'grill-with-docs/SKILL.md · 极简组合范例' },
  { id: 'matt-glossary', repo: 'mattpocock', relPath: 'GLOSSARY.md', startLine: 5, endLine: 30, label: 'mattpocock/GLOSSARY.md · 领域词典范例' },
  { id: 'matt-to-tickets', repo: 'mattpocock', relPath: 'skills/engineering/to-tickets/SKILL.md', startLine: 25, endLine: 56, label: 'to-tickets/SKILL.md · 垂直切片与 Expand-Contract' },
  { id: 'matt-phase-boundaries', repo: 'mattpocock', relPath: 'skills/engineering/ask-matt/PHASE-BOUNDARIES.md', startLine: 17, endLine: 51, label: 'PHASE-BOUNDARIES.md · 5 问决策树与信息损耗' },
  { id: 'matt-wayfinder-fog', repo: 'mattpocock', relPath: 'skills/engineering/wayfinder/SKILL.md', startLine: 73, endLine: 102, label: 'wayfinder/SKILL.md · 4 类决策票与战争迷雾' },
  { id: 'matt-implement-spec', repo: 'mattpocock', relPath: 'skills/engineering/implement-spec/SKILL.md', startLine: 11, endLine: 42, label: 'implement-spec/SKILL.md · 任务图并发与独立 Worktree' },
  { id: 'pstack-playbook-bugfix', repo: 'pstack', relPath: 'pstack/skills/poteto-mode/playbooks/bug-fix.md', startLine: 1, endLine: 15, label: 'playbooks/bug-fix.md · 科学二分取证修 Bug' },
  { id: 'matt-diagnosing-bugs', repo: 'mattpocock', relPath: 'skills/engineering/diagnosing-bugs/SKILL.md', startLine: 1, endLine: 36, label: 'diagnosing-bugs/SKILL.md · 紧反馈循环排障' },
  { id: 'matt-code-review', repo: 'mattpocock', relPath: 'skills/engineering/code-review/SKILL.md', startLine: 58, endLine: 89, label: 'code-review/SKILL.md · 双轴并行审查（Standards vs Spec）' },
  { id: 'pstack-verify-guide', repo: 'pstack', relPath: 'pstack/docs/guide/06-verify-and-ship.md', startLine: 51, endLine: 85, label: '06-verify-and-ship.md · 生成项目级验证技能与杠杆 CLI' },
  { id: 'pstack-correct', repo: 'pstack', relPath: 'pstack/skills/correct/SKILL.md', startLine: 9, endLine: 32, label: 'correct/SKILL.md · 四级结构化防错阶梯' },
  { id: 'matt-retro', repo: 'mattpocock', relPath: 'skills/engineering/retro/SKILL.md', startLine: 15, endLine: 44, label: 'retro/SKILL.md · 7 维环境复盘与审/实分离' },
  { id: 'matt-writing-agents', repo: 'mattpocock', relPath: 'skills/productivity/writing-for-agents/SKILL.md', startLine: 10, endLine: 44, label: 'writing-for-agents/SKILL.md · Context Pointer 与信息层级' },
  { id: 'matt-writing-leading', repo: 'mattpocock', relPath: 'skills/productivity/writing-for-agents/SKILL.md', startLine: 61, endLine: 81, label: 'writing-for-agents/SKILL.md · Leading Words、禁令陷阱与剪枝' },
  { id: 'matt-scope-bar', repo: 'mattpocock', relPath: 'SCOPE.md', startLine: 5, endLine: 20, label: 'mattpocock/SCOPE.md · 真实失败准入门槛' },
  { id: 'pstack-playbook-eval', repo: 'pstack', relPath: 'pstack/skills/poteto-mode/playbooks/eval.md', startLine: 1, endLine: 30, label: 'playbooks/eval.md · 盲测 Skill 改动效果' },
  { id: 'pstack-playbook-feature', repo: 'pstack', relPath: 'pstack/skills/poteto-mode/playbooks/feature.md', startLine: 1, endLine: 21, label: 'playbooks/feature.md · 吞吐检查点与域建模' },
  { id: 'matt-tdd-loop', repo: 'mattpocock', relPath: 'skills/engineering/tdd/SKILL.md', startLine: 18, endLine: 38, label: 'tdd/SKILL.md · 预确认 Seam 与垂直切片红绿循环' },
];

const excerpts = {};
for (const spec of EXCERPT_SPECS) {
  const baseDir = spec.repo === 'mattpocock' ? mattDir : pstackRoot;
  const fullPath = path.join(baseDir, spec.relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing source file for excerpt ${spec.id}: ${fullPath}`);
  }
  const allLines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
  const start = Math.max(1, spec.startLine);
  const end = Math.min(allLines.length, spec.endLine);
  const code = allLines.slice(start - 1, end).join('\n');
  const commit = spec.repo === 'mattpocock' ? mattCommit : pstackCommit;
  const repoSlug = spec.repo === 'mattpocock' ? 'mattpocock/skills' : 'cursor/plugins';
  excerpts[spec.id] = {
    id: spec.id,
    repo: spec.repo,
    label: spec.label,
    relPath: spec.relPath,
    startLine: start,
    endLine: end,
    url: `https://github.com/${repoSlug}/blob/${commit}/${spec.relPath}#L${start}-L${end}`,
    code,
  };
}

const stats = {
  generatedAt: new Date().toISOString(),
  commits: {
    mattpocock: mattCommit,
    pstack: pstackCommit,
  },
  counts: {
    mattTotalSkills: Object.values(mattCounts).reduce((a, b) => a + b, 0),
    mattByBucket: mattCounts,
    mattUserOnly: catalog.filter((c) => c.repo === 'mattpocock' && c.invocation === 'user-only').length,
    mattModelInvoked: catalog.filter((c) => c.repo === 'mattpocock' && c.invocation === 'model+user').length,
    pstackTotalSkills: pstackSkillDirs.length,
    pstackWorkflowSkills: pstackWorkflowsCount,
    pstackPrinciples: pstackPrinciplesCount,
    pstackPlaybooks: playbookFiles.length,
    pstackAgents: agentFiles.length,
    pstackAutomations: 1,
    recommendedCoreCount: catalog.filter((c) => c.recommendedCore).length,
  },
};

fs.writeFileSync(path.join(outDir, 'stats.json'), JSON.stringify(stats, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, 'excerpts.json'), JSON.stringify(excerpts, null, 2) + '\n');

console.log('Synced sources successfully:');
console.log(JSON.stringify(stats.counts, null, 2));
console.log(`Catalog entries: ${catalog.length}, Excerpts: ${Object.keys(excerpts).length}`);
