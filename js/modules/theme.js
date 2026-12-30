import { $, root, reduce } from '../utils/dom.js';

const STORAGE_KEY = 'portfolio-night';
let switching = false;

function applyTheme(isNight) {
  root.classList.toggle('night', isNight);
  const btn = $('#themeBtn');
  if (btn) {
    btn.textContent = isNight ? 'Day' : 'Night';
    btn.setAttribute('aria-pressed', String(isNight));
    btn.setAttribute('aria-label', `Switch to ${isNight ? 'day' : 'night'} theme`);
  }
  const metaTheme = $('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.content = isNight ? '#0f0c26' : '#f6f5fd';
  }
}

export function toggleTheme() {
  if (switching) return;
  const isNight = !root.classList.contains('night');
  try {
    localStorage.setItem(STORAGE_KEY, isNight ? '1' : '0');
  } catch {
    // Ignore storage errors in restricted contexts
  }

  const btn = $('#themeBtn');
  if (!document.startViewTransition || reduce || !btn) {
    applyTheme(isNight);
    return;
  }

  const rect = btn.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  switching = true;
  root.classList.add('theme-switch');
  const transition = document.startViewTransition(() => applyTheme(isNight));
  transition.ready
    .then(() => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`
          ]
        },
        {
          duration: 700,
          easing: 'ease-in-out',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    })
    .catch(() => {});
  transition.finished.finally(() => {
    switching = false;
    root.classList.remove('theme-switch');
  });
}

export function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }

  applyTheme(saved === '1');

  const btn = $('#themeBtn');
  if (btn) {
    btn.onclick = toggleTheme;
  }
}