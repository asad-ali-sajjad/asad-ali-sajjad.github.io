import { $, $$, root } from '../utils/dom.js';

export function initNavigation() {
  const topNav = $('#topNav');
  const bottomDock = $('#bottomDock');
  const progressBar = $('#progress');
  const sections = $$('main section, footer').filter((el) => Boolean(el.id));
  const navLinks = $$('.links a, .dock a').map((link) => ({
    el: link,
    hash: link.getAttribute('href')?.startsWith('#') ? link.getAttribute('href') : link.hash
  }));

  let lastScrollY = Math.max(0, window.scrollY);
  let lastActiveHash = null;
  let lastNavHidden = null;
  let lastDockVisible = null;
  let rafId = 0;

  const SCROLL_THRESHOLD = 4;

  function applyScrollState() {
    rafId = 0;

    const y = Math.max(0, window.scrollY);
    const viewportH = window.innerHeight || document.documentElement.clientHeight || 1;
    const maxScroll = Math.max(0, root.scrollHeight - viewportH);

    // 1. Update top reading progress bar
    if (progressBar) {
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    }

    // 2. Highlight active section across desktop & mobile navbars
    let currentId = '';
    const thresholdY = viewportH * 0.4;
    for (let i = 0; i < sections.length; i += 1) {
      const section = sections[i];
      if (section.getBoundingClientRect().top < thresholdY) {
        currentId = section.id;
      }
    }
    const activeHash = currentId ? `#${currentId}` : '';
    if (activeHash !== lastActiveHash) {
      lastActiveHash = activeHash;
      for (let i = 0; i < navLinks.length; i += 1) {
        const item = navLinks[i];
        item.el.classList.toggle('on', Boolean(activeHash) && item.hash === activeHash);
      }
    }

    // 3. Opposite scroll-direction visibility for Top Navbar vs Bottom Dock
    const delta = y - lastScrollY;
    const atTop = y <= 24;
    const atBottom = maxScroll > 0 && y >= maxScroll - 24;

    let hideTop = lastNavHidden ?? false;
    let showDock = lastDockVisible ?? false;

    if (atTop) {
      hideTop = false;
      showDock = false;
      lastScrollY = y;
    } else if (delta > SCROLL_THRESHOLD || atBottom) {
      hideTop = true;
      showDock = true;
      lastScrollY = y;
    } else if (delta < -SCROLL_THRESHOLD) {
      hideTop = false;
      showDock = false;
      lastScrollY = y;
    }

    if (hideTop !== lastNavHidden) {
      lastNavHidden = hideTop;
      topNav?.classList.toggle('nav-hidden', hideTop);
    }
    if (showDock !== lastDockVisible) {
      lastDockVisible = showDock;
      bottomDock?.classList.toggle('dock-visible', showDock);
    }
  }

  function scheduleUpdate() {
    if (!rafId) {
      rafId = window.requestAnimationFrame(applyScrollState);
    }
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  applyScrollState();

  return () => {
    window.removeEventListener('scroll', scheduleUpdate);
    window.removeEventListener('resize', scheduleUpdate);
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
}