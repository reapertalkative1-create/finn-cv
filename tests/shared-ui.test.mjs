import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('Both editors load the shared picker exactly once before use', () => {
  for (const [page, consumer] of [['index.html', 'app.js'], ['admin.html', 'admin-edit.js']]) {
    const html = read('public/' + page);
    assert.equal((html.match(/js\/multiselect\.js/g) || []).length, 1);
    assert.ok(html.indexOf('js/multiselect.js') < html.indexOf('js/' + consumer));
    assert.match(read('public/js/' + consumer), /FinnieMultiselect\.create/);
  }
});

test('Shared picker preserves selection, removes duplicates and rejects unknown options', () => {
  const install = (window, document) => vm.runInNewContext(read('public/js/multiselect.js'), {window, document});
  class Element {
    constructor() {
      this.children = []; this.dataset = {}; this.attrs = {}; this.listeners = {};
      const classes = new Set();
      this.classList = { add: c => classes.add(c), contains: c => classes.has(c),
        toggle: (c, on) => on ? classes.add(c) : classes.delete(c) };
    }
    append(...children) { this.children.push(...children); }
    appendChild(child) { this.append(child); return child; }
    replaceChildren(...children) { this.children = children; }
    setAttribute(k, v) { this.attrs[k] = v; }
    addEventListener(k, fn) { this.listeners[k] = fn; }
    focus() {}
  }
  const window = {}, document = {createElement: () => new Element()};
  install(window, document);
  const host = new Element(), changes = [];
  let opened = 0;
  const picker = window.FinnieMultiselect.create(host, ['A', 'B'], v => changes.push(Array.from(v)), {
    toggleId: 'picker', panelId: 'options', chevron: '', onOpen: () => opened++
  });
  picker.value = ['B', 'B', 'invalid'];
  assert.deepEqual(Array.from(picker.value), ['B']);
  assert.deepEqual(changes.at(-1), ['B']);
  assert.equal(host.children[0].children[1].id, 'picker');
  host.children[0].listeners.click();
  assert.equal(opened, 1);
  assert.ok(host.classList.contains('open'));
  picker.close();
  assert.equal(host.classList.contains('open'), false);
  host.children[1].children[0].listeners.click();
  assert.deepEqual(Array.from(picker.value), ['B', 'A']);
});

test('Header keeps all 103 source assets, loads first-paint styles early and has a fallback', () => {
  const html = read('public/index.html');
  const css = read('public/assets/noel-header/integrate.css');
  const js = read('public/assets/noel-header/integrate.js');
  const manifest = JSON.parse(read('public/assets/noel-header/layers.json'));
  assert.equal(manifest.layers.length, 103);
  assert.equal(new Set(manifest.layers.map(l => l.file)).size, 103);
  for (const layer of manifest.layers) assert.match(read('public/assets/noel-header/' + layer.file), /<svg/);
  assert.equal((html.match(/assets\/noel-header\/integrate\.css/g) || []).length, 1);
  assert.ok(html.indexOf('assets/noel-header/integrate.css') < html.indexOf('assets/vendor/tailwind.js'));
  assert.match(css, /html\.nh103-boot/);
  assert.match(js, /boot\?\.expired/);
  assert.match(js, /status = 'fallback'/);
  for (const id of ['christmasMotionToggle', 'adminLink', 'logoutBtn']) assert.ok(html.includes('id="' + id + '"'));
});

async function simulateHeader(source, manifest, mode) {
  class Element {
    constructor() {
      this.children = []; this.attrs = {};
      this.style = {setProperty() {}};
      const classes = new Set();
      this.classList = {add: c => classes.add(c), contains: c => classes.has(c)};
    }
    setAttribute(k,v) { this.attrs[k] = v; }
    append(...nodes) { this.children.push(...nodes); }
    prepend(...nodes) { this.children.unshift(...nodes); }
  }
  const body = new Element(), header = new Element(), brand = new Element();
  header.querySelector = () => brand;
  let finished = 0, warned = 0, fetched = 0;
  const boot = {expired: false, finish() { finished++; }};
  if (mode !== 'default') body.classList.add('christmas-editor');
  const window = {FinnieHeaderBoot: boot, FinnieCVTheme: {active: mode === 'default' ? 'default' : 'christmas', ready: Promise.resolve()}};
  const document = {body, querySelector: () => header, createElementNS: () => new Element(), currentScript: {src:'https://example.test/assets/noel-header/integrate.js'}};
  const fetch = async () => { fetched++; return {ok: mode !== 'network-error', json: async () => manifest}; };
  class Image {
    set src(url) {
      if (mode === 'timeout') boot.expired = true;
      if (mode === 'image-error') this.onerror();
      else this.onload();
    }
  }
  class MutationObserver { observe() {} }
  const console = {warn() { warned++; }};
  // Only relative paths are used in the mocked artwork requests.
  class MockURL {
    constructor(path, base) {
      this.href = (typeof base === 'string' ? base : base.href).replace(/[^/]*$/, '') + path;
    }
  }
  const run = new Function('window','document','fetch','Image','MutationObserver','console','URL',source);
  run(window,document,fetch,Image,MutationObserver,console,MockURL);
  for (let i=0;i<12;i++) await Promise.resolve();
  return {ready:header.classList.contains('nh103-ready'),brand:brand.classList.contains('nh103-brand'),sceneCount:header.children[0]?.children.length||0,logoCount:brand.children[0]?.children.length||0,finished,warned,fetched};
}
test('Header mounts once, preserves controls, and avoids a late switch after the fallback deadline', async () => {
  const source = read('public/assets/noel-header/integrate.js');
  const manifest = JSON.parse(read('public/assets/noel-header/layers.json'));
  const loaded = await simulateHeader(source, manifest, 'success');
  assert.equal(loaded.ready, true);
  assert.equal(loaded.brand, true);
  assert.equal(loaded.sceneCount, 93);
  assert.equal(loaded.logoCount, 7);
  assert.equal(loaded.finished, 1);
  for (const mode of ['default', 'network-error', 'image-error']) {
    const fallback = await simulateHeader(source, manifest, mode);
    assert.equal(fallback.ready, false);
    assert.ok(fallback.finished > 0);
    if (mode === 'default') assert.equal(fallback.fetched, 0);
  }
  const timeout = await simulateHeader(source, manifest, 'timeout');
  assert.equal(timeout.ready, false);
});

test('Header first paint is compatible with Worker CSP and contains no legacy animated artwork', () => {
  const html = read('public/index.html');
  const worker = read('src/worker.mjs');
  const css = read('public/css/christmas-motion.css');
  assert.match(worker, /script-src 'self' 'unsafe-eval';/);
  assert.match(html, /<html[^>]*class="[^"]*\bnh103-boot\b/);
  assert.match(html, /<script src="assets\/noel-header\/boot\.js\?rev=[^"]+"><\/script>/);
  assert.ok(html.indexOf('assets/noel-header/boot.js') < html.indexOf('assets/vendor/tailwind.js'));
  assert.doesNotMatch(html, /<script>\s*[\s\S]*?FinnieHeaderBoot/);
  assert.doesNotMatch(html, /class="noel-header-art"|class="noel-brand-letter"/);
  assert.doesNotMatch(css, /\.noel-header-art|@keyframes nh-bell/);
});

test('External boot releases the initial placeholder on success or deadline', () => {
  const source = read('public/assets/noel-header/boot.js');
  for (const timeout of [false, true]) {
    const classes = new Set(['nh103-boot']);
    const window = {};
    let callback, cleared = false;
    vm.runInNewContext(source, {
      window, document: {documentElement: {classList: {remove: c => classes.delete(c)}}},
      setTimeout(fn, ms) { assert.equal(ms, 12000); callback = fn; return 1; },
      clearTimeout() { cleared = true; }
    });
    assert.equal(classes.has('nh103-boot'), true);
    if (timeout) callback(); else window.FinnieHeaderBoot.finish();
    assert.equal(classes.has('nh103-boot'), false);
    assert.equal(window.FinnieHeaderBoot.expired, timeout);
    assert.equal(cleared, true);
  }
});
