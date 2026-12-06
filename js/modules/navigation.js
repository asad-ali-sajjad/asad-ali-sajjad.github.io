import { $, $$, root } from '../utils/dom.js';

export function initNavigation() {
  const topNav = $('#topNav');
  const bottomDock = $('#bottomDock');
  const progressBar = $('#progress');
  const sections = $$('main section, footer');
  const navLinks = $$('.links a, .dock a');

  let lastScrollY = window.scrollY;
  const SCROLL_THRESHOLD = 4;

  function updateScrollState() {
    const y = Math.max(0, window.scrollY);
    const maxScroll = root.scrollHeight - window.innerHeight;

    // 1. Update top reading progress bar
    if (progressBar) {
      const ratio = maxScroll > 0 ? Math.min(1, y / maxScroll) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    }

    // 2. Highlight active section across desktop & mobile navbars
    let currentId = '';
    for (const section of sections) {
      if (section.getBoundingClientRect().top < window.innerHeight * 0.4) {
        currentId = section.id;
      }
    }
    navLinks.forEach((link) => {
      link.classList.toggle('on', link.hash === `#${currentId}`);
    });

    // 3. Opposite scroll-direction visibility for Top Navbar vs Bottom Dock
    const delta = y - lastScrollY;
    const atTop = y <= 24;
    const atBottom = maxScroll > 0 && y >= maxScroll - 24;

    if (atTop) {
      topNav?.classList.remove('nav-hidden');
      bottomDock?.classList.remove('dock-visible');
      lastScrollY = y;
    } else if (delta > SCROLL_THRESHOLD || atBottom) {
      // Scrolling DOWN -> Hide top navbar, Show bottom dock
      topNav?.classList.add('nav-hidden');
      bottomDock?.classList.add('dock-visible');
      lastScrollY = y;
    } else if (delta < -SCROLL_THRESHOLD) {
      // Scrolling UP -> Show top navbar, Hide bottom dock
      topNav?.classList.remove('nav-hidden');
      bottomDock?.classList.remove('dock-visible');
      lastScrollY = y;
    }
  }

  window.addEventListener('scroll', updateScrollState, { passive: true });
  window.addEventListener('resize', updateScrollState, { passive: true });
  updateScrollState();
}