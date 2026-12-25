import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {parseTemplate} from '@angular/compiler';
import {TranslateDefaultParser} from '@ngx-translate/core';

const read = path => readFileSync(path, 'utf8');
const locales = 'ar de en es fr it ja ko pl pt ru zh'.split(' ');
const parser = new TranslateDefaultParser();
const flatten = (obj, prefix = '') => Object.fromEntries(Object.entries(obj).flatMap(([key, value]) =>
  typeof value === 'string' ? [[prefix + key, value]] : Object.entries(flatten(value, prefix + key + '.'))));
const load = lang => JSON.parse(read('src/assets/i18n/' + lang + '.json'));
const ref = flatten(load('en'));
const args = text => [...text.matchAll(/{{\s*(\w+)\s*}}/g)].map(m => m[1]).sort();
const guide = read('src/app/shared/mascot-guide/mascot-guide.component.html');
const bindings = [...guide.matchAll(/(\w+): \('([A-Z_.]+)' \| translate\)/g)];
assert.equal(bindings.length, 9);
for (const locale of locales) {
  const data = load(locale);
  const map = flatten(data);
  assert.deepEqual(Object.keys(map).sort(), Object.keys(ref).sort(), locale);
  for (const [key, text] of Object.entries(map)) {
    assert(text.trim(), locale + ' ' + key);
    assert.deepEqual(args(text), args(ref[key]), locale + ' ' + key);
  }
  for (const key of ['TYPE_DELETE', 'TYPE_DELETE_PLACEHOLDER']) {
    assert(data.ACCOUNT[key].includes(data.ACCOUNT.DELETE_WORD), locale + ' ' + key);
  }
  const labels = Object.fromEntries(bindings.map(([,name,key]) => [name, map[key]]));
  const steps = Object.values(data.GUIDE.STEPS).map(s => parser.interpolate(s.TEXT, labels));
  assert.equal(steps.length, 8);
  assert(!steps.join('').includes('{{'));
  for (const value of Object.values(labels)) assert(value && steps.some(t => t.includes(value)), locale + ' ' + value);
}
let screens = 0;
const failures = [];
function inspect(node, file) {
  const text = typeof node.value === 'string' && !node.name ? [node.value] : node.value?.ast?.strings || [];
  for (const s of text) if (/\p{L}/u.test(s) && s.trim() !== 'Atepla') failures.push([file, s.trim()]);
  for (const a of node.attributes || []) {
    if (/^(title|aria-label|placeholder|alt|text)$/.test(a.name) && /\p{L}/u.test(a.value) && a.value !== 'name@example.com') failures.push([file,a.value]);
  }
  for (const c of node.children || []) inspect(c,file);
}
function scan(dir) {
  for (const entry of readdirSync(dir, {withFileTypes:true})) {
    const file = join(dir,entry.name);
    if (entry.isDirectory()) { scan(file); continue; }
    if (!/\.(ts|html)$/.test(file) || file.endsWith('.spec.ts')) continue;
    const src = read(file);
    if (file.endsWith('.html')) {
      screens++;
      const template = parseTemplate(src,file);
      assert.equal(template.errors,null,file);
      template.nodes.forEach(n => inspect(n,file));
    }
    for (const [,key] of src.matchAll(/['"]([A-Z_]+\.[A-Z0-9_.]+)['"]/g)) {
      if (key.endsWith('.') || key.split('.')[0] === 'HTTP') continue;
      if (!ref[key]) failures.push([file,key]);
    }
  }
}
scan('src/app');
assert.deepEqual(failures, []);
console.log(locales.length + ' languages, ' + Object.keys(ref).length + ' keys each, ' + screens + ' templates checked.');
