import { $, $$, tint } from '../utils/dom.js';
import { PROJECTS } from '../data/portfolio-data.js';
import { getProjectUI } from '../data/ui-config.js';
import { cover } from './cover-art.js';
import { openProject } from './projects.js';

export function initDeck() {
  const deck = $('#deck');
  if (!deck) return;

  deck.innerHTML = PROJECTS.map((p, idx) => {
    const ui = getProjectUI(p, idx);
    return `
      <button class="dcard" type="button" data-slug="${p.slug}" style="${tint(ui.color)}" aria-label="Open ${ui.title}">
        ${cover(p, idx)}
        <strong>${ui.title}<small>Open</small></strong>
      </button>
    `;
  }).join('');

  const cards = $$('.dcard', deck);
  let front = 0;
  let startX = null;
  let swiped = false;

  function arrange() {
    cards.forEach((card, idx) => {
      const pos = (idx - front + cards.length) % cards.length;
      card.style.setProperty('--p', Math.min(pos, 3));
      card.style.setProperty('--dx', '0px');
      card.style.setProperty('--dr', '0deg');
      card.classList.toggle('away', pos > 2);
      card.tabIndex = pos ? -1 : 0;
      card.setAttribute('aria-hidden', pos !== 0);
      card.querySelector('.cover')?.classList.toggle('play', pos === 0);
    });
    $('#deckCount').textContent = `${front + 1} of ${cards.length}`;
  }

  const step = (delta) => {
    front = (front + delta + cards.length) % cards.length;
    arrange();
  };

  $('.deck-nav').onclick = (e) => {
    const btn = e.target.closest('[data-step]');
    if (btn) step(Number(btn.dataset.step));
  };

  deck.addEventListener('pointerdown', (e) => {
    startX = e.clientX;
    swiped = false;
  });

  window.addEventListener('pointermove', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 8) {
      swiped = true;
      const activeCard = cards[front];
      activeCard.classList.add('drag');
      activeCard.style.setProperty('--dx', `${dx}px`);
      activeCard.style.setProperty('--dr', `${dx / 18}deg`);
    }
  });

  function endDrag(e) {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    cards.forEach((card) => card.classList.remove('drag'));
    if (e.type === 'pointerup' && Math.abs(dx) > 60) {
      step(dx < 0 ? 1 : -1);
    } else {
      arrange();
    }
  }

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  deck.addEventListener('click', (e) => {
    const card = e.target.closest('.dcard');
    if (card && !(swiped && e.detail)) {
      openProject(card.dataset.slug);
    }
  });

  arrange();
}