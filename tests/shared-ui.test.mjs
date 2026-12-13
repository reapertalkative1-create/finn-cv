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

test('Header is static HTML, has no asynchronous loader, and preserves all original layers', () => {
  const html = read('public/index.html');
  const css = read('public/assets/noel-header/integrate.css');
  const manifest = JSON.parse(read('public/assets/noel-header/layers.json'));
  const art = read('public/assets/noel-header/header-scene.html') + read('public/assets/noel-header/header-logo.html');
  assert.equal(manifest.layers.length, 103);
  assert.equal(new Set(manifest.layers.map(l => l.file)).size, 103);
  const shown = manifest.layers.filter((_, i) => i < 93 || i >= 96);
  assert.deepEqual([...art.matchAll(/data-layer="([^"]+)"/g)].map(m => m[1]), shown.map(l => l.name));
  for (const layer of manifest.layers) {
    const svg = read('public/assets/noel-header/' + layer.file);
    assert.match(svg, /<svg/);
    if (shown.includes(layer)) {
      const href = svg.match(/href="(data:image\/png;base64,[^"]+)"/)[1];
      assert.ok(art.includes('href="' + href + '" x="' + layer.x + '" y="' + layer.y + '" width="' + layer.w + '" height="' + layer.h + '"'), layer.file);
    }
  }
  assert.equal((art.match(/class="nh103-letter"/g) || []).length, 18);
  assert.doesNotMatch(html, /nh103-boot|noel-header\/(?:boot|integrate)\.js|noel-header-art/);
  assert.match(html, /<!--NH103_LOGO-->/);
  assert.match(html, /<!--NH103_SCENE-->/);
  assert.match(css, /\.nh103-animated \.nh103-letter/);
  for (const id of ['christmasMotionToggle', 'adminLink', 'logoutBtn']) assert.ok(html.includes('id="' + id + '"'));
});

test('Worker returns the final header in the first HTML response without a client loader', async () => {
  const {renderHeaderPage} = await import('../src/header-page.mjs');
  const requests = [];
  const assets = {async fetch(req) {
    requests.push(new URL(req.url).pathname);
    return new Response(read('public' + new URL(req.url).pathname));
  }};
  const html = read('public/index.html');
  const response = await renderHeaderPage(new Response(html, {headers: {'content-length': '1', 'etag': 'old'}}), assets, 'https://example.test/');
  const body = await response.text();
  assert.match(body, /<svg[^>]+class="nh103-logo"/);
  assert.match(body, /<svg[^>]+class="nh103-scene"/);
  assert.equal((body.match(/data-layer="/g) || []).length, 100);
  assert.doesNotMatch(body, /<!--NH103_|nh103-boot|noel-header\/(?:boot|integrate)\.js/);
  assert.equal(requests.length, 2);
  assert.equal(response.headers.get('content-length'), null);
  assert.equal(response.headers.get('etag'), null);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('Missing static artwork does not block the CV page or cause a delayed header swap', async () => {
  const {renderHeaderPage} = await import('../src/header-page.mjs');
  const response = await renderHeaderPage(new Response(read('public/index.html')), {fetch: async () => new Response('', {status:404})}, 'https://example.test/');
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /nh103-brand-fallback/);
  assert.doesNotMatch(html, /<!--NH103_|nh103-boot|noel-header\/(?:boot|integrate)\.js/);
});
