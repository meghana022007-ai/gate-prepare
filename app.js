'use strict';

const weeks = window.PLAN;
const phases = ['Foundation', 'Core CS', 'Syllabus', 'Exam ready'];
const milestones = [
  ['January – mid-April', 'C, DS, Discrete Math, Algorithms, TOC'],
  ['Mid-April – mid-July', 'Compiler, OS, DBMS and college buffer'],
  ['Mid-July – late October', 'Digital Logic, COA, Networks, first revision'],
  ['Late October – February', 'Revision, mock tests and final recall'],
];

// Preserved storage key & schema so app updates never erase student progress.
const KEY = 'gevora-weekly-planner-v1';

function read() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

const saved = read();
const state = {
  done: saved.done && typeof saved.done === 'object' && !Array.isArray(saved.done) ? saved.done : {},
  minutes: saved.minutes === 120 ? 120 : 90,
};
const $ = (id) => document.getElementById(id);

function currentWeek() {
  const d = new Date();
  const iso = [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
  return (
    weeks.find((w) => w.start <= iso && iso <= w.end) ||
    (iso < weeks[0].start ? weeks[0] : weeks[weeks.length - 1])
  ).id;
}

let selected =
  Number.isInteger(saved.selected) && saved.selected >= 1 && saved.selected <= weeks.length
    ? saved.selected
    : currentWeek();
let activePhase = weeks[selected - 1].phase;
let incompleteOnly = false;
let query = '';

function persist() {
  try {
    // Merge with latest stored object so any future/extra keys remain intact.
    const latest = read();
    localStorage.setItem(KEY, JSON.stringify({ ...latest, ...state, selected }));
  } catch {
    toast('Browser storage unavailable. Progress may not be saved.');
  }
}

function count(id) {
  return ['core', 'math', 'test'].filter((t) => state.done[id]?.[t] === true).length;
}

function clean(s) {
  return String(s).replace(
    /[&<>"']/g,
    (v) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[v])
  );
}

function format(date) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date + 'T00:00:00Z'));
}

function dates(w) {
  return format(w.start) + ' – ' + format(w.end);
}

function showWeek(id, { scroll = false, phase = true } = {}) {
  selected = Math.max(1, Math.min(weeks.length, id));
  if (phase) activePhase = weeks[selected - 1].phase;
  persist();
  render();
  if (scroll) $('active-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function updateDone(id, key, checked) {
  const old = state.done[id];
  state.done[id] = { ...(typeof old === 'object' && old ? old : {}), [key]: checked };
  persist();
  renderProgress();
  renderWeekStatus();
  renderList();
  renderMilestones();
}

function renderProgress() {
  const doneWeeks = weeks.filter((w) => count(w.id) === 3).length;
  const countTasks = weeks.reduce((n, w) => n + count(w.id), 0);
  const percent = Math.round((countTasks / (weeks.length * 3)) * 100);
  $('progressPercent').textContent = percent + '%';
  $('progressText').textContent =
    doneWeeks + ' of ' + weeks.length + ' weeks complete · ' + countTasks + ' of ' + weeks.length * 3 + ' goals complete';
  $('planProgress').textContent =
    percent === 100 ? 'Your roadmap is complete.' : percent > 0 ? 'Keep showing up.' : 'Start with one week.';
  $('progressFill').style.width = percent + '%';
  $('progressRing').style.background = 'conic-gradient(#fff ' + percent + '%, #ffffff30 ' + percent + '%)';
}

function renderWeekStatus() {
  const n = count(selected);
  $('weekCount').textContent = n + ' of 3 goals complete';
  $('weekPercent').textContent = Math.round((n / 3) * 100) + '%';
  $('weekFill').style.width = (n / 3) * 100 + '%';
  $('completeWeek').disabled = n === 3;
  $('completeWeek').textContent = n === 3 ? 'Week complete ✓' : 'Complete week';
  $('clearWeek').disabled = n === 0;
  document.querySelectorAll('.task').forEach((label) => {
    const input = label.querySelector('input');
    label.classList.toggle('checked', input.checked);
  });
}

function renderWeek() {
  const w = weeks[selected - 1];
  const test =
    w.subject === 'College exam buffer'
      ? 'Rest, revise only if feasible, and make a catch-up plan.'
      : w.subject.includes('mock') || w.subject === 'Mock cycle' || w.subject === 'Mock preparation'
        ? 'Review the mock or timed set, reattempt errors, and record weak topics.'
        : 'Take a weekly test, solve relevant PYQs and record mistakes.';
  $('weekContext').innerHTML =
    '<span class="week-label">Week ' + w.id + ' of ' + weeks.length + ' · ' + phases[w.phase] + '</span>';
  $('activeTitle').textContent = w.subject;
  $('activeDates').textContent = dates(w);
  $('prevWeek').disabled = selected === 1;
  $('nextWeek').disabled = selected === weeks.length;
  const tasks = [
    ['core', 'MON–FRI', 'Core study', w.focus],
    ['math', 'SATURDAY', 'Engineering Mathematics', w.math],
    ['test', 'SUNDAY', 'Test & review', test],
  ];
  $('tasks').innerHTML = tasks
    .map(
      ([key, when, title, desc]) =>
        '<label class="task"><input type="checkbox" data-task="' +
        key +
        '" ' +
        (state.done[w.id]?.[key] === true ? 'checked' : '') +
        '><div><small>' +
        when +
        '</small><span class="task-title">' +
        title +
        '</span><p>' +
        clean(desc) +
        '</p></div></label>'
    )
    .join('');
  $('tasks')
    .querySelectorAll('input')
    .forEach((input) => input.addEventListener('change', () => updateDone(w.id, input.dataset.task, input.checked)));
  renderWeekStatus();
}

function renderTabs() {
  const items = [[-1, 'All weeks'], ...phases.map((p, i) => [i, p])];
  $('phaseTabs').innerHTML = items
    .map(
      ([id, name]) =>
        '<button type="button" class="tab" data-phase="' +
        id +
        '" aria-pressed="' +
        (id === activePhase) +
        '">' +
        name +
        '</button>'
    )
    .join('');
  $('phaseTabs')
    .querySelectorAll('button')
    .forEach((btn) =>
      btn.addEventListener('click', () => {
        activePhase = +btn.dataset.phase;
        renderTabs();
        renderList();
      })
    );
}

function renderList() {
  const matching = weeks.filter(
    (w) =>
      (query || activePhase === -1 || w.phase === activePhase) &&
      (!query || [w.subject, w.focus, w.math, dates(w), 'week ' + w.id].join(' ').toLowerCase().includes(query)) &&
      (!incompleteOnly || count(w.id) !== 3)
  );
  $('weekList').innerHTML = matching
    .map((w) => {
      const n = count(w.id);
      return (
        '<button type="button" class="week-card ' +
        (selected === w.id ? 'selected ' : '') +
        (n === 3 ? 'done' : '') +
        '" data-week="' +
        w.id +
        '" ' +
        (selected === w.id ? 'aria-current="true"' : '') +
        '><span class="week-num">' +
        (n === 3 ? '✓' : 'W' + String(w.id).padStart(2, '0')) +
        '</span><span><span class="week-name">' +
        clean(w.subject) +
        '</span><span class="week-date">' +
        dates(w) +
        '</span></span><span class="status">' +
        (n === 3 ? 'Done' : n + '/3') +
        '</span></button>'
      );
    })
    .join('');
  $('empty').hidden = matching.length > 0;
  $('weekList')
    .querySelectorAll('button')
    .forEach((btn) =>
      btn.addEventListener('click', () => showWeek(+btn.dataset.week, { scroll: true, phase: false }))
    );
}

function renderRoutine() {
  const min = state.minutes;
  const parts = min === 90 ? [40, 30, 10, 10] : [50, 40, 15, 15];
  const labels = ['Learn concepts', 'Practice / PYQs', 'Recall & revise', 'Aptitude / notes'];
  $('routineList').innerHTML = parts
    .map(
      (n, i) =>
        '<div class="routine-row"><div class="routine-label"><span>' +
        labels[i] +
        '</span><span>' +
        n +
        ' min</span></div><div class="track"><span style="width:' +
        (n / min) * 100 +
        '%;background:' +
        ['#3542D6', '#16836d', '#d59b43', '#7790a8'][i] +
        '"></span></div></div>'
    )
    .join('');
  $('totalMinutes').textContent = min + ' min';
  document.querySelectorAll('[data-min]').forEach((b) => {
    b.classList.toggle('active', +b.dataset.min === min);
    b.setAttribute('aria-pressed', String(+b.dataset.min === min));
  });
}

function renderMilestones() {
  $('milestones').innerHTML = milestones
    .map(([label, desc], i) => {
      const group = weeks.filter((w) => w.phase === i);
      const done = group.filter((w) => count(w.id) === 3).length;
      return (
        '<div class="milestone ' +
        (done === group.length ? 'complete' : '') +
        '"><span class="phase-icon">' +
        (done === group.length ? '✓' : i + 1) +
        '</span><div><strong>' +
        label +
        '</strong><p>' +
        desc +
        '</p><p>' +
        done +
        ' / ' +
        group.length +
        ' weeks</p></div></div>'
      );
    })
    .join('');
}

let timer;
function toast(msg) {
  $('toast').textContent = msg;
  $('toast').classList.add('visible');
  clearTimeout(timer);
  timer = setTimeout(() => $('toast').classList.remove('visible'), 2500);
}

function render() {
  renderProgress();
  renderWeek();
  renderTabs();
  renderList();
  renderRoutine();
  renderMilestones();
}

// Planner interactions
$('prevWeek').addEventListener('click', () => showWeek(selected - 1));
$('nextWeek').addEventListener('click', () => showWeek(selected + 1));
$('jump').addEventListener('click', () => {
  query = '';
  $('search').value = '';
  incompleteOnly = false;
  $('toggleIncomplete').setAttribute('aria-pressed', 'false');
  showWeek(currentWeek(), { scroll: true });
});
$('completeWeek').addEventListener('click', () => {
  state.done[selected] = { core: true, math: true, test: true };
  persist();
  render();
  toast('Week ' + selected + ' completed!');
});
$('clearWeek').addEventListener('click', () => {
  delete state.done[selected];
  persist();
  render();
  toast('Week ' + selected + ' reset.');
});
$('toggleIncomplete').addEventListener('click', () => {
  incompleteOnly = !incompleteOnly;
  $('toggleIncomplete').setAttribute('aria-pressed', String(incompleteOnly));
  renderList();
});
$('search').addEventListener('input', (e) => {
  query = e.target.value.trim().toLowerCase();
  renderList();
});
document.querySelectorAll('[data-min]').forEach((b) =>
  b.addEventListener('click', () => {
    state.minutes = +b.dataset.min;
    persist();
    renderRoutine();
  })
);

// Mobile bottom navigation active highlight
const bottomLinks = Array.from(document.querySelectorAll('.bottom-link'));
function setActiveNav(sectionId) {
  bottomLinks.forEach((link) => {
    link.classList.toggle('active', link.dataset.section === sectionId);
  });
}
bottomLinks.forEach((link) => {
  link.addEventListener('click', () => setActiveNav(link.dataset.section));
});
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveNav(visible.target.id);
    },
    { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.4] }
  );
  ['active-panel', 'roadmap', 'routine'].forEach((id) => {
    const el = $(id);
    if (el) observer.observe(el);
  });
}

// Offline status indicator
function updateOnlineStatus(notify = false) {
  const online = navigator.onLine;
  $('offlineBanner').hidden = online;
  if (notify) {
    toast(online ? 'Back online.' : "You're offline. Everything still works.");
  }
}
window.addEventListener('online', () => {
  updateOnlineStatus(true);
  if (swRegistration) swRegistration.update().catch(() => {});
});
window.addEventListener('offline', () => updateOnlineStatus(true));
updateOnlineStatus(false);

// PWA Install App button & iOS instructions modal
let deferredPrompt = null;
const installBtn = $('installApp');
const installModal = $('installModal');
const installModalBody = $('installModalBody');
const closeInstallBtn = $('closeInstallModal');
const doneInstallBtn = $('installModalDone');
let lastFocusedBeforeModal = null;

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.navigator.standalone === true ||
    document.referrer.startsWith('android-app://')
  );
}

function isIOS() {
  const ua = window.navigator.userAgent || '';
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
  );
}

function isSafari() {
  const ua = window.navigator.userAgent || '';
  return /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
}

function updateInstallVisibility() {
  installBtn.hidden = isStandalone();
}

function buildInstallInstructions() {
  if (isIOS()) {
    const browserTip = isSafari()
      ? 'Works offline right after you add it to your Home Screen.'
      : 'If you are in Chrome or another browser on iPhone, open this page in Safari first to install it.';
    return (
      '<div class="install-path" aria-label="Safari, then Share, then Add to Home Screen">' +
      '<span>Safari</span><span aria-hidden="true">→</span><span>Share</span><span aria-hidden="true">→</span><span>Add to Home Screen</span>' +
      '</div>' +
      '<ol class="install-steps">' +
      '<li class="install-step"><span class="step-badge">1</span><span class="step-text">Open this page in <strong>Safari</strong>.</span></li>' +
      '<li class="install-step"><span class="step-badge">2</span><span class="step-text">Tap the <strong>Share</strong> button in the browser toolbar.</span>' +
      '<span class="step-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"></path><path d="m8 7 4-4 4 4"></path><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"></path></svg></span></li>' +
      '<li class="install-step"><span class="step-badge">3</span><span class="step-text">Scroll down and tap <strong>Add to Home Screen</strong>, then confirm <strong>Add</strong>.</span>' +
      '<span class="step-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"></rect><path d="M12 8v8M8 12h8"></path></svg></span></li>' +
      '</ol>' +
      '<p class="modal-note">' +
      browserTip +
      '</p>'
    );
  }

  return (
    '<ol class="install-steps">' +
    '<li class="install-step"><span class="step-badge">1</span><span class="step-text">Open your browser menu (<strong>⋮</strong> on Android Chrome or <strong>⋯</strong> on Edge).</span></li>' +
    '<li class="install-step"><span class="step-badge">2</span><span class="step-text">Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span></li>' +
    '<li class="install-step"><span class="step-badge">3</span><span class="step-text">Confirm to launch <strong>Gevora Study Planner</strong> full-screen and offline.</span></li>' +
    '</ol>' +
    '<p class="modal-note">Your existing progress and study duration are preserved automatically.</p>'
  );
}

function openInstallModal() {
  lastFocusedBeforeModal = document.activeElement;
  installModalBody.innerHTML = buildInstallInstructions();
  installModal.hidden = false;
  closeInstallBtn.focus();
}

function closeInstallModal() {
  if (installModal.hidden) return;
  installModal.hidden = true;
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus();
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  updateInstallVisibility();
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  installBtn.hidden = true;
  closeInstallModal();
  toast('Gevora Study Planner installed!');
});

installBtn.addEventListener('click', async () => {
  if (isStandalone()) {
    installBtn.hidden = true;
    return;
  }

  if (deferredPrompt) {
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        installBtn.hidden = true;
        toast('Installing Gevora Study Planner…');
      }
    } catch {
      openInstallModal();
    }
    return;
  }

  openInstallModal();
});

closeInstallBtn.addEventListener('click', closeInstallModal);
doneInstallBtn.addEventListener('click', closeInstallModal);
installModal.addEventListener('click', (e) => {
  if (e.target === installModal) closeInstallModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !installModal.hidden) closeInstallModal();
});

const standaloneMedia = window.matchMedia('(display-mode: standalone)');
if (typeof standaloneMedia.addEventListener === 'function') {
  standaloneMedia.addEventListener('change', updateInstallVisibility);
} else if (typeof standaloneMedia.addListener === 'function') {
  standaloneMedia.addListener(updateInstallVisibility);
}
updateInstallVisibility();

// Request persistent storage so mobile browsers avoid evicting offline cache/progress
if (navigator.storage && typeof navigator.storage.persist === 'function') {
  navigator.storage.persist().catch(() => {});
}

// Service worker registration (relative path & scope for GitHub Pages subdirectories and Render)
let swRegistration = null;
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((reg) => {
        swRegistration = reg;
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller && hadController) {
              toast('Planner updated for offline use.');
            }
          });
        });
      })
      .catch(() => {
        // Silently ignore registration errors (e.g., file:// preview)
      });
  });
}

render();
