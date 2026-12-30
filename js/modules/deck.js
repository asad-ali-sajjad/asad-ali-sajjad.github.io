import { $, $$, escapeHtml, tint } from '../utils/dom.js';
import { PROJECTS } from '../data/portfolio-data.js';
import { getProjectUI } from '../data/ui-config.js';
import { cover } from './cover-art.js';
import { openProject } from './projects.js';

export function initDeck() {
  const deck = $('#deck');
  if (!deck || !PROJECTS.length) return;

  deck.innerHTML = PROJECTS.map((p, idx) => {
    const ui = getProjectUI(p, idx);
    return `
      <button class="dcard" type="button" data-slug="${escapeHtml(p.slug)}" style="${tint(ui.color)}" aria-label="Open ${escapeHtml(ui.title)}">
        ${cover(p, idx)}
        <strong>${escapeHtml(ui.title)}<small>Open</small></strong>
      </button>
    `;
  }).join('');

  const cards = $$('.dcard', deck);
  if (!cards.length) return;

  const cardCovers = cards.map((card) => card.querySelector('.cover'));
  const deckCount = $('#deckCount');
  const deckNav = $('.deck-nav');

  let front = 0;
  let pointerId = null;
  let startX = 0;
  let swiped = false;

  function arrange() {
    const len = cards.length;
    cards.forEach((card, idx) => {
      const pos = (idx - front + len) % len;
      card.style.setProperty('--p', String(Math.min(pos, 3)));
      card.style.setProperty('--dx', '0px');
      card.style.setProperty('--dr', '0deg');
      card.classList.toggle('away', pos > 2);
      card.tabIndex = pos ? -1 : 0;
      card.setAttribute('aria-hidden', String(pos !== 0));
      cardCovers[idx]?.classList.toggle('play', pos === 0);
    });
    if (deckCount) deckCount.textContent = `${front + 1} of ${len}`;
  }

  const step = (delta) => {
    const len = cards.length;
    front = (front + delta + len) % len;
    arrange();
  };

  if (deckNav) {
    deckNav.onclick = (e) => {
      const btn = e.target.closest('[data-step]');
      if (btn) step(Number(btn.dataset.step));
    };
  }

  deck.addEventListener('pointerdown', (e) => {
    if (pointerId !== null) return;
    pointerId = e.pointerId;
    startX = e.clientX;
    swiped = false;
    deck.setPointerCapture?.(pointerId);
  });

  deck.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 8) {
      swiped = true;
      const activeCard = cards[front];
      if (!activeCard) return;
      activeCard.classList.add('drag');
      activeCard.style.setProperty('--dx', `${dx}px`);
      activeCard.style.setProperty('--dr', `${dx / 18}deg`);
    }
  });

  function endDrag(e) {
    if (e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    if (deck.hasPointerCapture?.(pointerId)) {
      deck.releasePointerCapture(pointerId);
    }
    pointerId = null;
    cards.forEach((card) => card.classList.remove('drag'));

    if (e.type === 'pointerup' && Math.abs(dx) > 60) {
      step(dx < 0 ? 1 : -1);
    } else {
      arrange();
    }
  }

  deck.addEventListener('pointerup', endDrag);
  deck.addEventListener('pointercancel', endDrag);

  deck.addEventListener('click', (e) => {
    const card = e.target.closest('.dcard');
    if (card && !(swiped && e.detail)) {
      openProject(card.dataset.slug);
    }
  });

  arrange();
}