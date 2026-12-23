'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { entries, collection, showcase } = require('../works.js');
const read = file => fs.readFileSync(path.join(__dirname,'..',file));
const html = read('index.html').toString();
const styles = read('style.css').toString();

assert(html.includes('诚汆黎予·黎睿宸'));
for (const [,file] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
  if (!file.includes(':')) assert(read(file).length);
}
for (const [,file] of styles.matchAll(/url\("([^"]+)"\)/g)) {
  assert(read(file).length);
}
for (const entry of entries) {
  assert(entry.type && entry.title && entry.text);
  if (entry.link) assert.equal(new URL(entry.link,'https://hogolic.github.io/').protocol,'https:');
}
const ids = new Set(collection.map(image => image.id));
assert.equal(ids.size, collection.length, 'Duplicate image IDs');
for (const image of collection) {
  assert(image.name && image.alt && image.width > 0 && image.height > 0);
  const file = read(image.src);
  assert(file.length, image.src);
  if (image.src.endsWith('webp')) {
    assert.equal(file.toString('ascii',8,12),'WEBP');
    assert(!file.includes('workflow') && !file.includes('safetensors'), image.src);
  }
  assert(read('assets/preview/' + image.id + '.webp').length);
}
for (const slide of showcase) {
  assert(ids.has(slide.id));
  assert(slide.x >= 0 && slide.x <= 100 && slide.y >= 0 && slide.y <= 100);
  assert(read('assets/strip/' + slide.id + '.webp').length);
}
assert(html.includes('id="cover" src="' + showcase[0].src + '"'));
for (const file of fs.readdirSync(path.join(__dirname,'..','assets','works'))) {
  assert(collection.some(w => w.src === 'assets/works/' + file), 'Unused artwork ' + file);
}
console.log('Content OK — %d entries, %d images, %d covers', entries.length, ids.size, showcase.length);
