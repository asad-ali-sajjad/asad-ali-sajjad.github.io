import {
  $,
  $$,
  reduce,
  finePointer,
  ext,
  share,
  tint
} from '../utils/dom.js';
import { PROJECTS } from '../data/portfolio-data.js';
import { getProjectUI, formatStatus } from '../data/ui-config.js';
import { cover } from './cover-art.js';

let filter = 'all';
let point = null;
let lastFocus = null;

const bySlug = (slug) => PROJECTS.find((p) => p.slug === slug);

export function openProject(slug) {
  const idx = PROJECTS.findIndex((p) => p.slug === slug);
  const p = PROJECTS[idx];
  const detail = $('#detail');
  if (!p || !detail || detail.open) return;

  const ui = getProjectUI(p, idx);
  lastFocus = document.activeElement;

  const renderList = (title, items) =>
    items && items.length
      ? `<h4>${title}</h4><ul class="list">${items.map((item) => `<li>${item}</li>`).join('')}</ul>`
      : '';

  const breakdownEntries = Object.entries(p.languageBreakdown || {});
  const totalBytes = breakdownEntries.reduce((sum, [, info]) => sum + (info.bytes || 0), 0);

  const actionLinks = [
    ...(p.demoUrl ? [[p.demoUrl, ui.demoLabel]] : []),
    [p.repoUrl, 'View code']
  ];

  detail.style.cssText = tint(ui.color);
  detail.innerHTML = `
    <button class="btn sm close" type="button" data-close>Close</button>
    <div class="sheet-top">${cover(p, idx)}</div>
    <div class="sheet">
      <span class="tag">${p.badge} · ${formatStatus(p.projectStatus)}</span>
      <h3 id="detailTitle">${ui.title}</h3>
      <p>${p.description || p.tagline}</p>
      <div class="actions" style="margin-top:1.25rem">
        ${actionLinks.map(([url, label], i) => ext(url, label, i ? 'btn ghost' : 'btn')).join('')}
      </div>
      ${p.problemSolved ? `<h4>Why it matters</h4><p>${p.problemSolved}</p>` : ''}
      ${ui.path.length ? `<h4>How it works</h4><ol class="path">${ui.path.map((step) => `<li>${step}</li>`).join('')}</ol>` : ''}
      ${renderList('What it includes', p.keyFeatures)}
      ${renderList('Engineering challenges', p.challengesSolved)}
      <h4>Built with</h4>
      <div class="tags">${(p.tags?.length ? p.tags : [p.language]).map((tech) => `<span class="tag">${tech}</span>`).join('')}</div>
      ${
        breakdownEntries.length
          ? `<h4>Code by language</h4>${breakdownEntries
              .map(
                ([lang, info]) => `
              <div class="mix">
                <span>${lang}</span>
                <span><i style="width:${totalBytes ? (info.bytes / totalBytes) * 100 : 0}%"></i></span>
                <span>${share(info.bytes, totalBytes)}%</span>
              </div>`
              )
              .join('')}`
          : ''
      }
    </div>
  `;

  detail.showModal();
  detail.scrollTop = 0;
  setTimeout(() => detail.querySelector('.cover')?.classList.add('play'), 300);

  if (!reduce) {
    const rect = detail.getBoundingClientRect();
    const x = point ? point.x - rect.left : rect.width / 2;
    const y = point ? point.y - rect.top : rect.height / 2;
    detail.animate(
      [
        { clipPath: `circle(0px at ${x}px ${y}px)` },
        { clipPath: `circle(2200px at ${x}px ${y}px)` }
      ],
      { duration: 700, easing: 'cubic-bezier(.3,.6,.2,1)' }
    );
  }
}

export function initProjects() {
  const grid = $('#grid');
  const segment = $('#segment');
  const searchInput = $('#search');
  const detail = $('#detail');

  window.addEventListener('pointerdown', (e) => {
    point = { x: e.clientX, y: e.clientY };
  }, true);
  window.addEventListener('keydown', () => {
    point = null;
  }, true);

  detail?.addEventListener('close', () => {
    if (lastFocus?.focus) lastFocus.focus();
  });

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) {
        dialog.close();
        return;
      }
      const rect = dialog.getBoundingClientRect();
      if (
        e.target === dialog &&
        (e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom)
      ) {
        dialog.close();
      }
    });
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open]');
    if (trigger) openProject(trigger.dataset.open);
  });

  const playObserver =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) =>
              entry.target.classList.toggle('play', entry.isIntersecting)
            );
          },
          { threshold: 0.5 }
        )
      : null;

  const normalizeCat = (cat) => (cat === 'sys' ? 'systems' : cat);

  function renderWork() {
    const query = searchInput.value.trim().toLowerCase();
    const activeCat = normalizeCat(filter);
    const isAllDefault = activeCat === 'all' && !query;

    const filtered = PROJECTS.filter((p, idx) => {
      const ui = getProjectUI(p, idx);
      const matchesCat = activeCat === 'all' || normalizeCat(p.category) === activeCat;
      const searchable = [ui.title, p.slug, p.description, p.tagline, p.badge, p.language, ...(p.tags || [])]
        .join(' ')
        .toLowerCase();
      return matchesCat && searchable.includes(query);
    });

    playObserver?.disconnect();

    grid.innerHTML = filtered.length
      ? filtered
          .map((p, idx) => {
            const masterIdx = PROJECTS.indexOf(p);
            const ui = getProjectUI(p, masterIdx);
            const layoutClass = isAllDefault
              ? idx < 2
                ? `flag${idx === 1 ? ' alt' : ''}`
                : idx < 4
                ? 'half'
                : ''
              : 'half';

            const techList = p.tags?.length ? p.tags : [p.language];

            return `
              <article class="card ${layoutClass}" style="${tint(ui.color)};animation-delay:${idx * 50}ms">
                ${cover(p, masterIdx)}
                <div class="content">
                  <div class="meta"><span>${p.badge}</span><span>${formatStatus(p.projectStatus)}</span></div>
                  <h3>${ui.title}</h3>
                  <p>${p.description || p.tagline}</p>
                  <div class="tags">
                    ${techList
                      .slice(0, isAllDefault && idx < 2 ? 5 : 3)
                      .map((tech) => `<span class="tag">${tech}</span>`)
                      .join('')}
                  </div>
                  <div class="card-actions">
                    <button class="btn" type="button" data-open="${p.slug}" aria-label="Details of ${ui.title}">Details</button>
                    ${p.demoUrl ? ext(p.demoUrl, ui.demoLabel, 'btn live') : ''}
                    ${ext(p.repoUrl, 'Code', 'btn ghost')}
                  </div>
                </div>
              </article>
            `;
          })
          .join('')
      : `
        <div class="empty">
          <h3>No projects found</h3>
          <p>Try another word or reset the filters.</p>
          <button class="btn" type="button" id="reset">Reset filters</button>
        </div>
      `;

    $$('#grid .cover').forEach((el) => {
      if (playObserver) playObserver.observe(el);
      else el.classList.add('play');
    });
  }

  function setFilter(key) {
    filter = key;
    $$('#segment button').forEach((btn, idx) => {
      const active = btn.dataset.k === key;
      btn.setAttribute('aria-pressed', active);
      if (active) {
        $('#segment span').style.transform = `translateX(${idx * 100}%)`;
      }
    });
  }

  segment.onclick = (e) => {
    const btn = e.target.closest('[data-k]');
    if (!btn) return;
    setFilter(btn.dataset.k);
    if (document.startViewTransition && !reduce) {
      document.startViewTransition(renderWork);
    } else {
      renderWork();
    }
  };

  searchInput.oninput = renderWork;

  grid.addEventListener('click', (e) => {
    if (e.target.id === 'reset') {
      searchInput.value = '';
      setFilter('all');
      renderWork();
    }
  });

  if (finePointer && !reduce) {
    grid.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const tiltAmount = card.classList.contains('flag') ? 1.6 : 4;
      card.style.setProperty('--x', `${x}px`);
      card.style.setProperty('--y', `${y}px`);
      card.style.setProperty('--ry', `${(x / rect.width - 0.5) * tiltAmount}deg`);
      card.style.setProperty('--rx', `${(0.5 - y / rect.height) * tiltAmount}deg`);
    });

    grid.addEventListener('pointerout', (e) => {
      const card = e.target.closest('.card');
      if (card && !card.contains(e.relatedTarget)) {
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
      }
    });
  }

  renderWork();
}