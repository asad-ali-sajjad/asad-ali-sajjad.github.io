export const $ = (selector, scope = document) => scope.querySelector(selector);
export const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

export const root = document.documentElement;
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

export const split = (value) => (value ? value.split('|') : []);
export const GH = 'https://github.com/asad-ali-sajjad/';

export const CAT = {
  ai: 'AI and ML',
  web: 'Web',
  sys: 'Systems and data'
};

export const COLORS = {
  violet: ['#7658ff', '#e7e1ff'],
  mint: ['#35cf9f', '#d3f6e9'],
  sun: ['#ffc229', '#ffefb8'],
  coral: ['#ff7059', '#ffded7'],
  sky: ['#46adfa', '#d7edff'],
  pink: ['#f562a8', '#ffddee']
};

export function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

export const ext = (url, text, cls = '') =>
  `<a class="${cls}" href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;

export const share = (bytes, total) => {
  const pct = (bytes / total) * 100;
  return pct < 0.1 ? 'under 0.1' : pct.toFixed(1);
};

export const fmtDate = (isoDate) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

export const tint = (colorKey) => `--c:${COLORS[colorKey][0]};--t:${COLORS[colorKey][1]}`;

let toastTimer;
export function toast(message) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

export async function copy(text, doneMessage) {
  try {
    await navigator.clipboard.writeText(text);
    toast(doneMessage);
  } catch {
    toast(`Copy manually: ${text}`);
  }
}