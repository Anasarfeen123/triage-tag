import { AREAS, SYMPTOMS } from './symptoms.js';
import { EMERGENCY_SIGNS, assess } from './engine.js';
import { MODEL } from './model.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const name = Object.fromEntries(SYMPTOMS.map((s) => [s.id, s.short || s.name]));
const picked = {}; // id: 'yes' or 'severe'
let area = 'head', rear = false;

/* ---------- moving between steps ---------- */
const STEPS = ['first', 'who', 'what', 'result'];
function show(step, push = true) {
  for (const s of STEPS) $(s).hidden = s !== step;
  if (push) history.pushState({ step }, '');
  scrollTo(0, 0);
  $(step).querySelector('h1')?.focus({ preventScroll: true });
}
history.replaceState({ step: 'first' }, '');
onpopstate = (e) => show(e.state?.step || 'first', false);
document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => show(b.dataset.go); });

$('signs').append(...EMERGENCY_SIGNS.map((t) => el('li', { textContent: t })));
$('none').onclick = () => show('who');
$('yes').onclick = () => { drawResult({ level: 'now', reasons: [], conditions: [] }); show('result'); };

/* ---------- who ---------- */
const value = (n) => document.querySelector(`input[name=${n}]:checked`)?.value;
document.querySelectorAll('input[name=age]').forEach((i) => { i.onchange = () => { $('preg').hidden = !['child', 'adult'].includes(i.value); }; });
$('towhat').onclick = () => {
  const missing = [!value('age') && 'an age', value('days') === undefined && 'how long it has been going on'].filter(Boolean);
  $('whoproblem').textContent = missing.length ? `Choose ${missing.join(' and ')}.` : '';
  if (!missing.length) show('what');
};

/* ---------- the body ---------- */
const FRONT = [
  ['head', 'Head', 'M130 8c-24 0-38 18-37 42 0 8 1 14 3 20h68c2-6 3-12 3-20 1-24-13-42-37-42z'],
  ['eyes', 'Eyes', 'M97 46h66v15H97z'],
  ['nose', 'Nose and mouth', 'M98 64h64c-3 18-15 32-32 32S101 82 98 64z'],
  ['throat', 'Neck and throat', 'M113 95c10 7 24 7 34 0l3 22c-12 7-28 7-40 0z'],
  ['chest', 'Chest', 'M104 118c16 8 36 8 52 0l28 10c5 22 2 44-4 68H80c-6-24-9-46-4-68z'],
  ['belly', 'Belly', 'M81 199h98c2 18 4 34 3 48H78c-1-14 1-30 3-48z'],
  ['toilet', 'Between the hips', 'M78 250h104c2 12 3 22 2 34-14 14-34 20-54 20s-40-6-54-20c-1-12 0-22 2-34z'],
  ['arms', 'Arms', 'M73 129c-16 4-24 16-28 36l-20 86c-6 10-12 22-10 34 2 9 14 9 18 0 4-10 8-18 10-30l32-88z M187 129c16 4 24 16 28 36l20 86c6 10 12 22 10 34-2 9-14 9-18 0-4-10-8-18-10-30l-32-88z'],
  ['legs', 'Legs', 'M75 291c14 11 33 17 52 17l-4 90-6 92c0 8-2 14-12 16H88c-8 0-8-8-2-12l8-8-10-90c-6-34-12-70-9-105z M185 291c-14 11-33 17-52 17l4 90 6 92c0 8 2 14 12 16h17c8 0 8-8 2-12l-8-8 10-90c6-34 12-70 9-105z'],
];
const REAR = [
  ['head', 'Head', 'M130 8c-24 0-38 18-37 42 0 22 14 46 37 46s37-24 37-46c1-24-13-42-37-42z'],
  FRONT[3],
  ['back', 'Back', 'M104 118c16 8 36 8 52 0l28 10c5 22 2 44-4 68l3 51H77l3-51c-6-24-9-46-4-68z'],
  ['toilet', 'Bottom', FRONT[6][2]], FRONT[7], FRONT[8],
];
function drawBody() {
  const ns = 'http://www.w3.org/2000/svg';
  $('body').replaceChildren(...(rear ? REAR : FRONT).map(([id, label, d]) => {
    const g = document.createElementNS(ns, 'g'), p = document.createElementNS(ns, 'path');
    const count = SYMPTOMS.filter((s) => s.area === id && picked[s.id]).length;
    p.setAttribute('d', d); p.setAttribute('class', `part${id === area && !$('find').value ? ' on' : ''}${count ? ' has' : ''}`);
    g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0'); g.setAttribute('aria-label', count ? `${label}, ${count} chosen` : label);
    const go = () => { choose(id); if (innerWidth <= 820) $('areaname').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    g.onclick = go; g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    g.append(p); return g;
  }));
  $('front').setAttribute('aria-pressed', !rear); $('rear').setAttribute('aria-pressed', rear);
}
$('front').onclick = () => { rear = false; drawBody(); };
$('rear').onclick = () => { rear = true; drawBody(); };

/* ---------- symptoms ---------- */
function choose(id) { area = id; $('find').value = ''; draw(); }
// Everyday words for symptoms the list names differently.
const ALSO = { temperature: 'fever', bukhar: 'fever', loose: 'diarrhoea', motions: 'diarrhoea', acidity: 'heartburn', gas: 'gas', stomach: 'belly', tummy: 'belly', abdomen: 'belly', abdominal: 'belly', urine: 'pee', urinating: 'pee', stool: 'poo', nausea: 'feeling sick', puke: 'vomiting', breathless: 'shortness of breath', breathing: 'shortness of breath', fatigue: 'tiredness', weakness: 'weak', depressed: 'feeling low', jaundice: 'yellow', cold: 'nose', throat: 'throat', itchy: 'itching', palpitations: 'heart', swelling: 'swollen', seizure: 'confusion', diarrhea: 'diarrhoea', body: 'aches' };
function matches() {
  const q = $('find').value.trim().toLowerCase();
  if (!q) return SYMPTOMS.filter((s) => s.area === area);
  const words = q.split(/\s+/).filter((w) => w.length > 1 && !['in', 'my', 'the', 'pain', 'of', 'a'].includes(w));
  const text = (s) => `${s.name} ${AREAS[s.area]} ${s.from.join(' ').replace(/_/g, ' ')}`.toLowerCase();
  const hit = (s, w) => text(s).includes(w) || (ALSO[w] && text(s).includes(ALSO[w]));
  const found = (words.length ? words : [q]).reduce((l, w) => l.filter((s) => hit(s, w)), SYMPTOMS);
  return q.includes('pain') && words.length ? found.sort((a, b) => /pain|ache/i.test(b.name) - /pain|ache/i.test(a.name)) : found;
}
function draw() {
  const searching = $('find').value.trim();
  $('areas').replaceChildren(...Object.entries(AREAS).map(([id, label]) => {
    const b = el('button', { type: 'button', textContent: label, onclick: () => choose(id) }); b.setAttribute('aria-pressed', !searching && id === area); return b;
  }));
  const found = matches();
  $('areaname').textContent = searching ? (found.length ? `Matches for "${searching}"` : `Nothing matches "${searching}"`) : AREAS[area];
  $('list').replaceChildren(...found.map(row));
  if (!found.length) $('list').append(el('p', { textContent: 'Try a simpler word, or tap where it hurts. If it isn\'t listed, ask a doctor.' }));
  drawBody(); drawChosen();
}
function row(s) {
  const box = el('input', { type: 'checkbox', checked: !!picked[s.id] });
  const card = el('div', { className: `symptom${picked[s.id] ? ' on' : ''}` }, el('label', {}, box, el('span', { textContent: s.name })));
  const extra = () => {
    card.querySelector('.bad')?.remove(); card.classList.toggle('on', !!picked[s.id]);
    if (!s.grade || !picked[s.id]) return;
    const bad = el('input', { type: 'checkbox', checked: picked[s.id] === 'severe', onchange: () => { picked[s.id] = bad.checked ? 'severe' : 'yes'; } });
    card.append(el('label', { className: 'bad' }, bad, el('span', { textContent: 'It\'s severe' })));
  };
  box.onchange = () => { if (box.checked) picked[s.id] = 'yes'; else delete picked[s.id]; extra(); drawBody(); drawChosen(); $('whatproblem').textContent = ''; };
  extra(); return card;
}
function drawChosen() {
  const ids = Object.keys(picked);
  $('chosen').replaceChildren(...(ids.length ? ids.map((id) => {
    const b = el('button', { type: 'button', textContent: name[id], onclick: () => { delete picked[id]; draw(); } }); b.setAttribute('aria-label', `Remove ${name[id]}`); return b;
  }) : [el('span', { textContent: 'Choose everything that applies.' })]));
}
$('find').oninput = draw;
$('check').onclick = () => {
  if (!SYMPTOMS.some((s) => picked[s.id] && !s.background)) { $('whatproblem').textContent = 'Choose at least one symptom.'; return; }
  drawResult(assess({ symptoms: picked, age: value('age'), days: +value('days'), pregnant: !$('preg').hidden && !!value('pregnant') }, MODEL)); show('result');
};

/* ---------- the result ---------- */
const SAY = {
  now: ['Get emergency help now', 'Call 112, or have someone take you to the nearest hospital. Don\'t drive yourself.'],
  today: ['See a doctor today', 'Go to a clinic or hospital today. If you get worse, or anything from the emergency list starts, call 112.'],
  soon: ['See a doctor in the next few days', 'This doesn\'t look like an emergency, but it should be checked. Go sooner if it gets worse.'],
  home: ['You can probably look after this at home', 'Rest and drink plenty of water. See a doctor if it gets worse, or isn\'t better in a few days.'],
};
const link = (href, textContent) => el('a', { href, textContent, target: '_blank', rel: 'noopener' });
const site = (u) => (u.includes('nhs.uk') ? 'NHS' : u.includes('who.int') ? 'WHO' : 'MedlinePlus');
function drawResult({ level, reasons, conditions }) {
  const [title, advice] = SAY[level];
  const heading = el('h1', { textContent: title }); heading.tabIndex = -1;
  const band = el('div', { className: 'band' }, heading, el('p', { textContent: advice }));
  if (level === 'now') band.append(el('a', { className: 'dial', href: 'tel:112', textContent: 'Call 112' }));
  const tag = el('article', { className: `tag ${level}` }, el('div', { className: 'hole' }), band);
  if (reasons.length) {
    tag.append(el('div', { className: 'in' }, el('h2', { textContent: 'Why' }), el('ul', {}, ...reasons.map((r) => {
      const li = el('li', {}, `${r.why} `); if (r.source) li.append(link(r.source, site(r.source))); return li;
    }))));
  }
  if (picked.low || picked.anxious) tag.append(el('div', { className: 'in' }, el('h2', { textContent: 'Talk to someone' }), el('p', {}, 'Tele MANAS is a free mental health helpline, open day and night. Call ', el('a', { href: 'tel:14416', textContent: '14416' }), '.')));
  if (level !== 'now') {
    const chosen = Object.keys(picked).length;
    tag.append(el('div', { className: 'in' }, el('h2', { textContent: conditions.length ? 'Conditions that share these symptoms' : 'No clear match' }),
      el('p', { textContent: conditions.length ? 'Closest first. You may have none of these: many illnesses share symptoms, and yours may not be listed.' : 'These symptoms don\'t point clearly to any of the 36 conditions this checker knows. That doesn\'t mean nothing is wrong.' }),
      ...conditions.map((c) => el('div', { className: 'condition' }, el('h3', { textContent: c.name }), el('p', { textContent: c.about }),
        el('p', { className: 'shares', textContent: `Shares ${c.shared.length} of your ${chosen}: ${c.shared.map((i) => name[i].toLowerCase()).join(', ')}.` }), el('p', {}, link(c.link, `Read about it on ${site(c.link)}`))))));
  }
  // Directly under the advice, except in an emergency, where nothing should come before calling for help.
  const warning = el('div', { className: 'warn box' }, el('h2', { textContent: 'This is not a diagnosis' }),
    el('p', { textContent: level === 'now' ? 'This is a student project and can be wrong, but don\'t wait to find out. Get help now.'
      : 'This is a student project. No medical professional has checked it, and it can be wrong or miss something serious.' }));
  if (level !== 'now') warning.append(el('p', {}, el('strong', { textContent: 'Don\'t start, stop or change any medicine because of this page. If you\'re worried, see a doctor, whatever it says.' })));
  warning.setAttribute('role', 'note');
  if (level === 'now') tag.append(warning); else band.after(warning);
  const again = el('button', { type: 'button', className: 'main', textContent: 'Start again', onclick: () => location.reload() });
  const after = el('div', { className: 'after' }, again);
  if (Object.keys(picked).length) after.prepend(el('button', { type: 'button', className: 'plain', textContent: 'Change symptoms', onclick: () => show('what') }));
  if (level !== 'now') after.append(el('button', { type: 'button', className: 'plain', textContent: 'Print or save for the doctor', onclick: () => print() }));
  if (level !== 'now') tag.append(el('div', { className: 'in' }, el('h2', { textContent: 'What you told us' }), el('p', { textContent: Object.entries(picked).map(([i, v]) => name[i] + (v === 'severe' ? ' (severe)' : '')).join(', ') + '.' })));
  $('tag').replaceChildren(tag, after);
}
draw();
