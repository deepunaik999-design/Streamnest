/* ============================================================
 * FlexBoard — push-up tracker
 * Lightweight client-side state, persists to localStorage.
 * ============================================================ */

(function () {
  'use strict';

  // ------- Config -------
  const ZONES = {
    chest:     { label: 'Chest',     color: 'red'    },
    shoulders: { label: 'Shoulders', color: 'blue'   },
    back:      { label: 'Back',      color: 'yellow' },
    triceps:   { label: 'Triceps',   color: 'green'  },
  };
  const STORAGE_KEY = 'flexboard.sets.v1';

  // ------- State -------
  let activeZone = 'chest';
  let reps = 0;
  /** @type {{id:number, zone:string, reps:number, ts:number}[]} */
  let sets = loadSets();

  // ------- Elements -------
  const zoneButtons = document.querySelectorAll('.zone');
  const repCountEl  = document.getElementById('repCount');
  const counterEl   = document.querySelector('.counter');
  const incBtn      = document.getElementById('incBtn');
  const decBtn      = document.getElementById('decBtn');
  const resetBtn    = document.getElementById('resetBtn');
  const logBtn      = document.getElementById('logBtn');
  const clearBtn    = document.getElementById('clearBtn');
  const logList     = document.getElementById('logList');
  const totalRepsEl = document.getElementById('totalReps');
  const totalSetsEl = document.getElementById('totalSets');

  if (!repCountEl) return; // tracker not on page

  // ------- Storage -------
  function loadSets() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }
  function saveSets() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(sets)); }
    catch (_) { /* ignore quota */ }
  }

  // ------- Rendering -------
  function setActiveZone(zone) {
    if (!ZONES[zone]) return;
    activeZone = zone;
    zoneButtons.forEach(btn => {
      const isActive = btn.dataset.zone === zone;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    // update counter color
    counterEl.classList.remove(
      'is-active-red', 'is-active-blue', 'is-active-yellow', 'is-active-green'
    );
    counterEl.classList.add('is-active-' + ZONES[zone].color);
  }

  function renderReps() {
    repCountEl.textContent = String(reps);
  }

  function bump(el) {
    el.classList.remove('bump');
    // force reflow so animation can replay
    void el.offsetWidth;
    el.classList.add('bump');
  }

  function formatTime(ts) {
    const d = new Date(ts);
    const h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hh = ((h + 11) % 12) + 1;
    return `${hh}:${m} ${ampm}`;
  }

  function renderLog() {
    // Filter to today's sets only
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todays = sets.filter(s => s.ts >= startOfDay.getTime());

    logList.innerHTML = '';
    if (todays.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'log__empty';
      empty.innerHTML = 'No sets logged yet. Press <strong>+1 Rep</strong> to start.';
      logList.appendChild(empty);
    } else {
      // Newest first
      [...todays].reverse().forEach(s => {
        const zone = ZONES[s.zone] || { label: s.zone, color: 'red' };
        const li = document.createElement('li');
        li.className = 'log__item';
        li.innerHTML = `
          <span class="pill pill--${zone.color}">${zone.label}</span>
          <span class="reps">${s.reps} reps</span>
          <span class="time">${formatTime(s.ts)}</span>
        `;
        logList.appendChild(li);
      });
    }

    const totalReps = todays.reduce((sum, s) => sum + s.reps, 0);
    totalRepsEl.textContent = String(totalReps);
    totalSetsEl.textContent = String(todays.length);
  }

  // ------- Actions -------
  function increment() {
    reps += 1;
    renderReps();
    bump(repCountEl);
  }
  function decrement() {
    if (reps > 0) {
      reps -= 1;
      renderReps();
    }
  }
  function reset() {
    reps = 0;
    renderReps();
  }
  function logSet() {
    if (reps <= 0) {
      // Gentle nudge for empty log
      bump(repCountEl);
      return;
    }
    sets.push({
      id: Date.now(),
      zone: activeZone,
      reps,
      ts: Date.now(),
    });
    saveSets();
    renderLog();
    reset();
  }
  function clearLog() {
    if (sets.length === 0) return;
    if (!confirm('Clear all logged sets?')) return;
    sets = [];
    saveSets();
    renderLog();
  }

  // ------- Wire up -------
  zoneButtons.forEach(btn => {
    btn.addEventListener('click', () => setActiveZone(btn.dataset.zone));
  });
  incBtn.addEventListener('click', increment);
  decBtn.addEventListener('click', decrement);
  resetBtn.addEventListener('click', reset);
  logBtn.addEventListener('click', logSet);
  clearBtn.addEventListener('click', clearLog);

  // Keyboard shortcuts when tracker section is in view
  document.addEventListener('keydown', (e) => {
    // ignore typing in inputs
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.key === ' ' || e.key === 'Enter' || e.key === '+') {
      // Only if tracker is visible
      const tracker = document.getElementById('tracker');
      if (!tracker) return;
      const rect = tracker.getBoundingClientRect();
      const inView = rect.top < window.innerHeight && rect.bottom > 0;
      if (!inView) return;
      e.preventDefault();
      if (e.key === 'Enter' && e.shiftKey) logSet();
      else increment();
    } else if (e.key === '-') {
      decrement();
    }
  });

  // ------- Init -------
  setActiveZone(activeZone);
  renderReps();
  renderLog();
})();
