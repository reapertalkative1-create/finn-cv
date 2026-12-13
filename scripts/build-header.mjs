/* Generate the two static SVG fragments from the original 103 layers. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../public/assets/noel-header/', import.meta.url));
const manifest = JSON.parse(readFileSync(join(root, 'layers.json'), 'utf8'));
if (manifest.width !== 2560 || manifest.height !== 139 || manifest.layers.length !== 103) throw Error('Invalid manifest');
const scene = [], logo = [];
for (const [id, layer] of manifest.layers.entries()) {
  if (!new RegExp('^layers/' + String(id).padStart(2, '0') + '-[\\w-]+\\.svg$').test(layer.file)) throw Error('Invalid layer: ' + layer.file);
  if (id >= 93 && id <= 95) continue;
  const source = readFileSync(join(root, layer.file), 'utf8');
  const href = source.match(/href="(data:image\/png;base64,[A-Za-z0-9+/=]+)"/)?.[1];
  if (!href) throw Error('Invalid SVG image: ' + layer.file);
  const bounds = ' x="' + layer.x + '" y="' + layer.y + '" width="' + layer.w + '" height="' + layer.h + '"';
  let inner = '<image href="' + href + '"' + bounds + '/>';
  if (id === 98 || id === 99) {
    inner = '<defs><image id="nh-art-' + id + '" href="' + href + '"' + bounds + '/></defs>';
    for (let i = 0; i < 9; i++) {
      const w = layer.w / 9, x = layer.x + w * i;
      inner += '<svg class="nh103-letter" style="--letter:' + i + '" x="' + x + '" y="' + layer.y + '" width="' + w + '" height="' + layer.h + '" viewBox="' + x + ' ' + layer.y + ' ' + w + ' ' + layer.h + '"><use href="#nh-art-' + id + '"/></svg>';
    }
  }
  const group = '<g class="nh103-layer nh103-' + layer.animation + '" data-layer="' + layer.name + '" style="--period:' + (4 + id % 7 * .6) + 's;--delay:' + (-id * .37 % 6) + 's;transform-origin:' + layer.origin[0] + 'px ' + layer.origin[1] + 'px">' + inner + '</g>';
  (id >= 96 ? logo : scene).push(group);
}
writeFileSync(join(root, 'header-scene.html'), '<svg xmlns="http://www.w3.org/2000/svg" class="nh103-scene" viewBox="0 0 2560 139" preserveAspectRatio="none" aria-hidden="true">\n' + scene.join('\n') + '\n</svg>\n');
writeFileSync(join(root, 'header-logo.html'), '<svg xmlns="http://www.w3.org/2000/svg" class="nh103-logo" viewBox="200 0 380 139" aria-hidden="true">\n' + logo.join('\n') + '\n</svg>\n');
console.log('Built static header: ' + scene.length + ' scene layers + ' + logo.length + ' logo layers.');
