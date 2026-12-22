import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AREAS, SYMPTOMS } from '../public/symptoms.js';
import { CONDITIONS } from '../public/conditions.js';
import { LEVELS, assess, rank } from '../public/engine.js';
import { MODEL } from '../public/model.js';
import { learn, loadCases } from '../tools/train.mjs';

const check = (ids, more = {}) => assess({ symptoms: Object.fromEntries(ids.split(' ').map((i) => i.split('!')).map(([i, bad]) => [i, bad === undefined ? 'yes' : 'severe'])), ...more }, MODEL);
const is = (level, ids, more) => assert.equal(check(ids, more).level, level, `${ids} ${JSON.stringify(more || '')}`);

test('emergencies are always sent for help now, with no list of conditions', () => {
  for (const ids of ['chestpain breath sweating vomiting', 'chestpain nausea', 'chestpain!', 'oneside', 'speech headache', 'confused fever', 'stiffneck fever headache confused',
    'stiffneck mildfever', 'breath!', 'bloodvomit', 'coughblood breath', 'coughblood palpitations', 'bellypain!', 'headache! stiffneck', 'headache! vision']) {
    is('now', ids);
    assert.deepEqual(check(ids).conditions, [], ids);
    assert.ok(check(ids).reasons.length, ids);
  }
  is('now', 'breath cough', { age: 'small' });
});
test('adding symptoms, age or time never makes the advice less urgent when a rule applies', () => {
  const serious = ['chestpain sweating', 'oneside', 'confused', 'bloodvomit', 'stiffneck fever'];
  for (const s of serious) for (const extra of SYMPTOMS) for (const age of ['baby', 'adult', 'older']) is('now', `${s} ${extra.id}`, { age, days: 21 });
});
test('things that need a doctor today', () => {
  for (const ids of ['chestpain', 'breath', 'coughblood', 'yellow', 'bloodstool', 'fever', 'mildfever chills', 'dehydrated', 'sunken diarrhoea', 'headache vomiting', 'burnpee mildfever', 'mildfever bellypain vomiting']) is('today', ids);
  is('today', 'runny', { age: 'baby' });
  is('today', 'diarrhoea', { age: 'small' });
  is('today', 'bellypain', { pregnant: true });
  is('today', 'burnpee', { age: 'older' });
  is('today', 'diarrhoea', { days: 7 });
});
test('mild things can wait, but not for ever', () => {
  is('home', 'runny sneeze sorethroat cough');
  is('home', 'pimples blackheads');
  is('soon', 'cough', { days: 21 });
  is('soon', 'mildfever', { days: 3 });
  is('soon', 'runny', { age: 'older' });
  is('soon', 'low');
});
test('home is only ever suggested when every symptom is usually mild', () => {
  for (const s of SYMPTOMS.filter((x) => !x.mild && !x.background)) assert.notEqual(check(s.id).level, 'home', s.id);
});
test('one symptom, or a mix that fits nothing, lists no conditions', () => {
  assert.deepEqual(check('itch').conditions, []);
  assert.deepEqual(check('blackheads knee vision smellpee').conditions, []);
  assert.deepEqual(rank(['nonsense'], MODEL), []);
});
test('clear patterns find the right condition', () => {
  for (const [ids, want] of [['runny sneeze cough sorethroat', 'cold'], ['burnpee oftenpee smellpee bladder', 'uti'], ['fever headache behindeyes jointpain rash', 'dengue'], ['blackheads pimples scars', 'acne'], ['hungry lotpee loseweight tired', 'diabetes'], ['spinning balance nausea', 'vertigo'], ['silver peeling nails', 'psoriasis']]) {
    assert.equal(check(ids).conditions[0]?.id, want, `${ids}: ${check(ids).conditions.map((c) => c.id)}`);
  }
});
test('the lists agree with each other', () => {
  assert.equal(new Set(SYMPTOMS.map((s) => s.id)).size, SYMPTOMS.length);
  for (const s of SYMPTOMS) assert.ok(AREAS[s.area], s.id);
  assert.deepEqual(Object.keys(MODEL).sort(), Object.keys(CONDITIONS).sort());
  for (const c of Object.values(CONDITIONS)) assert.ok(LEVELS.includes(c.least) && c.link.startsWith('https://') && c.about, c.name);
  const used = [...readFileSync(new URL('../public/engine.js', import.meta.url), 'utf8').split('const RULES')[1].split('/**')[0].matchAll(/(?:has|any|bad)\(([^)]*)\)/g)].flatMap((m) => [...m[1].matchAll(/'(\w+)'/g)].map((x) => x[1]));
  for (const id of used) assert.ok(SYMPTOMS.some((s) => s.id === id), `a rule uses unknown symptom ${id}`);
});
test('the published model matches the data', () => assert.deepEqual(learn(loadCases()), MODEL));
