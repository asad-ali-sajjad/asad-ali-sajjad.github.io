import { $, $$, root, reduce, escapeHtml, ext, fmtDate } from '../utils/dom.js';
import { CONTACT_EMAIL, PROFILE_META, PROJECTS, ALL_REPOS } from '../data/portfolio-data.js';
import { UI_PROFILE, VALUES, getProjectUI } from '../data/ui-config.js';

export function initAnimations() {
  const who = $('.who');
  const avatar = $('#avatar');
  if (avatar) {
    avatar.onload = () => who?.classList.remove('no-photo');
    if (UI_PROFILE?.photo) avatar.src = UI_PROFILE.photo;
  }

  const locationText = PROFILE_META?.location || '';
  const personalLinks = [
    ['GitHub', UI_PROFILE?.github],
    ['LinkedIn', UI_PROFILE?.linkedin],
    ['Email', CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}` : '']
  ].filter(([, url]) => Boolean(url));

  if (UI_PROFILE?.resume) personalLinks.push(['Résumé', UI_PROFILE.resume]);

  const renderPersonalLink = ([label, url]) =>
    url.startsWith('mailto:')
      ? `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`
      : ext(url, label);

  const quickEl = $('#quick');
  if (quickEl) {
    quickEl.innerHTML =
      personalLinks.map(renderPersonalLink).join('') +
      (locationText ? `<span>${escapeHtml(locationText)}</span>` : '');
  }

  const footConnectEl = $('#footConnect');
  if (footConnectEl) {
    footConnectEl.innerHTML = `<h3>Connect</h3>${personalLinks.map(renderPersonalLink).join('')}`;
  }

  const footLiveEl = $('#footLive');
  if (footLiveEl) {
    const projectIndex = new Map(PROJECTS.map((p, idx) => [p.slug, idx]));
    footLiveEl.innerHTML = `<h3>Live projects</h3>${PROJECTS.filter((p) => p.demoUrl)
      .map((p) => {
        const idx = projectIndex.get(p.slug) ?? 0;
        const ui = getProjectUI(p, idx);
        return ext(p.demoUrl, ui.title);
      })
      .join('')}`;
  }

  const liveCount = ALL_REPOS.filter(
    (r) => r.demoUrl && r.slug !== 'asad-ali-sajjad.github.io'
  ).length;

  const statValues = {
    repos: PROFILE_META?.trackedRepos || ALL_REPOS.length,
    synced: PROFILE_META?.lastSynced ? fmtDate(PROFILE_META.lastSynced) : 'Recently'
  };

  $$('[data-stat]').forEach((el) => {
    const key = el.dataset.stat;
    if (key && statValues[key] !== undefined) {
      el.textContent = String(statValues[key]);
    }
  });

  const contributions = Number(UI_PROFILE?.contributions) || 0;
  const statsEl = $('#stats');
  if (statsEl) {
    statsEl.innerHTML = [
      [statValues.repos, 'public repositories', '#ffdcd5'],
      [PROJECTS.length, 'featured projects', '#d9efff'],
      [liveCount, 'live demos', '#d6f7eb'],
      [contributions, 'contributions in the last year', '#fff0bd']
    ]
      .map(
        ([count, label, tintColor]) =>
          `<div class="stat" style="--t:${escapeHtml(tintColor)}"><b data-count="${Number(count) || 0}">${escapeHtml(count)}</b>${escapeHtml(label)}</div>`
      )
      .join('');
  }

  const facts = [
    ['Focus', 'Full-stack web, applied AI, databases and systems'],
    ['On GitHub', `${statValues.repos} public repositories and ${contributions} contributions in the last year`]
  ];
  if (locationText) facts.push(['Based in', locationText]);
  if (UI_PROFILE?.education) facts.push(['Education', UI_PROFILE.education]);

  const factsEl = $('#facts');
  if (factsEl) {
    factsEl.innerHTML = facts
      .map(([key, val]) => `<li><b>${escapeHtml(key)}</b><span>${escapeHtml(val)}</span></li>`)
      .join('');
  }

  const valuesEl = $('#values');
  if (valuesEl) {
    valuesEl.innerHTML = (VALUES || [])
      .map(
        (v) => `
          <div class="value" style="--t:${escapeHtml(v.bg)};--c:${escapeHtml(v.dot)}">
            <i></i>
            <div>
              <h3>${escapeHtml(v.title)}</h3>
              <p>${escapeHtml(v.desc)}</p>
            </div>
          </div>
        `
      )
      .join('');
  }

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  if ('IntersectionObserver' in window) {
    root.classList.add('js');

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('seen');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0 }
    );
    $$('.reveal').forEach((el) => revealObserver.observe(el));

    if (!reduce && statsEl) {
      const statsObserver = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        statsObserver.disconnect();
        $$('[data-count]', statsEl).forEach((el) => {
          const end = Number(el.dataset.count) || 0;
          let startTime = null;
          const tick = (now) => {
            startTime ??= now;
            const progress = Math.min((now - startTime) / 1200, 1);
            el.textContent = String(Math.round(end * progress));
            if (progress < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      });
      statsObserver.observe(statsEl);
    }
  }

  /* ===== Tactile Micro-Interactions (Desktop Pointer Only) ===== */
  if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('pointerover', (e) => {
      const card = e.target.closest('.card');
      if (card && !card.contains(e.relatedTarget)) {
        card.querySelector('.cover')?.classList.add('play');
      }
    });

    document.addEventListener('pointerout', (e) => {
      const card = e.target.closest('.card');
      if (card && !card.contains(e.relatedTarget)) {
        card.querySelector('.cover')?.classList.remove('play');
      }
    });

    document.querySelectorAll('.brand, .hero .actions .btn').forEach((el) => {
      let rafId = 0;
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.2;
        const y = (e.clientY - r.top - r.height / 2) * 0.2;
        if (!rafId) {
          rafId = requestAnimationFrame(() => {
            el.style.transform = `translate(${x}px, ${y}px)`;
            rafId = 0;
          });
        }
      });

      el.addEventListener('mouseleave', () => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        el.style.transform = '';
      });
    });
  }
}