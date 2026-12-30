import { tint } from '../utils/dom.js';
import { getProjectUI } from '../data/ui-config.js';

const ART = {
  booking: `<div class="sheetlet">Appointment slots<div class="slots">${'<i></i>'.repeat(12)}</div></div><div class="stamp move">Double booking blocked</div>`,
  scan: `<div class="sheetlet">Above the gate: answer<div class="meter"><i class="move" style="--w:88%"></i></div>Below it: unrecognized<div class="meter"><i class="move" style="--w:42%"></i></div></div>`,
  sentiment: `<div class="sheetlet">“Delayed 3hrs, bag lost!”<div class="opt right move">Negative · 0.94</div><div class="opt move">BiLSTM vs RNN · F1 0.76</div></div>`,
  quiz: `<div class="sheetlet">Which is last in, first out?<div class="opt move">Queue</div><div class="opt right move">Stack</div><div class="opt move">Tree</div></div>`,
  chat: `<div class="bubble move">Interested in your startup.</div><div class="bubble move">Great, let’s talk.</div><div class="bubble move">Request accepted</div>`,
  ticket: `<div class="sheetlet pass move">Appointment ticket<br><small>Reminder sent 24 hours before</small><div class="tear"></div><div class="barcode"></div></div>`,
  tables: `<div class="tables">${['Books', 'Loans', 'Members'].map((label) => `<div class="table move"><b>${label}</b><i></i><i></i><i></i></div>`).join('')}</div>`,
  json: `<div class="tables">${['KPIs', 'Table', 'Tree'].map((label) => `<div class="table move"><b>${label}</b><i></i><i></i><i></i></div>`).join('')}</div>`,
  feed: `<div class="sheetlet pass move">Community feed<br><small>RLS-protected media bucket</small><div class="slots">${'<i></i>'.repeat(8)}</div></div>`,
  api: `<div class="bubble move">POST /requests · 201 Created</div><div class="bubble move">WS chat:typing · 12ms</div><div class="bubble move">MongoDB synced</div>`,
  cli: `<div class="sheetlet">&gt;_ dev-tools · 0 deps<div class="opt right move">snap · ctx · tree-md</div><div class="opt move">Path.cwd() · 0 leaks</div></div>`,
  tree: `<svg viewBox="0 0 240 160"><line x1="120" y1="28" x2="65" y2="80"/><line x1="120" y1="28" x2="175" y2="80"/><line x1="65" y1="80" x2="32" y2="132"/><line x1="65" y1="80" x2="98" y2="132"/><circle cx="120" cy="28" r="19"/><circle cx="65" cy="80" r="19"/><circle cx="175" cy="80" r="19"/><circle cx="32" cy="132" r="19"/><circle cx="98" cy="132" r="19"/></svg>`
};

export function cover(project, index = 0) {
  const ui = getProjectUI(project, index);
  const slug = project?.slug || project?.name || '';
  const artKey = ART[ui.art] ? ui.art : (slug === 'dev-tools-cli' ? 'cli' : 'tables');
  return `<div class="cover" style="${tint(ui.color)}" aria-hidden="true"><div class="art">${ART[artKey]}</div></div>`;
}