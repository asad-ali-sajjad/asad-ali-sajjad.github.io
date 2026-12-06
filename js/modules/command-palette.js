import { $, copy } from '../utils/dom.js';
import { CONTACT_EMAIL, PROJECTS } from '../data/portfolio-data.js';
import { getProjectUI } from '../data/ui-config.js';
import { openProject } from './projects.js';
import { toggleTheme } from './theme.js';

export function initCommandPalette() {
  const cmd = $('#cmd');
  const cmdInput = $('#cmdInput');
  const cmdList = $('#cmdList');
  const detail = $('#detail');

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
      run: () => document.getElementById(id)?.scrollIntoView()
    })),
    ...PROJECTS.map((p, idx) => {
      const ui = getProjectUI(p, idx);
      return {
        label: `View details: ${ui.title}`,
        run: () => openProject(p.slug)
      };
    }),
    ...PROJECTS.filter((p) => p.demoUrl).map((p) => {
      const ui = getProjectUI(p, PROJECTS.indexOf(p));
      return {
        label: `Open live: ${ui.title}`,
        url: p.demoUrl
      };
    }),
    { label: 'Copy email address', run: () => copy(CONTACT_EMAIL, 'Email address copied') },
    { label: 'Switch theme', run: toggleTheme }
  ];

  let hits = [];
  let activeIndex = 0;

  function renderCommands() {
    const query = cmdInput.value.toLowerCase();
    hits = commands.filter((c) => c.label.toLowerCase().includes(query));
    activeIndex = hits.length ? (activeIndex + hits.length) % hits.length : 0;

    cmdList.innerHTML = hits.length
      ? hits
          .map(
            (item, idx) =>
              `<li><button type="button" data-i="${idx}" class="${idx === activeIndex ? 'on' : ''}">${item.label}</button></li>`
          )
          .join('')
      : '<li class="none">No matches. Try a project or section name.</li>';

    cmdList.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  }

  function runCommand(idx) {
    const item = hits[idx];
    if (!item) return;
    cmd.close();
    if (item.url) {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    } else {
      setTimeout(item.run, 50);
    }
  }

  function openCommands() {
    if (detail?.open || cmd.open) return;
    cmdInput.value = '';
    activeIndex = 0;
    cmd.showModal();
    renderCommands();
    cmdInput.focus();
  }

  $('#cmdBtn').onclick = openCommands;

  cmdInput.oninput = () => {
    activeIndex = 0;
    renderCommands();
  };

  cmdInput.onkeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex += e.key === 'ArrowDown' ? 1 : -1;
      renderCommands();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runCommand(activeIndex);
    }
  };

  cmdList.onclick = (e) => {
    const btn = e.target.closest('button');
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
      !e.target.matches('input, textarea, select')
    ) {
      e.preventDefault();
      $('#work')?.scrollIntoView();
      $('#search')?.focus({ preventScroll: true });
    }
  });
}