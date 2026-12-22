// Decides how soon someone should get help, then which conditions share their symptoms.
// The first part is a list of plain rules from health services, not a model, so it can be read and checked.
import { SYMPTOMS } from './symptoms.js';
import { CONDITIONS } from './conditions.js';

export const LEVELS = ['home', 'soon', 'today', 'now'];
const higher = (a, b) => (LEVELS.indexOf(a) >= LEVELS.indexOf(b) ? a : b);
const nhs = (p) => `https://www.nhs.uk/${p}/`;
const WHO = 'https://www.who.int/news-room/fact-sheets/detail/';
const byId = Object.fromEntries(SYMPTOMS.map((s) => [s.id, s]));

/** Shown before anything else. Any one of these means getting help now. */
export const EMERGENCY_SIGNS = [
  'Chest pain that feels tight or heavy, spreads, or won\'t go away',
  'Struggling to breathe, or blue, grey or very pale lips',
  'Face drooping, weakness on one side, or slurred speech',
  'Confused, very drowsy, fainted, or can\'t be woken',
  'A fit (seizure)',
  'Heavy bleeding, vomiting blood, or black sticky poo',
  'Sudden swelling of the lips, tongue or throat',
  'Stiff neck with a high fever, or a rash that doesn\'t fade when pressed',
  'A sudden, very severe headache or belly pain',
  'A baby or small child who is floppy, won\'t feed or won\'t respond',
];

// has(...ids): all of them. any(...ids): at least one. bad(id): marked as severe.
const RULES = [
  ['now', 'Chest pain with sweating, sickness, dizziness or breathlessness can be a heart attack.', nhs('symptoms/chest-pain'),
    ({ has, any }) => has('chestpain') && any('sweating', 'nausea', 'vomiting', 'dizzy', 'breath')],
  ['now', 'Severe chest pain needs checking straight away.', nhs('symptoms/chest-pain'), ({ bad }) => bad('chestpain')],
  ['now', 'Weakness on one side or slurred speech can be a stroke, even if it passes.', nhs('conditions/stroke/symptoms'), ({ any }) => any('oneside', 'speech')],
  ['now', 'Sudden confusion or being hard to wake is an emergency.', nhs('conditions/sepsis'), ({ has }) => has('confused')],
  ['now', 'A stiff neck with fever can be meningitis.', nhs('conditions/meningitis'), ({ has, any }) => has('stiffneck') && any('fever', 'mildfever')],
  ['now', 'Severe difficulty breathing is an emergency.', nhs('symptoms/shortness-of-breath'), ({ bad }) => bad('breath')],
  ['now', 'A child who is struggling to breathe needs help now.', nhs('symptoms/shortness-of-breath'), ({ has, child }) => child && has('breath')],
  ['now', 'Vomiting blood or black, sticky poo can mean bleeding inside.', nhs('symptoms/vomiting-blood'), ({ has }) => has('bloodvomit')],
  ['now', 'Coughing up blood with chest or back pain, breathlessness or a fast heartbeat is an emergency.', nhs('symptoms/coughing-up-blood'),
    ({ has, any }) => has('coughblood') && any('breath', 'chestpain', 'palpitations', 'backpain')],
  ['now', 'Severe belly pain needs checking straight away.', nhs('symptoms/stomach-ache'), ({ bad }) => bad('bellypain')],
  ['now', 'A severe headache with fever, a stiff neck, weakness, or changes in vision or balance is an emergency.', nhs('symptoms/headaches'),
    ({ bad, any }) => bad('headache') && any('fever', 'stiffneck', 'vision', 'balance', 'weaklimbs')],

  ['today', 'Chest pain should always be checked, even if it comes and goes.', nhs('symptoms/chest-pain'), ({ has }) => has('chestpain')],
  ['today', 'Shortness of breath should be checked today.', nhs('symptoms/shortness-of-breath'), ({ has }) => has('breath')],
  ['today', 'Coughing up blood should be checked today.', nhs('symptoms/coughing-up-blood'), ({ has }) => has('coughblood')],
  ['today', 'Yellow eyes or skin can mean a liver problem.', nhs('conditions/jaundice'), ({ has }) => has('yellow')],
  ['today', 'Blood in your poo should be checked today.', nhs('symptoms/diarrhoea-and-vomiting'), ({ has }) => has('bloodstool')],
  ['today', 'Fever with belly pain and vomiting can be a warning sign of severe dengue.', `${WHO}dengue-and-severe-dengue`,
    ({ any, has }) => any('fever', 'mildfever') && has('bellypain', 'vomiting')],
  ['today', 'A high fever should be tested for malaria and dengue. Early treatment matters.', `${WHO}malaria`, ({ has }) => has('fever')],
  ['today', 'Fever with chills should be tested for malaria. Early treatment matters.', `${WHO}malaria`, ({ has }) => has('mildfever', 'chills')],
  ['today', 'These are signs of dehydration, which can become serious.', nhs('conditions/dehydration'),
    ({ has, any }) => has('dehydrated') || (has('sunken') && any('diarrhoea', 'vomiting'))],
  ['today', 'A headache with vomiting or changes in vision should be checked today.', nhs('symptoms/headaches'), ({ has, any }) => has('headache') && any('vomiting', 'vision')],
  ['today', 'A severe headache should be checked today. If it came on suddenly, call 112.', nhs('symptoms/headaches'), ({ bad }) => bad('headache')],
  ['today', 'Severe back pain should be checked today.', nhs('conditions/back-pain'), ({ bad }) => bad('backpain')],
  ['today', 'Burning when you pee with fever or back pain can be a kidney infection.', nhs('conditions/urinary-tract-infections-utis'),
    ({ any }) => any('burnpee', 'oftenpee') && any('fever', 'mildfever', 'chills', 'backpain')],
  ['today', 'In children and older people, a urine infection should be checked today.', nhs('conditions/urinary-tract-infections-utis'),
    ({ has, child, age }) => (child || age === 'older') && has('burnpee')],
  ['today', 'Babies can get ill quickly, so have them seen today.', nhs('conditions/sepsis'), ({ age }) => age === 'baby'],
  ['today', 'A young child with fever, vomiting or diarrhoea should be seen today.', nhs('conditions/dehydration'),
    ({ age, any }) => age === 'small' && any('fever', 'mildfever', 'vomiting', 'diarrhoea')],
  ['today', 'In pregnancy, these symptoms should be checked today.', nhs('symptoms/stomach-ache'),
    ({ pregnant, any }) => pregnant && any('bellypain', 'headache', 'vision', 'fever', 'mildfever', 'swollenhands', 'puffy', 'vomiting', 'burnpee')],
  ['today', 'Vomiting or diarrhoea lasting this long should be checked today.', nhs('symptoms/diarrhoea-and-vomiting'),
    ({ any, days }) => days >= 7 && any('vomiting', 'diarrhoea')],

  ['soon', 'You\'ve had this for more than three weeks, so it\'s worth finding out why.', nhs('symptoms/cough'), ({ days }) => days >= 21],
  ['soon', 'Losing weight without trying should be checked.', nhs('symptoms/cough'), ({ has }) => has('loseweight')],
  ['soon', 'Low mood or worry can be treated, and talking to someone helps.', '', ({ any }) => any('low', 'anxious')],
  ['soon', 'A fever lasting more than three days should be checked.', nhs('symptoms/fever-in-adults'), ({ has, days }) => days >= 3 && has('mildfever')],
];

/**
 * Orders conditions by how well they fit. Each symptom counts for more when few conditions share it.
 * A condition is only listed if it shares at least two symptoms, and at least half of those chosen.
 */
export function rank(ids, model, limit = 4) {
  const names = Object.keys(model);
  const typical = (id) => names.reduce((t, n) => t + (model[n].share[id] || 0), 0) / names.length;
  const chosen = ids.map((id) => ({ id, typical: typical(id) })).filter((c) => c.typical > 0);
  return names.map((id) => {
    const { share } = model[id];
    const shared = chosen.filter((c) => (share[c.id] || 0) >= 0.1).map((c) => c.id);
    const score = chosen.reduce((t, c) => t + Math.log(((share[c.id] || 0) + 0.03) / (c.typical + 0.03)), 0);
    return { id, score, shared };
  }).filter((r) => r.shared.length >= 2 && r.shared.length * 2 >= chosen.length)
    .sort((a, b) => b.score - a.score).filter((r, _, all) => r.score > 0 && all[0].score - r.score < 4).slice(0, limit);
}

/**
 * answers: { symptoms: { id: 'yes' | 'severe' }, age: 'baby' | 'small' | 'child' | 'adult' | 'older', pregnant, days }
 * Returns the urgency, the reasons for it, and the conditions that share these symptoms.
 */
export function assess({ symptoms, age = 'adult', pregnant = false, days = 0 }, model) {
  const ids = Object.keys(symptoms).filter((id) => byId[id]);
  const facts = {
    age, days, pregnant, child: age === 'baby' || age === 'small' || age === 'child',
    has: (...x) => x.every((id) => ids.includes(id)), any: (...x) => x.some((id) => ids.includes(id)), bad: (id) => symptoms[id] === 'severe',
  };
  const hits = RULES.filter(([, , , test]) => test(facts)).map(([level, why, source]) => ({ level, why, source }));
  const conditions = rank(ids, model).map((r) => ({ ...r, ...CONDITIONS[r.id] }));
  const felt = ids.filter((id) => !byId[id].background);

  let level = hits.reduce((l, h) => higher(l, h.level), 'home');
  // Only call something fine to watch at home when every symptom is usually mild.
  if (!felt.length || felt.some((id) => !byId[id].mild)) level = higher(level, 'soon');
  if (age === 'older' && felt.length) level = higher(level, 'soon');
  if (conditions[0]) level = higher(level, conditions[0].least);
  return { level, reasons: hits.filter((h) => h.level === level), conditions: level === 'now' ? [] : conditions };
}
