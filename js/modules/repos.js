import { $, $$, escapeHtml, ext, fmtDate, reduce, toast } from '../utils/dom.js';
import { ALL_REPOS } from '../data/portfolio-data.js';
import { LANG_PALETTE } from '../data/ui-config.js';

const REPO_CATEGORIES = {
  ai: 'AI and ML',
  web: 'Web',
  systems: 'Systems and data'
};

export function initRepos() {
  const repoGrid = $('#repoGrid');
  const repoFilter = $('#repoFilter');
  const sortBtn = $('#sort');
  const showReposBtn = $('#showRepos');
  const reposSection = $('#repos');
  if (!repoGrid || !repoFilter) return;

  let repoCategory = 'all';
  let sortNewest = true;
  let expanded = false;

  const repoMatchesCategory = (repo, cat) =>
    cat === 'all' || repo.category === cat;

  const accentVar = (cat) => (cat === 'systems' ? 'sys' : cat);

  const counts = new Map([['all', ALL_REPOS.length]]);
  for (const key of Object.keys(REPO_CATEGORIES)) {
    counts.set(key, ALL_REPOS.filter((r) => r.category === key).length);
  }

  function renderRepos() {
    const found = ALL_REPOS.filter((repo) => repoMatchesCategory(repo, repoCategory)).sort(
      (a, b) =>
        sortNewest
          ? String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
          : String(a.slug || '').localeCompare(String(b.slug || ''))
    );

    const visible = expanded ? found : found.slice(0, 6);
    repoGrid.innerHTML = visible
      .map((repo, idx) => {
        const summary = repo.description || repo.tagline || 'In-progress repository on GitHub.';
        const langColor = LANG_PALETTE[repo.language] || 'var(--violet)';
        const badge = repo.featured
          ? '<span class="badge">Featured</span>'
          : repo.projectStatus === 'wip'
            ? '<span class="badge">In progress</span>'
            : '';
        const updated = repo.updatedAt || '';

        return `
          <article
            class="repo ${repo.featured ? 'is-featured' : ''}"
            style="--c:var(--${escapeHtml(accentVar(repo.category))});--lang:${escapeHtml(langColor)};animation-delay:${(idx % 6) * 50}ms"
          >
            <small><i class="repo-dot" aria-hidden="true"></i>${escapeHtml(repo.language || 'Code')} · updated <time datetime="${escapeHtml(updated)}">${escapeHtml(fmtDate(updated))}</time></small>
            <h3>${escapeHtml(repo.slug)}</h3>
            ${badge}
            <p>${escapeHtml(summary)}</p>
            <div class="repo-links">
              ${repo.featured ? `<button type="button" data-open="${escapeHtml(repo.slug)}">Details</button>` : ''}
              ${ext(repo.repoUrl, 'Code')}
              ${repo.demoUrl ? ext(repo.demoUrl, 'Live demo') : ''}
              ${repo.repoUrl ? `<button type="button" class="repo-copy" data-copy-url="${escapeHtml(repo.repoUrl)}">Copy URL</button>` : ''}
            </div>
          </article>
        `;
      })
      .join('');

    if (showReposBtn) {
      showReposBtn.hidden = found.length <= 6;
      showReposBtn.textContent = expanded ? 'Show fewer' : `Show all ${found.length} repositories`;
      showReposBtn.setAttribute('aria-expanded', String(expanded));
    }
  }

  repoGrid.addEventListener('click', async (e) => {
    const copyBtn = e.target.closest('[data-copy-url]');
    if (!copyBtn) return;
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copyUrl);
      const prev = copyBtn.textContent;
      copyBtn.textContent = 'Copied';
      toast?.('Repo URL copied');
      setTimeout(() => { copyBtn.textContent = prev; }, 1200);
    } catch {
      toast?.('Copy failed');
    }
  });

  repoFilter.innerHTML = [['all', 'All'], ...Object.entries(REPO_CATEGORIES)]
    .map(
      ([key, label]) =>
        `<button class="chip" type="button" data-k="${escapeHtml(key)}" aria-pressed="${key === 'all'}">${escapeHtml(label)} (${counts.get(key) ?? 0})</button>`
    )
    .join('');

  repoFilter.onclick = (e) => {
    const btn = e.target.closest('[data-k]');
    if (!btn) return;
    repoCategory = btn.dataset.k;
    expanded = false;
    $$('button', repoFilter).forEach((b) =>
      b.setAttribute('aria-pressed', String(b === btn))
    );
    renderRepos();
  };

  if (sortBtn) {
    sortBtn.onclick = (e) => {
      sortNewest = !sortNewest;
      e.currentTarget.textContent = sortNewest ? 'Sorted by newest' : 'Sorted A to Z';
      renderRepos();
    };
  }

  if (showReposBtn) {
    showReposBtn.onclick = () => {
      expanded = !expanded;
      renderRepos();
      if (!expanded && reposSection) {
        reposSection.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      }
    };
  }

  renderRepos();
}