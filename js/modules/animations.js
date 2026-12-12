import { $, $$, root, reduce, ext, fmtDate } from '../utils/dom.js';
import { CONTACT_EMAIL, PROFILE_META, PROJECTS, ALL_REPOS } from '../data/portfolio-data.js';
import { UI_PROFILE, VALUES, getProjectUI } from '../data/ui-config.js';

export function initAnimations() {
  const who = $('.who');
  const avatar = $('#avatar');
  if (avatar) {
    avatar.onload = () => who?.classList.remove('no-photo');
    if (UI_PROFILE.photo) avatar.src = UI_PROFILE.photo;
  }

  const locationText = PROFILE_META.location || '';
  const personalLinks = [
    ['GitHub', UI_PROFILE.github],
    ['LinkedIn', UI_PROFILE.linkedin],
    ['Email', `mailto:${CONTACT_EMAIL}`]
  ];
  if (UI_PROFILE.resume) personalLinks.push(['Résumé', UI_PROFILE.resume]);

  const renderPersonalLink = ([label, url]) =>
    url.startsWith('mailto:') ? `<a href="${url}">${label}</a>` : ext(url, label);

  $('#quick').innerHTML =
    personalLinks.map(renderPersonalLink).join('') +
    (locationText ? `<span>${locationText}</span>` : '');

  $('#footConnect').innerHTML = `<h3>Connect</h3>${personalLinks.map(renderPersonalLink).join('')}`;
  $('#footLive').innerHTML = `<h3>Live projects</h3>${PROJECTS.filter((p) => p.demoUrl)
    .map((p) => {
      const ui = getProjectUI(p, PROJECTS.indexOf(p));
      return ext(p.demoUrl, ui.title);
    })
    .join('')}`;

  const liveCount = ALL_REPOS.filter(
    (r) => r.demoUrl && r.slug !== 'asad-ali-sajjad.github.io'
  ).length;

  const statValues = {
    repos: PROFILE_META.trackedRepos || ALL_REPOS.length,
    synced: PROFILE_META.lastSynced ? fmtDate(PROFILE_META.lastSynced) : 'Recently'
  };
  $$('[data-stat]').forEach((el) => {
    el.textContent = statValues[el.dataset.stat];
  });

  $('#stats').innerHTML = [
    [statValues.repos, 'public repositories', '#ffdcd5'],
    [PROJECTS.length, 'featured projects', '#d9efff'],
    [liveCount, 'live demos', '#d6f7eb'],
    [UI_PROFILE.contributions, 'contributions in the last year', '#fff0bd']
  ]
    .map(
      ([count, label, tintColor]) =>
        `<div class="stat" style="--t:${tintColor}"><b data-count="${count}">${count}</b>${label}</div>`
    )
    .join('');

  const facts = [
    ['Focus', 'Full-stack web, applied AI, databases and systems'],
    ['On GitHub', `${statValues.repos} public repositories and ${UI_PROFILE.contributions} contributions in the last year`]
  ];
  if (locationText) facts.push(['Based in', locationText]);
  if (UI_PROFILE.education) facts.push(['Education', UI_PROFILE.education]);

  $('#facts').innerHTML = facts
    .map(([key, val]) => `<li><b>${key}</b><span>${val}</span></li>`)
    .join('');

  $('#values').innerHTML = VALUES.map(
    (v) => `
      <div class="value" style="--t:${v.bg};--c:${v.dot}">
        <i></i>
        <div>
          <h3>${v.title}</h3>
          <p>${v.desc}</p>
        </div>
      </div>
    `
  ).join('');

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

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

    if (!reduce) {
      const statsObserver = new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting) return;
        statsObserver.disconnect();
        $$('[data-count]').forEach((el) => {
          const end = Number(el.dataset.count);
          let startTime;
          const tick = (now) => {
            startTime ??= now;
            const progress = Math.min((now - startTime) / 1200, 1);
            el.textContent = Math.round(end * progress);
            if (progress < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      });
      const statsSection = $('#stats');
      if (statsSection) statsObserver.observe(statsSection);
    }
  }
}


/* ===== Tactile Micro-Interactions (Desktop Pointer Only) ===== */
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  // 1. Trigger .cover.play illustration animations on card hover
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

  // 2. Subtle magnetic pull on brand mark & hero primary buttons
  document.querySelectorAll('.brand, .hero .actions .btn').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.2;
      const y = (e.clientY - r.top - r.height / 2) * 0.2;
      el.style.transform = `translate(${x}px, ${y}px)`;
    });

    el.addEventListener('mouseleave', () => {
      el.style.transform = '';
    });
  });
}