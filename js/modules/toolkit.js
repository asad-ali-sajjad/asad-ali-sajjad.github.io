import { $, $$, share } from '../utils/dom.js';
import { PROJECTS, TECH_SUMMARY } from '../data/portfolio-data.js';
import { LANG_PALETTE, TOOLBOX_GROUPS, getProjectUI } from '../data/ui-config.js';

const normalizeToken = (str) =>
  String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const TOOL_ALIASES = {
  nextjs15: ['nextjs', 'nextjs15', 'next'],
  react: ['react', 'reactjs', 'reactactions'],
  tailwindcss: ['tailwind', 'tailwindcss'],
  bootstrap5: ['bootstrap', 'bootstrap5'],
  nodejs: ['node', 'nodejs', 'expressjs', 'express'],
  php8: ['php', 'php8'],
  postgresql: ['postgres', 'postgresql', 'prisma', 'prisma6', 'supabase'],
  prisma6: ['prisma', 'prisma6'],
  mysql8: ['mysql', 'mysql8'],
  tsql: ['tsql', 'mssql', 'sqlserver'],
  datastructures: ['datastructures', 'dsa', 'algorithms'],
  githubpages: ['githubpages', 'ghpages'],
  python: ['python', 'pytorch', 'torchvision', 'tensorflow', 'keras', 'streamlit', 'fastapi', 'pythoncli']
};

// Creative workflow cards for non-tag tooling so they never show "0 featured projects"
const WORKFLOW_MODES = {
  git: {
    badge: 'Source control baseline',
    summary: 'Every featured build is versioned in Git before it ships.',
    scope: 'all',
    jumpHref: '#repos',
    jumpLabel: 'Browse all repos'
  },
  github: {
    badge: 'Hosting, issues & CI',
    summary: 'Repositories, releases, and sync workflows live on GitHub.',
    scope: 'all',
    jumpHref: '#repos',
    jumpLabel: 'Open GitHub index'
  },
  vscode: {
    badge: 'Primary editor',
    summary: 'Editor choice is workspace-level rather than stored per repo.',
    scope: 'none',
    jumpHref: '#lab',
    jumpLabel: 'Try Guardrail Lab'
  },
  linux: {
    badge: 'Server & CLI runtime',
    summary: 'Used for shell workflows, containers, and deployment targets.',
    scope: 'tokens',
    extraTokens: ['linux', 'cli', 'devtoolscli', 'bash', 'docker'],
    jumpHref: '#work',
    jumpLabel: 'See featured work'
  },
  windows: {
    badge: 'Desktop & launchers',
    summary: 'Used for local tooling, PowerShell scripts, and Windows launchers.',
    scope: 'tokens',
    extraTokens: ['windows', 'powershell', 'devtoolscli', 'batchfile'],
    jumpHref: '#work',
    jumpLabel: 'See featured work'
  }
};

function getProjectTokens(project) {
  const raw = [
    ...(project.tags || []),
    ...(project.topics || []),
    ...(project.github_metadata?.topics || []),
    ...(project.tech_stack?.frameworks_and_libraries || []),
    ...(project.tech_stack?.tools_and_deployment || []),
    ...(project.tech_stack?.languages || []),
    project.language,
    project.category,
    ...Object.keys(project.languageBreakdown || {}),
    ...Object.keys(project.tech_stack?.language_breakdown || {})
  ];

  const tokens = new Set();
  for (const item of raw) {
    const norm = normalizeToken(item);
    if (norm) tokens.add(norm);
  }
  return tokens;
}

function renderProjectChips(items) {
  return items
    .map(({ project, index }) => {
      const ui = getProjectUI(project, index);
      return `<button class="chip" type="button" data-open="${project.slug}">${ui.title}</button>`;
    })
    .join('');
}

export function initToolkit() {
  const languages = TECH_SUMMARY.byLanguage || [];
  const totalBytes = languages.reduce((sum, item) => sum + item.bytes, 0);

  $('#langbar').innerHTML = languages
    .map((item, idx) => {
      const color = LANG_PALETTE[item.name] || item.color;
      return `<button type="button" data-lang="${idx}" style="flex:${item.bytes} 1 0;background:${color}" aria-label="${item.name}"></button>`;
    })
    .join('');

  $('#langKey').innerHTML = languages
    .map((item, idx) => {
      const color = LANG_PALETTE[item.name] || item.color;
      return `<button class="chip" type="button" data-lang="${idx}" aria-pressed="false"><i style="background:${color}"></i>${item.name}</button>`;
    })
    .join('');

  function showLanguage(e) {
    const trigger = e.target.closest('[data-lang]');
    if (!trigger) return;
    const idx = Number(trigger.dataset.lang);
    const item = languages[idx];
    if (!item) return;

    $('#langInfo').textContent = `${item.name}: ${share(item.bytes, totalBytes)}% of my code (${item.bytes.toLocaleString('en-US')} bytes)`;
    $$('#langbar button').forEach((barBtn, j) => {
      barBtn.style.opacity = idx === j ? 1 : 0.3;
    });
    $$('#langKey button').forEach((chipBtn, j) => {
      chipBtn.setAttribute('aria-pressed', idx === j);
    });
  }

  $('#langbar').onclick = showLanguage;
  $('#langKey').onclick = showLanguage;

  $('#toolbox').innerHTML = TOOLBOX_GROUPS.map(
    ([groupName, bg, tools]) => `
      <div class="toolcard" style="--t:${bg}">
        <h3>${groupName}</h3>
        <div class="chips">
          ${tools
            .map((tool) => `<button class="chip" type="button" data-tool="${tool}" aria-pressed="false">${tool}</button>`)
            .join('')}
        </div>
      </div>
    `
  ).join('');

  const indexedProjects = PROJECTS.map((project, index) => ({
    project,
    index,
    tokens: getProjectTokens(project)
  }));

  $('#toolbox').onclick = (e) => {
    const trigger = e.target.closest('[data-tool]');
    if (!trigger) return;

    const tool = trigger.dataset.tool;
    const wasActive = trigger.getAttribute('aria-pressed') === 'true';
    const cardAccent = trigger.closest('.toolcard')?.style.getPropertyValue('--t') || '#e9e4ff';

    $$('[data-tool]').forEach((btn) => btn.setAttribute('aria-pressed', 'false'));
    if (wasActive) {
      $('#matches').innerHTML = 'Select a tool to see the projects that use it.';
      return;
    }
    trigger.setAttribute('aria-pressed', 'true');

    const key = normalizeToken(tool);
    const mode = WORKFLOW_MODES[key];

    if (mode) {
      const tokenMatches =
        mode.scope === 'all'
          ? indexedProjects.slice(0, 4)
          : mode.scope === 'tokens'
            ? indexedProjects.filter(({ tokens }) => mode.extraTokens.some((t) => tokens.has(t)))
            : [];

      const countLabel =
        mode.scope === 'all'
          ? `Used across all ${indexedProjects.length} featured projects`
          : tokenMatches.length
            ? `${tokenMatches.length} tagged featured ${tokenMatches.length === 1 ? 'project' : 'projects'}`
            : 'Workspace-level tool';

      $('#matches').innerHTML = `
        <div class="note-card" style="--t:${cardAccent}">
          <div class="note-head">
            <strong>${tool}</strong>
            <span class="note-badge">${mode.badge}</span>
            <span class="note-meta">${countLabel}</span>
          </div>
          <p>${mode.summary}</p>
          <div class="chips">
            ${renderProjectChips(tokenMatches)}
            <a class="chip note-jump" href="${mode.jumpHref}">${mode.jumpLabel}</a>
          </div>
        </div>
      `;
      return;
    }

    const acceptedTokens = new Set([key, ...(TOOL_ALIASES[key] || [])]);
    const matched = indexedProjects.filter(({ tokens }) => {
      for (const t of acceptedTokens) {
        if (tokens.has(t)) return true;
      }
      return false;
    });

    $('#matches').innerHTML = `
      <strong>${tool} appears in ${matched.length} featured ${matched.length === 1 ? 'project' : 'projects'}</strong>
      <div class="chips">
        ${
          matched.length
            ? renderProjectChips(matched)
            : '<span class="note-meta">No featured tags yet — check Repositories for newer builds.</span>'
        }
      </div>
    `;
  };
}