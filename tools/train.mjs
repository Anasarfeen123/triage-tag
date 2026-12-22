// Learns which symptoms go with which condition, and writes public/model.js.
//   node tools/train.mjs          build the model
//   node tools/train.mjs --test   also report how often it's right on cases it hasn't seen
import { readFileSync, writeFileSync } from 'node:fs';
import { SYMPTOMS } from '../public/symptoms.js';
import { rank } from '../public/engine.js';

// The data spells some conditions two ways, and can't tell the hepatitis viruses apart.
const LABELS = {
  '(vertigo) paroymsal positional vertigo': 'vertigo', acne: 'acne', aids: 'hiv', 'alcoholic hepatitis': 'alcoholliver', allergy: 'allergy',
  arthritis: 'arthritis', 'bronchial asthma': 'asthma', 'cervical spondylosis': 'neckwear', 'chicken pox': 'chickenpox', 'chronic cholestasis': 'cholestasis',
  'common cold': 'cold', dengue: 'dengue', diabetes: 'diabetes', 'dimorphic hemmorhoids(piles)': 'piles', 'dimorphic hemorrhoids': 'piles',
  'drug reaction': 'drug', 'fungal infection': 'fungal', gastroenteritis: 'gastro', 'gastroesophageal reflux disease': 'reflux', gerd: 'reflux',
  'hepatitis a': 'hepatitis', 'hepatitis b': 'hepatitis', 'hepatitis c': 'hepatitis', 'hepatitis d': 'hepatitis', 'hepatitis e': 'hepatitis',
  hypertension: 'bp', hyperthyroidism: 'overthyroid', hypoglycemia: 'lowsugar', hypothyroidism: 'underthyroid', impetigo: 'impetigo', jaundice: 'jaundice',
  malaria: 'malaria', migraine: 'migraine', osteoarthristis: 'osteo', 'paralysis (brain hemorrhage)': 'stroke', 'peptic ulcer diseae': 'ulcer',
  'peptic ulcer disease': 'ulcer', pneumonia: 'pneumonia', psoriasis: 'psoriasis', tuberculosis: 'tb', typhoid: 'typhoid',
  'urinary tract infection': 'uti', 'varicose veins': 'veins',
};

/** The different cases in the data. It has 6,000 rows, but most are copies. */
export function loadCases() {
  const [head, ...rows] = readFileSync(new URL('../data/symptoms.csv', import.meta.url), 'utf8').trim().split(/\r?\n/).map((l) => l.split(','));
  const column = Object.fromEntries(head.map((h, i) => [h.trim().replace(/_+/g, '_'), i]));
  const missing = SYMPTOMS.flatMap((s) => s.from).filter((f) => !(f in column));
  if (missing.length) throw new Error(`Not in the data: ${missing}`);
  const cases = new Map();
  for (const r of rows) {
    const condition = LABELS[r.at(-1).trim().toLowerCase().replace(/\s+/g, ' ')];
    if (!condition) throw new Error(`Unknown condition: ${r.at(-1)}`);
    const has = SYMPTOMS.filter((s) => s.from.some((f) => r[column[f]] !== '0')).map((s) => s.id);
    if (has.length) cases.set(`${condition}:${has}`, { condition, has });
  }
  return [...cases.values()];
}

/** For each condition, the share of its cases with each symptom. */
export function learn(cases) {
  const model = {};
  for (const { condition, has } of cases) {
    const m = (model[condition] ??= { n: 0, share: {} });
    m.n++;
    for (const id of has) m.share[id] = (m.share[id] || 0) + 1;
  }
  for (const m of Object.values(model)) for (const id in m.share) m.share[id] = +(m.share[id] / m.n).toFixed(3);
  return model;
}

function test(cases, folds = 5) {
  let seed = 7;
  const random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const shuffled = cases.map((c) => [random(), c]).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
  for (const [label, limit] of [['all their symptoms', 99], ['only 3 symptoms', 3]]) {
    let first = 0, listed = 0;
    for (let f = 0; f < folds; f++) {
      const model = learn(shuffled.filter((_, i) => i % folds !== f));
      for (const c of shuffled.filter((_, i) => i % folds === f)) {
        const some = [...c.has].map((h) => [random(), h]).sort((a, b) => a[0] - b[0]).slice(0, limit).map(([, h]) => h);
        const found = rank(some, model).map((r) => r.id);
        first += found[0] === c.condition; listed += found.includes(c.condition);
      }
    }
    console.log(`Unseen cases, ${label}: closest match right ${Math.round((100 * first) / cases.length)}%, in the list ${Math.round((100 * listed) / cases.length)}%`);
  }
}

if (process.argv[1]?.endsWith('train.mjs')) {
  const cases = loadCases(), model = learn(cases);
  writeFileSync(new URL('../public/model.js', import.meta.url), `// Written by tools/train.mjs from ${cases.length} different cases. Don't edit by hand.\nexport const MODEL = ${JSON.stringify(model)};\n`);
  console.log(`${cases.length} different cases, ${Object.keys(model).length} conditions`);
  if (process.argv.includes('--test')) test(cases);
}
