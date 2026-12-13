/* Original 103-layer Christmas header. Keeps real controls and a plain, non-animated fallback. */
(function () {
  'use strict';

  const WIDTH = 2560;
  const HEIGHT = 139;
  const LAYER_COUNT = 103;
  const LOGO_START = 96;
  const BUTTON_ART = new Set([93, 94, 95]);
  const TEXT_ART = new Set([98, 99]);
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const header = document.querySelector('.cv-editor .pu-header');
  const brand = header?.querySelector('a.flex');
  if (!header || !brand) {
    window.FinnieHeaderBoot?.finish();
    return;
  }

  const root = new URL('./', document.currentScript.src);
  const boot = window.FinnieHeaderBoot;
  const finish = () => boot?.finish();
  let status = 'idle';

  function svg(tag, attributes = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attributes)) {
      node.setAttribute(key, value);
    }
    return node;
  }

  function validateManifest(manifest) {
    if (manifest.width !== WIDTH || manifest.height !== HEIGHT ||
        !Array.isArray(manifest.layers) || manifest.layers.length !== LAYER_COUNT) {
      throw Error('Invalid header manifest');
    }
    const ids = new Set();
    for (const layer of manifest.layers) {
      const match = /^layers\/([0-9]+)-[\w-]+\.svg$/.exec(layer.file);
      if (!match || !Array.isArray(layer.origin) || layer.origin.length !== 2 ||
          ![layer.x, layer.y, layer.w, layer.h, ...layer.origin].every(Number.isFinite) ||
          layer.w <= 0 || layer.h <= 0) throw Error('Invalid header layer');
      const id = Number(match[1]);
      if (id < 0 || id >= LAYER_COUNT || ids.has(id)) throw Error('Duplicate or invalid layer ID');
      ids.add(id);
    }
    return manifest.layers;
  }

  function image(url) {
    return svg('image', { href: url, width: WIDTH, height: HEIGHT });
  }

  function preload(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = resolve;
      img.onerror = () => reject(Error('Unable to load header layer: ' + url));
      img.src = url;
    });
  }

  function buildLayer(layer, id, url) {
    const group = svg('g', {
      class: 'nh103-layer nh103-' + layer.animation,
      'data-layer': layer.name
    });
    group.style.setProperty('--period', (4 + id % 7 * .6) + 's');
    group.style.setProperty('--delay', (-id * .37 % 6) + 's');
    group.style.transformOrigin = layer.origin[0] + 'px ' + layer.origin[1] + 'px';

    if (!TEXT_ART.has(id)) {
      group.append(image(url));
      return group;
    }

    // The original raster lettering is preserved in nine independently lit slices.
    const count = 9;
    const width = layer.w / count;
    for (let i = 0; i < count; i++) {
      const x = layer.x + width * i;
      const part = svg('svg', {
        x, y: layer.y, width, height: layer.h,
        viewBox: [x, layer.y, width, layer.h].join(' '),
        class: 'nh103-letter'
      });
      part.style.setProperty('--letter', i);
      part.append(image(url));
      group.append(part);
    }
    return group;
  }

  async function prepareArtwork() {
    const response = await fetch(new URL('layers.json', root));
    if (!response.ok) throw Error('Header assets unavailable');
    const layers = validateManifest(await response.json());
    const scene = svg('svg', {
      class: 'nh103-scene', viewBox: '0 0 2560 139',
      preserveAspectRatio: 'none', 'aria-hidden': 'true'
    });
    const logo = svg('svg', {
      class: 'nh103-logo', viewBox: '200 0 380 139', 'aria-hidden': 'true'
    });
    const pending = [];
    for (const layer of layers) {
      const id = Number(layer.file.match(/^layers\/([0-9]+)-/)[1]);
      // The three illustrated buttons remain in the asset library; HTML buttons work normally.
      if (BUTTON_ART.has(id)) continue;
      const url = new URL(layer.file, root).href;
      const target = id >= LOGO_START ? logo : scene;
      target.append(buildLayer(layer, id, url));
      pending.push(preload(url));
    }
    await Promise.all(pending);
    return { scene, logo };
  }

  async function load() {
    if (status !== 'idle' || boot?.expired ||
        !document.body.classList.contains('christmas-editor')) return;

    status = 'loading';
    try {
      const { scene, logo } = await prepareArtwork();
      // A late load must not replace a fallback that is already visible.
      if (boot?.expired) {
        status = 'fallback';
        return;
      }
      header.prepend(scene);
      brand.prepend(logo);
      brand.classList.add('nh103-brand');
      header.classList.add('nh103-ready');
      status = 'ready';
      finish();
    } catch (error) {
      status = 'fallback';
      console.warn('FINNIE header: original artwork unavailable; plain header retained.', error);
      finish();
    }
  }

  new MutationObserver(load).observe(document.body, {
    attributes: true, attributeFilter: ['class']
  });
  const theme = window.FinnieCVTheme;
  if (theme?.ready) {
    Promise.resolve(theme.ready).then(() => {
      if (theme.active === 'christmas') load();
      else finish();
    }, finish);
  } else {
    finish();
  }
  load();
})();
