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
let playTimer = null;

const PROJECT_INDEX = new Map(PROJECTS.map((p, idx) => [p.slug, idx]));
const normalizeCat = (cat) => (cat === 'sys' ? 'systems' : cat);

const esc = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export function openProject(slug) {
  const idx = PROJECT_INDEX.get(slug);
  if (idx === undefined) return;

  const p = PROJECTS[idx];
  const detail = $('#detail');
  if (!p || !detail || detail.open) return;

  const ui = getProjectUI(p, idx);
  lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  const renderList = (title, items) =>
    items && items.length
      ? `<h4>${esc(title)}</h4><ul class="list">${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`
      : '';

  const breakdownEntries = Object.entries(p.languageBreakdown || {});
  const totalBytes = breakdownEntries.reduce((sum, [, info]) => sum + (info?.bytes || 0), 0);

  const actionLinks = [
    ...(p.demoUrl ? [[p.demoUrl, ui.demoLabel]] : []),
    [p.repoUrl, 'View code']
  ];

  clearTimeout(playTimer);
  detail.style.cssText = tint(ui.color);
  detail.innerHTML = `
    <button class="btn sm close" type="button" data-close>Close</button>
    <div class="sheet-top">${cover(p, idx)}</div>
    <div class="sheet">
      <span class="tag">${esc(p.badge)} · ${esc(formatStatus(p.projectStatus))}</span>
      <h3 id="detailTitle">${esc(ui.title)}</h3>
      <p>${esc(p.description || p.tagline)}</p>
      <div class="actions" style="margin-top:1.25rem">
        ${actionLinks.map(([url, label], i) => ext(url, label, i ? 'btn ghost' : 'btn')).join('')}
      </div>
      ${p.problemSolved ? `<h4>Why it matters</h4><p>${esc(p.problemSolved)}</p>` : ''}
      ${ui.path?.length ? `<h4>How it works</h4><ol class="path">${ui.path.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>` : ''}
      ${renderList('What it includes', p.keyFeatures)}
      ${renderList('Engineering challenges', p.challengesSolved)}
      <h4>Built with</h4>
      <div class="tags">${(p.tags?.length ? p.tags : [p.language]).filter(Boolean).map((tech) => `<span class="tag">${esc(tech)}</span>`).join('')}</div>
      ${
        breakdownEntries.length
          ? `<h4>Code by language</h4>${breakdownEntries
              .map(([lang, info]) => {
                const bytes = info?.bytes || 0;
                const pct = totalBytes ? (bytes / totalBytes) * 100 : 0;
                return `
                  <div class="mix">
                    <span>${esc(lang)}</span>
                    <span><i style="width:${pct}%"></i></span>
                    <span>${share(bytes, totalBytes)}%</span>
                  </div>`;
              })
              .join('')}`
          : ''
      }
    </div>
  `;

  detail.showModal();
  detail.scrollTop = 0;
  playTimer = setTimeout(() => detail.querySelector('.cover')?.classList.add('play'), 300);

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
  if (!grid || !segment) return;

  window.addEventListener(
    'pointerdown',
    (e) => {
      point = { x: e.clientX, y: e.clientY };
    },
    true
  );
  window.addEventListener(
    'keydown',
    () => {
      point = null;
    },
    true
  );

  detail?.addEventListener('close', () => {
    clearTimeout(playTimer);
    lastFocus?.focus?.();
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

  const indexed = PROJECTS.map((p, idx) => ({
    p,
    idx,
    ui: getProjectUI(p, idx),
    cat: normalizeCat(p.category),
    searchText: [
      getProjectUI(p, idx).title,
      p.slug,
      p.description,
      p.tagline,
      p.badge,
      p.language,
      ...(p.tags || [])
    ]
      .join(' ')
      .toLowerCase()
  }));

  function renderWork() {
    const query = (searchInput?.value || '').trim().toLowerCase();
    const activeCat = normalizeCat(filter);
    const isAllDefault = activeCat === 'all' && !query;

    const filtered = indexed.filter(
      ({ cat, searchText }) =>
        (activeCat === 'all' || cat === activeCat) && (!query || searchText.includes(query))
    );

    playObserver?.disconnect();

    grid.innerHTML = filtered.length
      ? filtered
          .map(({ p, idx, ui }, pos) => {
            const layoutClass = isAllDefault
              ? pos < 2
                ? `flag${pos === 1 ? ' alt' : ''}`
                : pos < 4
                  ? 'half'
                  : ''
              : 'half';

            const techList = (p.tags?.length ? p.tags : [p.language]).filter(Boolean);
            const tagLimit = isAllDefault && pos < 2 ? 5 : 3;

            return `
              <article class="card ${layoutClass}" style="${tint(ui.color)};animation-delay:${pos * 50}ms">
                ${cover(p, idx)}
                <div class="content">
                  <div class="meta"><span>${esc(p.badge)}</span><span>${esc(formatStatus(p.projectStatus))}</span></div>
                  <h3>${esc(ui.title)}</h3>
                  <p>${esc(p.description || p.tagline)}</p>
                  <div class="tags">
                    ${techList
                      .slice(0, tagLimit)
                      .map((tech) => `<span class="tag">${esc(tech)}</span>`)
                      .join('')}
                  </div>
                  <div class="card-actions">
                    <button class="btn" type="button" data-open="${esc(p.slug)}" aria-label="Details of ${esc(ui.title)}">Details</button>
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

  const thumb = $('span', segment);
  const segButtons = $$('button', segment);

  function setFilter(key) {
    filter = key;
    segButtons.forEach((btn, idx) => {
      const active = btn.dataset.k === key;
      btn.setAttribute('aria-pressed', active);
      if (active && thumb) {
        thumb.style.transform = `translateX(${idx * 100}%)`;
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

  if (searchInput) searchInput.oninput = renderWork;

  grid.addEventListener('click', (e) => {
    if (e.target.id === 'reset') {
      if (searchInput) searchInput.value = '';
      setFilter('all');
      renderWork();
    }
  });

  if (finePointer && !reduce) {
    let rafId = 0;
    let pendingCard = null;
    let pendingVars = null;

    grid.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const tiltAmount = card.classList.contains('flag') ? 1.6 : 4;

      pendingCard = card;
      pendingVars = {
        x: `${x}px`,
        y: `${y}px`,
        ry: `${(x / rect.width - 0.5) * tiltAmount}deg`,
        rx: `${(0.5 - y / rect.height) * tiltAmount}deg`
      };

      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          if (pendingCard && pendingVars) {
            pendingCard.style.setProperty('--x', pendingVars.x);
            pendingCard.style.setProperty('--y', pendingVars.y);
            pendingCard.style.setProperty('--ry', pendingVars.ry);
            pendingCard.style.setProperty('--rx', pendingVars.rx);
          }
          rafId = 0;
        });
      }
    });

    const resetTilt = (e) => {
      const card = e.target.closest('.card');
      if (card && (!e.relatedTarget || !card.contains(e.relatedTarget))) {
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
      }
    };
    grid.addEventListener('pointerout', resetTilt);
    grid.addEventListener('pointercancel', resetTilt);
  }

  renderWork();
}