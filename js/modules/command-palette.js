import { $, copy } from '../utils/dom.js';
import { CONTACT_EMAIL, PROJECTS } from '../data/portfolio-data.js';
import { getProjectUI } from '../data/ui-config.js';
import { openProject } from './projects.js';
import { toggleTheme } from './theme.js';

const isSafeHttpUrl = (raw) => {
  try {
    const u = new URL(raw, window.location.origin);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
};

export function initCommandPalette() {
  const cmd = $('#cmd');
  const cmdInput = $('#cmdInput');
  const cmdList = $('#cmdList');
  const cmdBtn = $('#cmdBtn');
  const detail = $('#detail');
  if (!cmd || !cmdInput || !cmdList) return;

  const projectIndex = new Map(PROJECTS.map((p, idx) => [p.slug, idx]));

  const commands = [
    ...[
      ['Work', 'work'],
      ['Guardrail lab', 'lab'],
      ['Toolkit', 'toolkit'],
      ['Repositories', 'repos'],
      ['About', 'about'],
      ['Contact', 'contact']
    ].map(([name, id]) => ({
      label: `Go to ${name}`,
      run: () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    })),
    ...PROJECTS.map((p, idx) => {
      const ui = getProjectUI(p, idx);
      return {
        label: `View details: ${ui.title}`,
        run: () => openProject(p.slug)
      };
    }),
    ...PROJECTS.filter((p) => p.demoUrl && isSafeHttpUrl(p.demoUrl)).map((p) => {
      const idx = projectIndex.get(p.slug) ?? 0;
      const ui = getProjectUI(p, idx);
      return {
        label: `Open live: ${ui.title}`,
        url: p.demoUrl
      };
    }),
    { label: 'Copy email address', run: () => copy(CONTACT_EMAIL, 'Email address copied') },
    { label: 'Switch theme', run: toggleTheme }
  ].map((c) => ({ ...c, _q: c.label.toLowerCase() }));

  let hits = [];
  let activeIndex = 0;
  let pendingTimer = 0;
  let lastFocus = null;

  function renderCommands() {
    const query = cmdInput.value.trim().toLowerCase();
    hits = query ? commands.filter((c) => c._q.includes(query)) : commands;

    if (!hits.length) {
      activeIndex = 0;
      cmdList.innerHTML = '<li class="none">No matches. Try a project or section name.</li>';
      return;
    }

    activeIndex = ((activeIndex % hits.length) + hits.length) % hits.length;

    cmdList.innerHTML = hits
      .map(
        (item, idx) =>
          `<li><button type="button" data-i="${idx}" class="${idx === activeIndex ? 'on' : ''}">${item.label}</button></li>`
      )
      .join('');

    cmdList.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  }

  function runCommand(idx) {
    const item = hits[idx];
    if (!item) return;
    clearTimeout(pendingTimer);
    cmd.close();

    if (item.url) {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    } else if (typeof item.run === 'function') {
      pendingTimer = window.setTimeout(() => {
        pendingTimer = 0;
        item.run();
      }, 50);
    }
  }

  function openCommands() {
    if (detail?.open || cmd.open) return;
    clearTimeout(pendingTimer);
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cmdInput.value = '';
    activeIndex = 0;
    cmd.showModal();
    renderCommands();
    cmdInput.focus();
  }

  cmd.addEventListener('close', () => {
    lastFocus?.focus?.();
  });

  if (cmdBtn) cmdBtn.onclick = openCommands;

  cmdInput.oninput = () => {
    activeIndex = 0;
    renderCommands();
  };

  cmdInput.onkeydown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (hits.length) {
        activeIndex = (activeIndex + 1) % hits.length;
        renderCommands();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (hits.length) {
        activeIndex = (activeIndex - 1 + hits.length) % hits.length;
        renderCommands();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runCommand(activeIndex);
    }
  };

  cmdList.onclick = (e) => {
    const btn = e.target.closest('button[data-i]');
    if (btn) runCommand(Number(btn.dataset.i));
  };

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommands();
    } else if (
      e.key === '/' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !$('dialog[open]') &&
      !e.target?.matches?.('input, textarea, select')
    ) {
      e.preventDefault();
      $('#work')?.scrollIntoView({ behavior: 'smooth' });
      $('#search')?.focus({ preventScroll: true });
    }
  });
}