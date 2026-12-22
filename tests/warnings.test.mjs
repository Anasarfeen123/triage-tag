import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the warnings stay on every screen, the results and the README', () => {
  const page = read('public/index.html');
  assert.match(page.split('<main>')[0], /Not medical advice/);
  assert.match(page.split('id="who"')[0], /This is not a doctor/);
  assert.match(page.split('<footer>')[1], /Not medical advice/);
  assert.match(read('public/app.js'), /This is not a diagnosis/);
  assert.match(read('README.md'), /This is not medical advice/);
});
