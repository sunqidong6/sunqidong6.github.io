const STORAGE_THEME = 'engineering-atlas:theme:v1';

let allTopics = [];
let activeTag = 'ALL';
let searchQuery = '';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function initTheme() {
  const saved = (() => {
    try {
      return localStorage.getItem(STORAGE_THEME);
    } catch {
      return null;
    }
  })();

  const initial = saved === 'dark' || saved === 'light' ? saved : 'light';
  applyTheme(initial);

  const btn = document.getElementById('theme-toggle');
  btn?.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_THEME, next);
    } catch {
      // ignore storage errors
    }
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const label = document.getElementById('theme-label');
  const icon = document.getElementById('theme-icon');
  if (label) label.textContent = theme === 'dark' ? '深色蓝图' : '浅色纸面';
  if (icon) icon.textContent = theme === 'dark' ? '☾' : '☀';
}

function renderProfile(profile) {
  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el && value) el.textContent = value;
  };

  setText('brand-name', profile.brand);
  setText('brand-badge', profile.brandBadge);
  setText('profile-handle', `${profile.name} · ${profile.handle}`);
  setText('profile-headline', profile.headline);
  setText('profile-bio', profile.bio);
  setText('footer-owner', `${profile.brand} · ${profile.name}`);

  if (profile.brand) {
    document.title = `${profile.brand} · ${profile.brandBadge || '个人站与专题学习馆'}`;
  }

  const focusEl = document.getElementById('profile-focus');
  if (focusEl && Array.isArray(profile.focusAreas)) {
    focusEl.innerHTML = profile.focusAreas
      .map((item) => `<span class="focus-tag"># ${escapeHtml(item)}</span>`)
      .join('');
  }

  const linksEl = document.getElementById('profile-links');
  if (linksEl && Array.isArray(profile.links)) {
    linksEl.innerHTML = profile.links
      .map(
        (link) =>
          `<a class="ext-link" href="${escapeHtml(link.url)}" target="_blank" rel="noreferrer">${escapeHtml(link.label)} ↗</a>`
      )
      .join('');
  }

  const principlesEl = document.getElementById('principles-grid');
  if (principlesEl && Array.isArray(profile.principles)) {
    principlesEl.innerHTML = profile.principles
      .map(
        (p) => `
          <article class="principle-card">
            <span class="principle-code">PRINCIPLE ${escapeHtml(p.code)}</span>
            <h3 class="principle-title">${escapeHtml(p.title)}</h3>
            <p class="principle-desc">${escapeHtml(p.desc)}</p>
          </article>
        `
      )
      .join('');
  }
}

function renderTagFilters(topics) {
  const container = document.getElementById('tag-filters');
  if (!container) return;

  const tagCounts = new Map();
  for (const t of topics) {
    const tags = [t.category, ...(t.tags || [])].filter(Boolean);
    for (const tag of new Set(tags)) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }

  const chips = [['ALL', `全部 (${topics.length})`], ...Array.from(tagCounts.entries()).map(([k, v]) => [k, `${k} (${v})`])];

  container.innerHTML = chips
    .map(
      ([key, label]) => `
        <button
          type="button"
          class="filter-chip ${activeTag === key ? 'filter-chip--active' : ''}"
          data-tag="${escapeHtml(key)}"
        >${escapeHtml(label)}</button>
      `
    )
    .join('');

  container.querySelectorAll('button[data-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTag = btn.getAttribute('data-tag') || 'ALL';
      renderTagFilters(allTopics);
      renderTopics();
    });
  });
}

function renderTopics() {
  const grid = document.getElementById('topics-grid');
  const empty = document.getElementById('empty-state');
  const statTopics = document.getElementById('stat-topics');
  if (!grid || !empty) return;

  if (statTopics) {
    const liveCount = allTopics.filter((t) => t.status === 'live').length;
    statTopics.textContent = String(liveCount);
  }

  const q = searchQuery.trim().toLowerCase();
  const matched = allTopics.filter((t) => {
    const tagPool = [t.category, ...(t.tags || [])].filter(Boolean);
    if (activeTag !== 'ALL' && !tagPool.includes(activeTag)) return false;
    if (!q) return true;
    const haystack = [
      t.title,
      t.shortTitle,
      t.summary,
      t.category,
      ...(t.tags || []),
      ...(t.highlights || []),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  if (matched.length === 0) {
    grid.innerHTML = '';
    empty.hidden = false;
    return;
  }

  empty.hidden = true;
  grid.innerHTML = matched
    .map((topic) => {
      const tone = ['green', 'blue', 'orange', 'purple', 'gray'].includes(topic.tone)
        ? topic.tone
        : 'green';
      const statusText = topic.status === 'live' ? '已上线' : '筹备中';

      const metricsHtml = (topic.metrics || [])
        .map(
          (m) => `
            <div class="metric-cell">
              <span class="metric-label">${escapeHtml(m.label)}</span>
              <span class="metric-val">${escapeHtml(m.value)}</span>
            </div>
          `
        )
        .join('');

      const highlightsHtml = (topic.highlights || [])
        .map((h) => `<li>${escapeHtml(h)}</li>`)
        .join('');

      const tagsHtml = (topic.tags || [])
        .map((tag) => `<span class="mini-tag">${escapeHtml(tag)}</span>`)
        .join('');

      const secondaryHtml = (topic.secondaryLinks || [])
        .map(
          (link) =>
            `<a class="cta-link" href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`
        )
        .join('');

      const sourcesHtml = (topic.sources || [])
        .map(
          (src) =>
            `<a class="cta-link" href="${escapeHtml(src.url)}" target="_blank" rel="noreferrer">${escapeHtml(src.label)} ↗</a>`
        )
        .join('');

      return `
        <article class="topic-card">
          <div class="topic-top">
            <div class="topic-meta-left">
              <span class="topic-num">${escapeHtml(topic.number || '01')}</span>
              <span class="topic-badge tone-${tone}">${escapeHtml(topic.category || '专题')}</span>
              <span class="topic-badge tone-gray">${statusText}</span>
            </div>
            <span class="topic-date">${escapeHtml(topic.updatedAt || '')}</span>
          </div>

          <h3 class="topic-title">${escapeHtml(topic.title)}</h3>
          <p class="topic-summary">${escapeHtml(topic.summary)}</p>

          ${metricsHtml ? `<div class="topic-metrics">${metricsHtml}</div>` : ''}
          ${highlightsHtml ? `<ul class="topic-highlights">${highlightsHtml}</ul>` : ''}
          ${tagsHtml ? `<div class="topic-tags">${tagsHtml}</div>` : ''}

          <div class="topic-actions">
            <a class="cta-primary" href="${escapeHtml(topic.entryPath)}">进入交互工作台 →</a>
            <div class="cta-secondary-group">
              ${secondaryHtml}
              ${sourcesHtml}
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

async function boot() {
  initTheme();

  const searchInput = document.getElementById('topic-search');
  searchInput?.addEventListener('input', (e) => {
    searchQuery = e.target.value || '';
    renderTopics();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== searchInput) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        searchInput?.focus();
      }
    }
  });

  try {
    const [profileRes, topicsRes] = await Promise.all([
      fetch('./data/profile.json'),
      fetch('./data/topics.json'),
    ]);
    const [profile, topics] = await Promise.all([profileRes.json(), topicsRes.json()]);
    allTopics = Array.isArray(topics) ? topics : [];
    renderProfile(profile);
    renderTagFilters(allTopics);
    renderTopics();
  } catch (err) {
    const grid = document.getElementById('topics-grid');
    if (grid) {
      grid.innerHTML = `<div class="empty-state">加载站点配置失败：${escapeHtml(err.message || err)}</div>`;
    }
  }
}

boot();
