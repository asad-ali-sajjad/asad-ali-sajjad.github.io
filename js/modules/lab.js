import { $, $$, reduce, escapeHtml, toast } from '../utils/dom.js';

export function initLab() {
  // 1. Accessible Tablist
  const tabs = $$('[role="tab"]');
  function selectTab(selectedTab) {
    tabs.forEach((tab) => {
      const on = tab === selectedTab;
      tab.setAttribute('aria-selected', on);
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
      const next = tabs[(idx + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      selectTab(next);
      next.focus();
    };
  });

  // 2. Confidence Gate Simulation
  const classes = ['Healthy', 'Bacterial Spot', 'Early Blight', 'Late Blight', 'Not Leaf'];
  let chosenClass = classes[0];
  $('#classes').innerHTML = classes
    .map((cls, idx) => `<button class="chip" type="button" aria-pressed="${!idx}">${cls}</button>`)
    .join('');

  function updateGate() {
    const val = Number($('#conf').value);
    const passed = val >= 65;
    $('#confOut').textContent = `${val}%`;
    $('#verdict').textContent = passed ? chosenClass : 'Unrecognized';
    $('#fill').style.width = `${val}%`;
    $('#fill').style.background = passed ? '#0f9d70' : '#e94f35';
  }

  $('#classes').onclick = (e) => {
    if (!e.target.matches('button')) return;
    chosenClass = e.target.textContent;
    $$('#classes button').forEach((btn) =>
      btn.setAttribute('aria-pressed', btn === e.target)
    );
    updateGate();
  };
  $('#conf').oninput = updateGate;
  updateGate();

  // 3. PostgreSQL Booking Lock Simulation
  let bookingTimers = [];
  function resetSlot() {
    bookingTimers.forEach(clearTimeout);
    bookingTimers = [];
    $('#bookings').innerHTML = '<p>Open</p>';
    $('#log').textContent = 'Waiting for requests.';
    $('#race').disabled = false;
  }

  $('#race').onclick = () => {
    resetSlot();
    $('#race').disabled = true;
    $('#log').textContent = 'Request A and Request B sent at the same moment.';
    const locked = $('#lock').checked;
    const addBooking = (label, cls = '') =>
      $('#bookings').insertAdjacentHTML('beforeend', `<div class="booking ${cls}">${label}</div>`);
    const appendLog = (msg) =>
      $('#log').insertAdjacentHTML('beforeend', `<br>${msg}`);

    bookingTimers = [
      setTimeout(() => {
        $('#bookings').innerHTML = '';
        addBooking('Patient A: booked');
        appendLog('Request A: INSERT succeeded.');
      }, 500),
      setTimeout(() => {
        if (locked) {
          appendLog(
            'Request B: ERROR 23505, duplicate key value violates unique constraint "uniq_active_slot". Rolled back.'
          );
        } else {
          addBooking('Patient B: also booked', 'bad');
          appendLog('Request B: INSERT succeeded. The slot is now double-booked.');
        }
        $('#race').disabled = false;
      }, 1150)
    ];
  };

  $('#resetSlot').onclick = resetSlot;
  $('#lock').onchange = resetSlot;
  resetSlot();

  // 4. C++ Binary Search Tree Simulation
  let treeRoot = null;
  let treeSize = 0;
  let walkTimers = [];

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

  function stopWalk() {
    walkTimers.forEach(clearTimeout);
    walkTimers = [];
    $('#walkOut').textContent = 'Walk the tree to list names alphabetically.';
  }

  function drawTree() {
    const nodes = inOrder(treeRoot);
    const width = 420;
    const height = Math.max(340, Math.max(...nodes.map((n) => n.depth)) * 62 + 100);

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

    const svg = $('#tree');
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

  $('#treeForm').onsubmit = (e) => {
    e.preventDefault();
    const name = $('#nameInput').value.trim();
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
    $('#nameInput').value = '';
  };

  $('#walk').onclick = () => {
    stopWalk();
    drawTree();
    const seen = [];
    inOrder(treeRoot).forEach((node, idx) => {
      walkTimers.push(
        setTimeout(() => {
          $(`#tree [data-i="${idx}"]`)?.classList.add('hit');
          seen.push(node.name);
          $('#walkOut').textContent = seen.join(', ');
        }, reduce ? 0 : idx * 450)
      );
    });
  };

  $('#resetTree').onclick = resetTree;
  resetTree();
}