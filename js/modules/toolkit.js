import { $, $$, share } from '../utils/dom.js';
import { PROJECTS, TECH_SUMMARY } from '../data/portfolio-data.js';
import { LANG_PALETTE, TOOLBOX_GROUPS, getProjectUI } from '../data/ui-config.js';

export function initToolkit() {
  const languages = TECH_SUMMARY.byLanguage || [];
  const totalBytes = languages.reduce((sum, item) => sum + item.bytes, 0);

  $('#langbar').innerHTML = languages
    .map((item, idx) => {
      const color = LANG_PALETTE[item.name] || item.color;
      return `<button type="button" data-lang="${idx}" style="flex:${item.bytes} 1 0;background:${color}" aria-label="${item.name}"></button>`;
    })
    .join('');

  $('#langKey').innerHTML = languages
    .map((item, idx) => {
      const color = LANG_PALETTE[item.name] || item.color;
      return `<button class="chip" type="button" data-lang="${idx}" aria-pressed="false"><i style="background:${color}"></i>${item.name}</button>`;
    })
    .join('');

  function showLanguage(e) {
    const trigger = e.target.closest('[data-lang]');
    if (!trigger) return;
    const idx = Number(trigger.dataset.lang);
    const item = languages[idx];
    if (!item) return;

    $('#langInfo').textContent = `${item.name}: ${share(item.bytes, totalBytes)}% of my code (${item.bytes.toLocaleString('en-US')} bytes)`;
    $$('#langbar button').forEach((barBtn, j) => {
      barBtn.style.opacity = idx === j ? 1 : 0.3;
    });
    $$('#langKey button').forEach((chipBtn, j) => {
      chipBtn.setAttribute('aria-pressed', idx === j);
    });
  }

  $('#langbar').onclick = showLanguage;
  $('#langKey').onclick = showLanguage;

  $('#toolbox').innerHTML = TOOLBOX_GROUPS.map(
    ([groupName, bg, tools]) => `
      <div class="toolcard" style="--t:${bg}">
        <h3>${groupName}</h3>
        <div class="chips">
          ${tools
            .map((tool) => `<button class="chip" type="button" data-tool="${tool}" aria-pressed="false">${tool}</button>`)
            .join('')}
        </div>
      </div>
    `
  ).join('');

  const normalizeToken = (str) => str.toLowerCase().replace(/[^a-z0-9]/g, '');

  $('#toolbox').onclick = (e) => {
    const tool = e.target.dataset.tool;
    if (!tool) return;
    $$('[data-tool]').forEach((btn) =>
      btn.setAttribute('aria-pressed', btn === e.target)
    );

    const target = normalizeToken(tool);
    const matched = PROJECTS.filter((p) => {
      const tags = (p.tags || []).map(normalizeToken);
      const langs = Object.keys(p.languageBreakdown || {}).map(normalizeToken);
      const haystack = `${tags.join(' ')} ${langs.join(' ')} ${normalizeToken(p.language || '')}`;
      return tags.includes(target) || langs.includes(target) || haystack.includes(target);
    });

    $('#matches').innerHTML = `
      <strong>${tool} appears in ${matched.length} featured ${matched.length === 1 ? 'project' : 'projects'}</strong>
      <div class="chips">
        ${matched
          .map((p) => {
            const ui = getProjectUI(p, PROJECTS.indexOf(p));
            return `<button class="chip" type="button" data-open="${p.slug}">${ui.title}</button>`;
          })
          .join('')}
      </div>
    `;
  };
}