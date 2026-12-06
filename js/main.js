import { initTheme } from './modules/theme.js';
import { initNavigation } from './modules/navigation.js';
import { initAnimations } from './modules/animations.js';
import { initProjects } from './modules/projects.js';
import { initDeck } from './modules/deck.js';
import { initLab } from './modules/lab.js';
import { initToolkit } from './modules/toolkit.js';
import { initRepos } from './modules/repos.js';
import { initCommandPalette } from './modules/command-palette.js';
import { initContact } from './modules/contact.js';

function bootstrap() {
  initTheme();
  initAnimations();
  initProjects();
  initDeck();
  initLab();
  initToolkit();
  initRepos();
  initCommandPalette();
  initContact();
  initNavigation();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}