import { $, $$, reduce, escapeHtml, toast } from '../utils/dom.js';

export function initLab() {
  const bookingTimers = [];
  let walkTimers = [];

  const clearBookingTimers = () => {
    while (bookingTimers.length) clearTimeout(bookingTimers.pop());
  };

  const stopWalk = () => {
    walkTimers.forEach(clearTimeout);
    walkTimers = [];
    const walkOut = $('#walkOut');
    if (walkOut) walkOut.textContent = 'Walk the tree to list names alphabetically.';
  };

  // 1. Accessible Tablist
  const tabs = $$('[role="tab"]');
  function selectTab(selectedTab) {
    tabs.forEach((tab) => {
      const on = tab === selectedTab;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
  }

  tabs.forEach((tab, idx) => {
    tab.tabIndex = idx ? -1 : 0;
    tab.onclick = () => selectTab(tab);
    tab.onkeydown = (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const delta = e.key === 'ArrowRight' ? 1 : tabs.length - 1;
      const next = tabs[(idx + delta) % tabs.length];
      selectTab(next);
      next.focus();
    };
  });

  // 2. Confidence Gate Simulation
  const classes = ['Healthy', 'Bacterial Spot', 'Early Blight', 'Late Blight', 'Not Leaf'];
  let chosenClass = classes[0];
  const classesEl = $('#classes');
  const confEl = $('#conf');

  if (classesEl) {
    classesEl.innerHTML = classes
      .map(
        (cls, idx) =>
          `<button class="chip" type="button" aria-pressed="${!idx}">${escapeHtml(cls)}</button>`
      )
      .join('');
  }

  function updateGate() {
    if (!confEl) return;
    const val = Number(confEl.value);
    const passed = val >= 65;
    const confOut = $('#confOut');
    const verdict = $('#verdict');
    const fill = $('#fill');

    if (confOut) confOut.textContent = `${val}%`;
    if (verdict) verdict.textContent = passed ? chosenClass : 'Unrecognized';
    if (fill) {
      fill.style.width = `${val}%`;
      fill.style.background = passed ? '#0f9d70' : '#e94f35';
    }
  }

  if (classesEl) {
    classesEl.onclick = (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      chosenClass = btn.textContent || classes[0];
      $$('button', classesEl).forEach((b) =>
        b.setAttribute('aria-pressed', String(b === btn))
      );
      updateGate();
    };
  }
  if (confEl) confEl.oninput = updateGate;
  updateGate();

  // 3. PostgreSQL Booking Lock Simulation
  const bookingsEl = $('#bookings');
  const logEl = $('#log');
  const raceBtn = $('#race');
  const lockEl = $('#lock');

  function setLogLine(msg, append = false) {
    if (!logEl) return;
    if (!append) {
      logEl.textContent = msg;
      return;
    }
    const br = document.createElement('br');
    logEl.append(br, msg);
  }

  function resetSlot() {
    clearBookingTimers();
    if (bookingsEl) bookingsEl.innerHTML = '<p>Open</p>';
    setLogLine('Waiting for requests.', false);
    if (raceBtn) raceBtn.disabled = false;
  }

  if (raceBtn) {
    raceBtn.onclick = () => {
      resetSlot();
      raceBtn.disabled = true;
      setLogLine('Request A and Request B sent at the same moment.', false);
      const locked = Boolean(lockEl?.checked);

      const addBooking = (label, cls = '') => {
        if (!bookingsEl) return;
        const div = document.createElement('div');
        div.className = cls ? `booking ${cls}` : 'booking';
        div.textContent = label;
        bookingsEl.appendChild(div);
      };

      bookingTimers.push(
        window.setTimeout(() => {
          if (bookingsEl) bookingsEl.innerHTML = '';
          addBooking('Patient A: booked');
          setLogLine('Request A: INSERT succeeded.', true);
        }, 500),
        window.setTimeout(() => {
          if (locked) {
            setLogLine(
              'Request B: ERROR 23505, duplicate key value violates unique constraint "uniq_active_slot". Rolled back.',
              true
            );
          } else {
            addBooking('Patient B: also booked', 'bad');
            setLogLine('Request B: INSERT succeeded. The slot is now double-booked.', true);
          }
          raceBtn.disabled = false;
        }, 1150)
      );
    };
  }

  const resetSlotBtn = $('#resetSlot');
  if (resetSlotBtn) resetSlotBtn.onclick = resetSlot;
  if (lockEl) lockEl.onchange = resetSlot;
  resetSlot();

  // 4. C++ Binary Search Tree Simulation
  let treeRoot = null;
  let treeSize = 0;

  function insertNode(name) {
    const node = { name, l: null, r: null };
    if (!treeRoot) {
      treeRoot = node;
      treeSize++;
      return true;
    }
    let cur = treeRoot;
    while (true) {
      const cmp = name.localeCompare(cur.name, undefined, { sensitivity: 'base' });
      if (!cmp) return false;
      const side = cmp < 0 ? 'l' : 'r';
      if (!cur[side]) {
        cur[side] = node;
        treeSize++;
        return true;
      }
      cur = cur[side];
    }
  }

  function inOrder(node, depth = 0, out = []) {
    if (!node) return out;
    inOrder(node.l, depth + 1, out);
    node.depth = depth;
    out.push(node);
    inOrder(node.r, depth + 1, out);
    return out;
  }

  function drawTree() {
    const svg = $('#tree');
    if (!svg) return;
    const nodes = inOrder(treeRoot);
    const width = 420;

    if (!nodes.length) {
      svg.setAttribute('viewBox', `0 0 ${width} 120`);
      svg.innerHTML = '';
      return;
    }

    const maxDepth = nodes.reduce((m, n) => Math.max(m, n.depth || 0), 0);
    const height = Math.max(340, maxDepth * 62 + 100);

    nodes.forEach((node, idx) => {
      node.x = ((idx + 0.5) * width) / nodes.length;
      node.y = 42 + node.depth * 62;
    });

    let lines = '';
    let dots = '';
    nodes.forEach((node, idx) => {
      [node.l, node.r].forEach((child) => {
        if (child) {
          lines += `<line x1="${node.x}" y1="${node.y}" x2="${child.x}" y2="${child.y}"/>`;
        }
      });
      dots += `<g data-i="${idx}"><circle cx="${node.x}" cy="${node.y}" r="17"/><text x="${node.x}" y="${node.y + 33}">${escapeHtml(node.name)}</text></g>`;
    });

    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.innerHTML = lines + dots;
  }

  function resetTree() {
    treeRoot = null;
    treeSize = 0;
    stopWalk();
    ['Maya', 'Daniel', 'Sara', 'Bilal', 'Omar'].forEach(insertNode);
    drawTree();
  }

  const treeForm = $('#treeForm');
  if (treeForm) {
    treeForm.onsubmit = (e) => {
      e.preventDefault();
      const input = $('#nameInput');
      const name = (input?.value || '').trim();
      if (!/^\p{L}{1,7}$/u.test(name)) {
        toast('Enter 1 to 7 letters');
        return;
      }
      if (treeSize >= 11) {
        toast('The tree is full. Reset it to add more.');
        return;
      }
      if (!insertNode(name)) {
        toast('That name is already in the tree');
        return;
      }
      stopWalk();
      drawTree();
      if (input) input.value = '';
    };
  }

  const walkBtn = $('#walk');
  if (walkBtn) {
    walkBtn.onclick = () => {
      stopWalk();
      drawTree();
      const seen = [];
      const walkOut = $('#walkOut');
      inOrder(treeRoot).forEach((node, idx) => {
        walkTimers.push(
          window.setTimeout(() => {
            $(`#tree [data-i="${idx}"]`)?.classList.add('hit');
            seen.push(node.name);
            if (walkOut) walkOut.textContent = seen.join(', ');
          }, reduce ? 0 : idx * 450)
        );
      });
    };
  }

  const resetTreeBtn = $('#resetTree');
  if (resetTreeBtn) resetTreeBtn.onclick = resetTree;
  resetTree();

  return () => {
    clearBookingTimers();
    stopWalk();
  };
}