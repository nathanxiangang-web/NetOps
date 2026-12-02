/* global document, window, localStorage, HTMLElement, navigator, clearTimeout, setTimeout, clearInterval, setInterval, matchMedia, IntersectionObserver */
'use strict';

const root = document.body.dataset.root;
const lessons = window.COURSE_SEARCH || [];
const storageKey = 'network-architect-progress-v2';

function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
    return {
      completed: Array.isArray(saved.completed) ? saved.completed.filter(id => lessons.some(lesson => lesson.id === id)) : [],
      last: saved.last
    };
  } catch {
    return { completed: [], last: null };
  }
}

let progress = readProgress();

function saveProgress() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    // Keep the current page's actions usable if local storage is disabled.
  }
}

function updateProgress() {
  const complete = new Set(progress.completed);
  document.querySelectorAll('[data-complete]').forEach(button => {
    const done = complete.has(button.dataset.complete);
    button.textContent = done ? '已完成 · 可撤销' : '标记完成';
    button.setAttribute('aria-pressed', String(done));
  });
  document.querySelectorAll('[data-done]').forEach(tag => {
    tag.textContent = complete.has(tag.dataset.done) ? '已完成' : '';
  });
  document.querySelectorAll('[data-progress-count]').forEach(count => { count.textContent = complete.size; });
  document.querySelectorAll('[data-progress]').forEach(bar => { bar.value = complete.size; });
  const resume = document.querySelector('#continue');
  const next = lessons.find(lesson => !complete.has(lesson.id));
  if (resume) resume.href = root + 'lessons/' + (progress.last || next?.id || '01') + '.html';
}

const complete = document.querySelector('[data-complete]');
if (complete) {
  progress.last = complete.dataset.complete;
  saveProgress();
  complete.addEventListener('click', () => {
    progress = readProgress();
    const id = complete.dataset.complete;
    progress.completed = progress.completed.includes(id)
      ? progress.completed.filter(value => value !== id)
      : [...progress.completed, id];
    progress.last = id;
    saveProgress();
    updateProgress();
  });
}
updateProgress();
window.addEventListener('storage', event => {
  if (event.key === storageKey) {
    progress = readProgress();
    updateProgress();
  }
});

const search = document.querySelector('#search-dialog');
const query = document.querySelector('#search-input');
const results = document.querySelector('#search-results');
const searchOpen = document.querySelector('[data-search-open]');

function node(tag, value, css = '') {
  const item = document.createElement(tag);
  item.textContent = value;
  if (css) item.className = css;
  return item;
}

function searchResults() {
  const terms = query.value.trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean);
  const ranked = lessons.map(lesson => {
    const title = (lesson.id + ' ' + lesson.title + ' ' + lesson.keywords).toLocaleLowerCase();
    const full = title + ' ' + lesson.brief.toLocaleLowerCase() + ' ' + lesson.full.toLocaleLowerCase();
    return { lesson, title, full, score: terms.reduce((sum, word) => sum + (title.includes(word) ? 4 : full.includes(word) ? 1 : 0), 0) };
  }).filter(entry => terms.every(word => entry.full.includes(word))).sort((a,b) => b.score - a.score);
  results.replaceChildren();
  if (!ranked.length) {
    results.append(node('p', '没有找到课程。可尝试较短的技术词或课号。'));
    return;
  }
  results.append(node('p', terms.length ? '找到 ' + ranked.length + ' 节课' : '全部 50 节课', 'muted'));
  const list = document.createDocumentFragment();
  for (const {lesson} of ranked) {
    const a = node('a', '第 ' + lesson.id + ' 课 · ' + lesson.title, 'search-result');
    a.href = root + 'lessons/' + lesson.id + '.html';
    a.append(node('small', lesson.keywords));
    list.append(a);
  }
  results.append(list);
}

function openSearch() {
  if (search.open) return;
  search.showModal();
  searchResults();
  query.focus();
}

searchOpen.addEventListener('click', openSearch);
query.addEventListener('input', searchResults);
window.addEventListener('keydown', event => {
  const typing = event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [contenteditable]');
  if (event.key === '/' && !typing && !document.querySelector('dialog[open]')) {
    event.preventDefault();
    openSearch();
  }
});

const figureDialog = document.querySelector('#figure-dialog');
const zoomImage = document.querySelector('#zoom-img');
for (const link of document.querySelectorAll('[data-zoom]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const desc = link.querySelector('img').alt;
    zoomImage.src = link.href;
    zoomImage.alt = desc;
    document.querySelector('#figure-title').textContent = desc;
    figureDialog.showModal();
  });
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}
figureDialog.addEventListener('close', () => zoomImage.removeAttribute('src'));

function legacyCopy(source) {
  const field = document.createElement('textarea');
  field.value = source;
  field.style.position = 'fixed';
  field.style.left = '-9000px';
  field.setAttribute('readonly', '');
  document.body.append(field);
  field.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } finally {
    field.remove();
  }
  return copied;
}

for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    const text = button.parentElement.querySelector('code').textContent;
    let copied = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        // Desktop file URLs may use the selection-based fallback.
      }
    }
    if (!copied) copied = legacyCopy(text);
    button.focus();
    button.textContent = copied ? '已复制' : '请选择文字复制';
    clearTimeout(button.statusTimer);
    button.statusTimer = setTimeout(() => { button.textContent = '复制'; }, 1800);
  });
}

function createDemo(demo) {
  const model = JSON.parse(demo.dataset.data);
  const select = demo.querySelector('select');
  const track = demo.querySelector('.demo-track');
  const state = demo.querySelector('.demo-state');
  const indicator = demo.querySelector('output');
  const buttons = Object.fromEntries([...demo.querySelectorAll('[data-demo-action]')].map(button => [button.dataset.demoAction, button]));
  let index = 0;
  let timer = null;

  const steps = () => model.variants[Number(select.value)].steps;

  function pause() {
    if (timer !== null) clearInterval(timer);
    timer = null;
  }

  function display() {
    const all = steps();
    const [actor,label,cause] = all[index];
    const items = [...track.children];
    items.forEach((button, i) => {
      button.classList.toggle('visited', i < index);
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    state.replaceChildren(node('strong', actor + ' · ' + label), node('p', cause));
    indicator.value = '步骤 ' + (index + 1) + ' / ' + all.length;
    buttons.prev.disabled = index === 0;
    buttons.next.disabled = index === all.length - 1;
    buttons.play.disabled = timer !== null;
    buttons.pause.disabled = timer === null;
  }

  function go(target) {
    index = Math.max(0, Math.min(target, steps().length - 1));
    if (index === steps().length - 1) pause();
    display();
  }

  function renderVariant() {
    pause();
    index = 0;
    track.replaceChildren(...steps().map(([actor], i) => {
      const btn = node('button', String(i + 1) + ' ' + actor);
      btn.type = 'button';
      btn.addEventListener('click', () => { pause(); go(i); });
      return btn;
    }));
    display();
  }

  model.variants.forEach((variant, i) => {
    const option = node('option', variant.label);
    option.value = String(i);
    select.append(option);
  });
  select.addEventListener('change', renderVariant);
  buttons.prev.addEventListener('click', () => { pause(); go(index - 1); });
  buttons.next.addEventListener('click', () => { pause(); go(index + 1); });
  buttons.play.addEventListener('click', () => {
    if (index === steps().length - 1) index = 0;
    timer = setInterval(() => go(index + 1), 1550);
    display();
  });
  buttons.pause.addEventListener('click', () => { pause(); display(); });
  buttons.reset.addEventListener('click', () => { pause(); go(0); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && timer !== null) { pause(); display(); }
  });
  renderVariant();
}

for (const panel of document.querySelectorAll('[data-demo]')) createDemo(panel);

const sidebar = document.querySelector('.sidebar-outer');
if (sidebar && matchMedia('(max-width: 740px)').matches) sidebar.open = false;
if ('IntersectionObserver' in window) {
  const anchors = [...document.querySelectorAll('.lesson-toc nav a')];
  const watch = new IntersectionObserver(entries => {
    const visible = entries.find(entry => entry.isIntersecting);
    if (visible) {
      for (const a of anchors) a.classList.toggle('active', a.hash === '#' + visible.target.id);
    }
  }, { rootMargin: '-15% 0px -72% 0px' });
  for (const a of anchors) {
    const heading = document.querySelector(a.hash);
    if (heading) watch.observe(heading);
  }
}
