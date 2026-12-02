/* Test frontend behavior with a minimal DOM contract. No browser or network dependencies. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import console from 'node:console';
import process from 'node:process';
import vm from 'node:vm';

class Element {
  constructor(tag = 'div') {
    this.tag = tag;
    this.events = {};
    this.children = [];
    this.attributes = {};
    this.slots = {};
    this.dataset = {};
    this.value = '';
    this.open = false;
    this.style = {};
    const values = new Set();
    this.classList = { toggle: (name, on) => on ? values.add(name) : values.delete(name) };
  }
  addEventListener(event, handler) { (this.events[event] ||= []).push(handler); }
  async emit(event, data = {}) { for (const handler of this.events[event] || []) await handler(data); }
  append(...entries) {
    this.children.push(...entries.flatMap(el => el.tag === 'fragment' ? el.children : [el]));
    if (this.tag === 'select' && this.children.length) this.value ||= this.children[0].value;
  }
  replaceChildren(...entries) { this.children = []; this.append(...entries); }
  querySelector(selector) { return this.slots[selector] ?? null; }
  querySelectorAll(selector) { return this.slots[selector] ?? []; }
  setAttribute(name, value) { this.attributes[name] = value; }
  removeAttribute(name) { delete this.attributes[name]; }
  focus() { this.focused = true; }
  showModal() { this.open = true; }
  close() { this.open = false; }
}

const file = name => fs.readFileSync(fileURLToPath(new URL('../dist/assets/' + name, import.meta.url)), 'utf8');
const cache = new Map();
let timer;
let clipboard;

function mount(current) {
  const search = new Element('dialog');
  const viewer = new Element('dialog');
  search.slots['[data-close]'] = new Element('button');
  viewer.slots['[data-close]'] = new Element('button');
  const query = new Element('input');
  const results = new Element();
  const zoom = new Element('a');
  zoom.href = 'assets/figures/03-packet.svg';
  zoom.slots.img = { alt: 'ARP 报文' };
  const zoomImage = new Element('img');
  const complete = current ? new Element('button') : null;
  if (complete) complete.dataset.complete = current;
  const resume = new Element('a');
  const count = new Element();
  const select = new Element('select');
  const play = new Element('button');
  const next = new Element('button');
  const prev = new Element('button');
  const pause = new Element('button');
  const reset = new Element('button');
  for (const [action,el] of Object.entries({play,next,prev,pause,reset})) el.dataset.demoAction = action;
  const state = new Element();
  const track = new Element();
  const panel = new Element();
  panel.dataset.data = JSON.stringify({
    variants: [
      { label:'普通条件', steps:[['R1','发送','请求'],['R2','接收','应答'],['R1','可达','安装']] },
      { label:'故障', steps:[['R1','等待','无响应'],['R1','超时','检查']] }
    ]
  });
  panel.slots = { select, '.demo-state':state, '.demo-track':track, output:new Element(), '[data-demo-action]':[play,next,prev,pause,reset] };
  const copy = new Element('button');
  copy.parentElement = new Element();
  copy.parentElement.slots.code = { textContent: 'display ip routing-table' };
  const doc = new Element();
  doc.body = new Element('body');
  doc.body.dataset.root = current ? '../' : '';
  doc.createElement = tag => new Element(tag);
  doc.createDocumentFragment = () => new Element('fragment');
  doc.slots = {
    '#search-dialog':search, '#search-input':query, '#search-results':results,
    '[data-search-open]':new Element('button'), '#figure-dialog':viewer, '#zoom-img':zoomImage,
    '#figure-title':new Element(), '[data-complete]':complete, '#continue':resume
  };
  const lists = {
    '[data-complete]':complete ? [complete] : [],
    '[data-progress-count]':[count], '[data-zoom]':[zoom], dialog:[search,viewer],
    '[data-copy]':[copy], '[data-demo]':[panel]
  };
  doc.querySelectorAll = selector => lists[selector] || [];
  const win = new Element();
  const storage = {
    getItem: key => cache.get(key),
    setItem: (key,value) => cache.set(key,value)
  };
  const vmContext = vm.createContext({
    window:win, document:doc, localStorage:storage, HTMLElement:Element,
    navigator:{ clipboard:{ writeText: async text => { clipboard = text; } } },
    setInterval: fn => { timer=fn;return 1; }, clearInterval: () => { timer=null; },
    setTimeout: () => 1, clearTimeout: () => {}, matchMedia: () => ({ matches:false })
  });
  vm.runInContext(file('search-index.js'),vmContext);
  vm.runInContext(file('site.js'),vmContext);
  return { search, query, results, zoom, zoomImage, viewer, complete, resume, count, select, state, track, play, next, prev, pause, reset, copy, win };
}

async function test() {
  const lesson = mount('03');
  assert.equal(lesson.complete.attributes['aria-pressed'],'false');
  await lesson.complete.emit('click');
  assert.equal(lesson.complete.attributes['aria-pressed'],'true');
  const home = mount(null);
  assert.equal(home.count.textContent,1);
  assert.equal(home.resume.href,'lessons/03.html');
  await home.win.emit('keydown',{ key:'/', preventDefault() {} });
  assert.equal(home.search.open,true);
  home.query.value = 'Segments Left';
  await home.query.emit('input');
  assert(home.results.children.some(a => a.href === 'lessons/35.html'));
  home.query.value = 'nothingfound-9zhm49';
  await home.query.emit('input');
  assert.equal(home.results.children.length,1);
  await lesson.zoom.emit('click',{ preventDefault() {} });
  assert(lesson.viewer.open && lesson.zoomImage.src.endsWith('03-packet.svg'));
  await lesson.copy.emit('click');
  assert.equal(clipboard,'display ip routing-table');
  assert.equal(lesson.copy.textContent,'已复制');
  assert(lesson.prev.disabled);
  await lesson.next.emit('click');
  assert.match(lesson.state.children[0].textContent,/R2/);
  await lesson.play.emit('click');
  timer();
  assert(lesson.next.disabled);
  assert.equal(timer,null);
  await lesson.reset.emit('click');
  assert.match(lesson.state.children[0].textContent,/发送/);
  await lesson.play.emit('click');
  await lesson.pause.emit('click');
  assert.equal(timer,null);
  lesson.select.value='1';
  await lesson.select.emit('change');
  assert.match(lesson.state.children[0].textContent,/等待/);
  await lesson.complete.emit('click');
  assert.equal(mount(null).count.textContent,0);
  console.log('PASS · search, progress save and undo, diagram dialog, copy, scenario change, next/play/pause/reset');
}
test().catch(error => { console.error(error);process.exitCode=1; });
