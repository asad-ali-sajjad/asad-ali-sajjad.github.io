import { $, $$, ext, fmtDate } from '../utils/dom.js';
import { ALL_REPOS } from '../data/portfolio-data.js';

const REPO_CATEGORIES = {
  ai: 'AI and ML',
  web: 'Web',
  systems: 'Systems and data'
};

export function initRepos() {
  let repoCategory = 'all';
  let sortNewest = true;
  let expanded = false;

  const repoMatchesCategory = (repo, cat) =>
    cat === 'all' || repo.category === cat;

  const accentVar = (cat) => (cat === 'systems' ? 'sys' : cat);

  function renderRepos() {
    const found = ALL_REPOS.filter((repo) => repoMatchesCategory(repo, repoCategory)).sort(
      (a, b) =>
        sortNewest
          ? b.updatedAt.localeCompare(a.updatedAt)
          : a.slug.localeCompare(b.slug)
    );

    const visible = expanded ? found : found.slice(0, 6);
    $('#repoGrid').innerHTML = visible
      .map((repo, idx) => {
        const summary = repo.description || repo.tagline || 'In-progress repository on GitHub.';
        return `
          <article class="repo" style="--c:var(--${accentVar(repo.category)});animation-delay:${(idx % 6) * 60}ms">
            <small>${repo.language} · updated <time datetime="${repo.updatedAt}">${fmtDate(repo.updatedAt)}</time></small>
            <h3>${repo.slug}</h3>
            ${repo.featured ? '<span class="badge">Featured</span>' : repo.projectStatus === 'wip' ? '<span class="badge">In progress</span>' : ''}
            <p>${summary}</p>
            <div class="repo-links">
              ${repo.featured ? `<button type="button" data-open="${repo.slug}">Details</button>` : ''}
              ${ext(repo.repoUrl, 'Code')}
              ${repo.demoUrl ? ext(repo.demoUrl, 'Live demo') : ''}
            </div>
          </article>
        `;
      })
      .join('');

    const toggleBtn = $('#showRepos');
    toggleBtn.hidden = found.length <= 6;
    toggleBtn.textContent = expanded ? 'Show fewer' : `Show all ${found.length} repositories`;
    toggleBtn.setAttribute('aria-expanded', expanded);
  }

  $('#repoFilter').innerHTML = [['all', 'All'], ...Object.entries(REPO_CATEGORIES)]
    .map(
      ([key, label]) =>
        `<button class="chip" type="button" data-k="${key}" aria-pressed="${key === 'all'}">${label} (${
          ALL_REPOS.filter((r) => repoMatchesCategory(r, key)).length
        })</button>`
    )
    .join('');

  $('#repoFilter').onclick = (e) => {
    const btn = e.target.closest('[data-k]');
    if (!btn) return;
    repoCategory = btn.dataset.k;
    expanded = false;
    $$('#repoFilter button').forEach((b) =>
      b.setAttribute('aria-pressed', b === btn)
    );
    renderRepos();
  };

  $('#sort').onclick = (e) => {
    sortNewest = !sortNewest;
    e.currentTarget.textContent = sortNewest ? 'Sorted by newest' : 'Sorted A to Z';
    renderRepos();
  };

  $('#showRepos').onclick = () => {
    expanded = !expanded;
    renderRepos();
    if (!expanded) $('#repos').scrollIntoView();
  };

  renderRepos();
}