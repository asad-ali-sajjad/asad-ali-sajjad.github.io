import { $, $$, escapeHtml, share } from '../utils/dom.js';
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
      const slug = escapeHtml(project.slug || project.name || '');
      return `<button class="chip" type="button" data-open="${slug}">${escapeHtml(ui.title)}</button>`;
    })
    .join('');
}

function buildLanguageSegments(languages, totalBytes, minSharePct = 1.2) {
  const major = [];
  const minor = [];

  languages.forEach((item, idx) => {
    const bytes = Number(item.bytes) || 0;
    const pct = totalBytes > 0 ? (bytes / totalBytes) * 100 : 0;
    const color = LANG_PALETTE[item.name] || item.color || 'var(--violet)';
    const entry = { item, idx, bytes, pct, color };
    if (pct >= minSharePct || major.length < 6) {
      major.push(entry);
    } else {
      minor.push(entry);
    }
  });

  if (minor.length > 1) {
    const otherBytes = minor.reduce((sum, e) => sum + e.bytes, 0);
    major.push({
      item: {
        name: 'Other',
        bytes: otherBytes,
        isOther: true,
        members: minor.map((e) => e.item.name)
      },
      idx: -1,
      bytes: otherBytes,
      pct: totalBytes > 0 ? (otherBytes / totalBytes) * 100 : 0,
      color: LANG_PALETTE.Other || '#8b85a8'
    });
  } else if (minor.length === 1) {
    major.push(minor[0]);
  }

  return major;
}

export function initToolkit() {
  const langBar = $('#langbar');
  const langKey = $('#langKey');
  const langInfo = $('#langInfo');
  const toolbox = $('#toolbox');
  const matches = $('#matches');

  if (!langBar || !langKey || !toolbox) return;

  const languages = Array.isArray(TECH_SUMMARY?.byLanguage) ? TECH_SUMMARY.byLanguage : [];
  const totalBytes = languages.reduce((sum, item) => sum + (Number(item.bytes) || 0), 0);
  const segments = buildLanguageSegments(languages, totalBytes, 1.2);

  langBar.innerHTML = segments
    .map((seg, segIdx) => {
      const flexBasis = Math.max(seg.bytes, totalBytes * 0.015 || 1);
      const label = seg.item.isOther
        ? `Other (${seg.item.members.join(', ')})`
        : seg.item.name;
      return `<button type="button" data-seg="${segIdx}" style="flex:${flexBasis} 1 0;background:${escapeHtml(seg.color)}" aria-label="${escapeHtml(label)}"></button>`;
    })
    .join('');

  langKey.innerHTML = languages
    .map((item, idx) => {
      const color = LANG_PALETTE[item.name] || item.color || 'var(--violet)';
      return `<button class="chip" type="button" data-lang="${idx}" aria-pressed="false"><i style="background:${escapeHtml(color)}"></i>${escapeHtml(item.name)}</button>`;
    })
    .join('');

  let activeLangIdx = -1;
  let activeSegIdx = -1;

  function setLanguageSelection(langIdx, segIdx = -1) {
    activeLangIdx = langIdx;
    activeSegIdx = segIdx;

    if (langIdx >= 0 && languages[langIdx]) {
      const item = languages[langIdx];
      const bytes = Number(item.bytes) || 0;
      if (langInfo) {
        langInfo.textContent = `${item.name}: ${share(bytes, totalBytes)}% of my code (${bytes.toLocaleString('en-US')} bytes)`;
      }
      const matchedSeg = segments.findIndex((s) => s.idx === langIdx || (s.item.isOther && s.item.members?.includes(item.name)));
      activeSegIdx = matchedSeg;
    } else if (segIdx >= 0 && segments[segIdx]) {
      const seg = segments[segIdx];
      if (langInfo) {
        langInfo.textContent = seg.item.isOther
          ? `Other (${seg.item.members.join(', ')}): ${share(seg.bytes, totalBytes)}% of my code (${seg.bytes.toLocaleString('en-US')} bytes)`
          : `${seg.item.name}: ${share(seg.bytes, totalBytes)}% of my code (${seg.bytes.toLocaleString('en-US')} bytes)`;
      }
    }

    $$('button', langBar).forEach((barBtn, j) => {
      const hasSelection = activeSegIdx >= 0;
      barBtn.style.opacity = !hasSelection || activeSegIdx === j ? '1' : '0.32';
    });

    $$('button', langKey).forEach((chipBtn, j) => {
      const seg = segments[activeSegIdx];
      const isSelected =
        activeLangIdx === j ||
        (seg?.item?.isOther && seg.item.members?.includes(languages[j]?.name));
      chipBtn.setAttribute('aria-pressed', String(Boolean(isSelected)));
    });
  }

  langBar.onclick = (e) => {
    const trigger = e.target.closest('[data-seg]');
    if (!trigger) return;
    const segIdx = Number(trigger.dataset.seg);
    if (Number.isNaN(segIdx) || !segments[segIdx]) return;
    const seg = segments[segIdx];
    setLanguageSelection(seg.idx, segIdx);
  };

  langKey.onclick = (e) => {
    const trigger = e.target.closest('[data-lang]');
    if (!trigger) return;
    const langIdx = Number(trigger.dataset.lang);
    if (Number.isNaN(langIdx) || !languages[langIdx]) return;
    setLanguageSelection(langIdx, -1);
  };

  toolbox.innerHTML = TOOLBOX_GROUPS.map(
    ([groupName, bg, tools]) => `
      <div class="toolcard" style="--t:${escapeHtml(bg)}">
        <h3>${escapeHtml(groupName)}</h3>
        <div class="chips">
          ${tools
            .map((tool) => `<button class="chip" type="button" data-tool="${escapeHtml(tool)}" aria-pressed="false">${escapeHtml(tool)}</button>`)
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

  toolbox.onclick = (e) => {
    const trigger = e.target.closest('[data-tool]');
    if (!trigger) return;

    const tool = trigger.dataset.tool || '';
    const wasActive = trigger.getAttribute('aria-pressed') === 'true';
    const cardAccent = trigger.closest('.toolcard')?.style.getPropertyValue('--t') || '#e9e4ff';

    $$('[data-tool]').forEach((btn) => btn.setAttribute('aria-pressed', 'false'));
    if (wasActive) {
      if (matches) matches.innerHTML = 'Select a tool to see the projects that use it.';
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

      if (matches) {
        matches.innerHTML = `
          <div class="note-card" style="--t:${escapeHtml(cardAccent)}">
            <div class="note-head">
              <strong>${escapeHtml(tool)}</strong>
              <span class="note-badge">${escapeHtml(mode.badge)}</span>
              <span class="note-meta">${escapeHtml(countLabel)}</span>
            </div>
            <p>${escapeHtml(mode.summary)}</p>
            <div class="chips">
              ${renderProjectChips(tokenMatches)}
              <a class="chip note-jump" href="${escapeHtml(mode.jumpHref)}">${escapeHtml(mode.jumpLabel)}</a>
            </div>
          </div>
        `;
      }
      return;
    }

    const acceptedTokens = new Set([key, ...(TOOL_ALIASES[key] || [])]);
    const matched = indexedProjects.filter(({ tokens }) => {
      for (const t of acceptedTokens) {
        if (tokens.has(t)) return true;
      }
      return false;
    });

    if (matches) {
      matches.innerHTML = `
        <strong>${escapeHtml(tool)} appears in ${matched.length} featured ${matched.length === 1 ? 'project' : 'projects'}</strong>
        <div class="chips">
          ${
            matched.length
              ? renderProjectChips(matched)
              : '<span class="note-meta">No featured tags yet — check Repositories for newer builds.</span>'
          }
        </div>
      `;
    }
  };
}