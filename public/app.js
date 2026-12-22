import { AREAS, SYMPTOMS } from './symptoms.js';
import { EMERGENCY_SIGNS, assess } from './engine.js';
import { MODEL } from './model.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...kids) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.append(...kids); return n; };
const icon = (id) => { const u = svg('use', { href: `#i-${id}` }); return svg('svg', { class: 'icon', 'aria-hidden': 'true' }, u); };
const byId = Object.fromEntries(SYMPTOMS.map((s) => [s.id, s]));
const name = (id) => byId[id].short || byId[id].name;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const picked = {}; // id: 'yes' or 'severe'
let place = 'common', rear = false;

/* ---------- moving between steps ---------- */
const STEPS = ['first', 'who', 'what', 'result'];
function show(step, push = true) {
  for (const s of STEPS) $(s).hidden = s !== step;
  document.body.dataset.step = step;
  if (step !== 'result') tear();
  if (push) history.pushState({ step }, '');
  scrollTo(0, 0);
  $(step).querySelector('h1')?.focus({ preventScroll: true });
}
history.replaceState({ step: 'first' }, '');
onpopstate = (e) => show(e.state?.step || 'first', false);
document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => show(b.dataset.go); });

const SIGN_ICONS = ['heartbeat', 'lungs', 'mood-sad', 'zzz', 'bolt', 'droplet', 'alert-circle', 'thermometer', 'flame', 'baby-carriage'];
$('signs').append(...EMERGENCY_SIGNS.map((text, i) => el('button', { type: 'button', onclick: () => finish({ level: 'now', reasons: [], conditions: [] }, text) }, icon(SIGN_ICONS[i]), el('span', { textContent: text }))));
$('none').onclick = () => show('who');

/* ---------- the tag that fills in ---------- */
const value = (n) => document.querySelector(`input[name=${n}]:checked`)?.value;
const label = (n) => document.querySelector(`input[name=${n}]:checked + span b`)?.textContent || '';
const pregnant = () => !$('preg').hidden && !!value('pregnant');
function fillTag() {
  $('t-age').textContent = label('age'); $('t-days').textContent = label('days'); $('t-pregrow').hidden = !pregnant();
  const rows = Object.entries(picked).map(([id, v]) => el('li', { className: v, textContent: name(id) + (v === 'severe' ? ', severe' : '') }));
  while (rows.length < 3) rows.push(el('li'));
  $('t-list').replaceChildren(...rows);
}
/** Tears off every strip but one. With no level, puts them all back. */
function tear(level) {
  for (const s of $('strips').children) { s.classList.toggle('torn', !!level && s.dataset.level !== level); s.classList.toggle('kept', s.dataset.level === level); }
  $('tag').classList.toggle('settle', !!level);
}

/* ---------- who ---------- */
document.querySelectorAll('#who input').forEach((i) => {
  i.onchange = () => {
    if (i.name === 'age') $('preg').hidden = !['child', 'adult'].includes(i.value);
    $('whoproblem').textContent = ''; fillTag();
  };
});
$('towhat').onclick = () => {
  const missing = [!value('age') && 'an age', value('days') === undefined && 'how long it has been going on'].filter(Boolean);
  $('whoproblem').textContent = missing.length ? `Choose ${missing.join(' and ')}.` : '';
  if (!missing.length) show('what');
};

/* ---------- the body ---------- */
// One side of the outline, mirrored to make the whole. Places are bands cut out of it.
const HALF = 'M120 8C138 8 147 22 147 42C147 58 140 70 132 76L132 86C133 93 146 97 160 101C172 105 177 114 179 128C181 150 184 170 188 192C192 214 196 238 198 260C203 268 206 282 203 294C201 303 192 304 190 296C188 286 187 276 186 264C181 242 176 220 171 198C168 180 166 160 163 142C162 164 155 184 153 202C153 218 162 234 163 256C165 290 160 330 153 380C156 402 157 424 152 446C148 468 143 486 141 502C144 510 152 516 152 522C150 527 134 527 128 525C126 518 128 508 128 500C126 476 124 450 126 426C127 410 128 396 126 380C126 346 124 312 121 282L119 282L119 8Z';
const PLACES = {
  head: { label: 'Head and face', areas: ['head', 'eyes', 'nose'], bands: [[60, 0, 120, 77]], at: [146, 40] },
  throat: { label: 'Neck', areas: ['throat'], bands: [[60, 77, 120, 18]], at: [132, 86] },
  chest: { label: 'Chest', areas: ['chest'], bands: [[76, 95, 88, 77]], at: [161, 126] },
  belly: { label: 'Belly', areas: ['belly'], bands: [[76, 172, 88, 57]], at: [153, 204] },
  back: { label: 'Back', areas: ['back'], bands: [[76, 95, 88, 134]], at: [158, 160] },
  toilet: { label: 'Pee, poo, periods', areas: ['toilet'], bands: [[76, 229, 88, 55]], at: [162, 256] },
  arms: { label: 'Arms and joints', areas: ['arms'], bands: [[30, 95, 46, 215], [164, 95, 46, 215]], at: [200, 302] },
  legs: { label: 'Hips and legs', areas: ['legs'], bands: [[60, 284, 120, 250]], at: [154, 400] },
};
const LABEL_Y = { head: 40, throat: 84, chest: 128, belly: 190, back: 160, toilet: 250, arms: 320, legs: 400 };
const OTHER = { common: 'Common', skin: 'Skin and nails', body: 'Whole body', mind: 'Mood and thinking', past: 'Your background' };
const COMMON = ['fever', 'mildfever', 'headache', 'cough', 'runny', 'sorethroat', 'aches', 'tired', 'bellypain', 'vomiting', 'diarrhoea', 'rash'];

function drawBody() {
  const shown = Object.entries(PLACES).filter(([id]) => (rear ? !['chest', 'belly'].includes(id) : id !== 'back'));
  const clip = svg('clipPath', { id: 'outline' }, svg('path', { d: HALF }), svg('path', { d: HALF, transform: 'translate(240 0) scale(-1 1)' }));
  $('body').setAttribute('viewBox', '30 0 350 532');
  const focused = document.activeElement?.dataset?.place;
  $('body').replaceChildren(svg('defs', {}, clip), ...shown.map(([id, p]) => {
    const count = SYMPTOMS.filter((s) => p.areas.includes(s.area) && picked[s.id]).length;
    const y = LABEL_Y[id];
    const g = svg('g', { role: 'button', tabindex: 0, 'data-place': id, 'aria-label': count ? `${p.label}, ${count} chosen` : p.label, 'aria-pressed': place === id, class: place === id ? 'on' : '' },
      svg('g', { 'clip-path': 'url(#outline)' }, ...p.bands.map(([x, top, w, h]) => svg('rect', { class: 'skin', x, y: top + 1.5, width: w, height: h - 3 }))),
      svg('path', { class: 'lead-line', d: `M${p.at[0]} ${p.at[1]}L222 ${y}`, fill: 'none' }),
      svg('rect', { x: 218, y: y - 21, width: 162, height: 42, fill: 'transparent' }));
    const t = svg('text', { x: 228, y: y + 6 }); t.textContent = p.label; g.append(t);
    if (count) { const [bx, by, bw, bh] = p.bands.at(-1); const cx = id === 'arms' ? 181 : id === 'legs' ? 140 : bx + bw / 2, cy = id === 'legs' ? 330 : id === 'arms' ? 170 : by + bh / 2; const n = svg('text', { class: 'number', x: cx, y: cy + 5 }); n.textContent = count; g.append(svg('circle', { class: 'count', cx, cy, r: id === 'throat' ? 9 : 12 }), n); }
    const go = () => { choose(id); toList(); };
    g.onclick = go; g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    return g;
  }));
  if (focused) $('body').querySelector(`[data-place=${focused}]`)?.focus();
  $('flip').lastElementChild.textContent = rear ? 'Show the front' : 'Show the back';
}
const toList = () => { if (innerWidth <= 720) $('list').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); };
$('flip').onclick = () => { rear = !rear; drawBody(); };

/* ---------- symptoms ---------- */
function choose(id) { place = id; $('find').value = ''; draw(); }
// Everyday words for symptoms the list names differently.
const ALSO = { temperature: 'fever', bukhar: 'fever', loose: 'diarrhoea', motions: 'diarrhoea', acidity: 'heartburn', gas: 'gas', stomach: 'belly', tummy: 'belly', abdomen: 'belly', abdominal: 'belly', urine: 'pee', urinating: 'pee', stool: 'poo', nausea: 'feeling sick', puke: 'vomiting', breathless: 'shortness of breath', breathing: 'shortness of breath', fatigue: 'tiredness', weakness: 'weak', depressed: 'feeling low', jaundice: 'yellow', cold: 'nose', throat: 'throat', itchy: 'itching', palpitations: 'heart', swelling: 'swollen', seizure: 'confusion', diarrhea: 'diarrhoea', body: 'aches' };
function matches() {
  const q = $('find').value.trim().toLowerCase();
  
  const words = q.split(/\s+/).filter((w) => w.length > 1 && !['in', 'my', 'the', 'pain', 'of', 'a'].includes(w));
  const text = (s) => `${s.name} ${AREAS[s.area]} ${s.from.join(' ').replace(/_/g, ' ')}`.toLowerCase();
  const hit = (s, w) => text(s).includes(w) || (ALSO[w] && text(s).includes(ALSO[w]));
  const found = (words.length ? words : [q]).reduce((l, w) => l.filter((s) => hit(s, w)), SYMPTOMS);
  return q.includes('pain') && words.length ? found.sort((a, b) => /pain|ache/i.test(b.name) - /pain|ache/i.test(a.name)) : found;
}
function sections() {
  const searching = $('find').value.trim();
  if (searching) { const found = matches(); return [[found.length ? `Matches for "${searching}"` : `Nothing matches "${searching}"`, found]]; }
  if (place === 'common') return [['Common symptoms', COMMON.map((id) => byId[id])]];
  return (PLACES[place]?.areas || [place]).map((a) => [AREAS[a], SYMPTOMS.filter((s) => s.area === a)]);
}
function draw() {
  const searching = !!$('find').value.trim();
  if (searching) place = ''; else if (!place) place = 'common';
  $('other').replaceChildren(...Object.entries(OTHER).map(([id, text]) => {
    const b = el('button', { type: 'button', textContent: text, onclick: () => choose(id) }); b.setAttribute('aria-pressed', id === place); return b;
  }));
  $('list').replaceChildren(...sections().flatMap(([title, items]) => [el('h2', { textContent: title }),
    items.length ? el('div', { className: 'group' }, ...items.map(row)) : el('p', { textContent: 'Try a simpler word, or tap where it hurts. If it isn\'t listed, ask a doctor.' })]));
  update();
}
function update() { drawBody(); drawChosen(); fillTag(); }
function row(s) {
  const box = el('input', { type: 'checkbox', checked: !!picked[s.id] });
  const line = el('div', { className: 'symptom' }, el('label', {}, box, el('span', { textContent: s.name })));
  const extra = () => {
    line.querySelector('.bad')?.remove(); line.classList.toggle('on', !!picked[s.id]);
    if (!s.grade || !picked[s.id]) return;
    const bad = el('input', { type: 'checkbox', checked: picked[s.id] === 'severe', onchange: () => { picked[s.id] = bad.checked ? 'severe' : 'yes'; fillTag(); } });
    line.append(el('label', { className: 'bad' }, bad, el('span', { textContent: 'It\'s severe' })));
  };
  box.onchange = () => { if (box.checked) picked[s.id] = 'yes'; else delete picked[s.id]; extra(); update(); $('whatproblem').textContent = ''; };
  extra(); return line;
}
function drawChosen() {
  $('chosen').replaceChildren(...Object.keys(picked).map((id) => {
    const b = el('button', { type: 'button', textContent: name(id), onclick: () => { delete picked[id]; draw(); } }); b.setAttribute('aria-label', `Remove ${name(id)}`); return b;
  }));
}
$('find').oninput = draw;
$('check').onclick = () => {
  if (!SYMPTOMS.some((s) => picked[s.id] && !s.background)) { $('whatproblem').textContent = 'Choose at least one symptom.'; return; }
  finish(assess({ symptoms: picked, age: value('age'), days: +value('days'), pregnant: pregnant() }, MODEL));
};

/* ---------- the result ---------- */
const SAY = {
  now: ['Get emergency help now', 'Call 112, or have someone take you to the nearest hospital. Don\'t drive yourself.'],
  today: ['See a doctor today', 'Go to a clinic or hospital today. If you get worse, or any emergency sign starts, call 112.'],
  soon: ['See a doctor in the next few days', 'This doesn\'t look like an emergency, but it should be checked. Go sooner if it gets worse.'],
  home: ['You can probably look after this at home', 'Rest and drink plenty of water. See a doctor if it gets worse, or isn\'t better in a few days.'],
};
const link = (href, textContent) => el('a', { href, textContent, target: '_blank', rel: 'noopener' });
const site = (u) => (u.includes('nhs.uk') ? 'NHS' : u.includes('who.int') ? 'WHO' : 'MedlinePlus');
const block = (title, ...kids) => el('div', { className: 'block' }, el('h2', { textContent: title }), ...kids);

function finish({ level, reasons, conditions }, sign) {
  const [title, advice] = SAY[level];
  const heading = el('h1', { textContent: title }); heading.tabIndex = -1;
  const hero = el('div', { className: 'hero' }, heading, el('p', { textContent: advice }));
  if (level === 'now') hero.append(el('a', { className: 'dial', href: 'tel:112' }, icon('phone'), 'Call 112'));
  const parts = [hero];

  // Directly under the advice, except in an emergency, where nothing should come before calling for help.
  const warning = el('div', { className: 'notdoctor' }, el('h2', { textContent: 'This is not a diagnosis' }), el('p', {}, ...(level === 'now'
    ? ['This is a student project and can be wrong, but don\'t wait to find out. Get help now.']
    : ['This is a student project. No medical professional has checked it, and it can be wrong or miss something serious. ', el('strong', { textContent: 'Don\'t start, stop or change any medicine because of this page. If you\'re worried, see a doctor, whatever it says.' })])));
  warning.setAttribute('role', 'note');
  if (level !== 'now') parts.push(warning);

  const why = sign ? [el('li', { textContent: `You said: ${sign.charAt(0).toLowerCase()}${sign.slice(1)}.` })] : reasons.map((r) => { const li = el('li', {}, `${r.why} `); if (r.source) li.append(link(r.source, site(r.source))); return li; });
  if (why.length) parts.push(block('Why', el('ul', { className: 'why' }, ...why)));
  if (level === 'now') parts.push(warning);
  if (picked.low || picked.anxious) parts.push(block('Talk to someone', el('p', {}, 'Tele MANAS is a free mental health helpline, open day and night. Call ', el('a', { href: 'tel:14416', textContent: '14416' }), '.')));

  if (level !== 'now') {
    const felt = Object.keys(picked);
    parts.push(conditions.length
      ? block('Conditions that share these symptoms', el('p', { textContent: 'Closest first. You may have none of these: many illnesses share symptoms, and yours may not be listed.' }),
        el('div', { className: 'conditions' }, ...conditions.map((c) => el('article', { className: 'condition' }, el('h3', { textContent: c.name }), el('p', { textContent: c.about }),
          el('p', { textContent: `Shares ${c.shared.length} of your ${felt.length}:` }), el('ul', { className: 'match' }, ...c.shared.map((i) => el('li', { textContent: name(i) }))),
          el('p', {}, link(c.link, `Read about it on ${site(c.link)}`))))))
      : block('No clear match', el('p', { textContent: 'These symptoms don\'t point clearly to any of the 36 conditions this checker knows. That doesn\'t mean nothing is wrong.' })));
  }
  const after = el('div', { className: 'after' });
  if (!sign) after.append(el('button', { type: 'button', className: 'plain', onclick: () => show('what') }, icon('arrow-left'), 'Change symptoms'));
  if (level !== 'now') after.append(el('button', { type: 'button', className: 'plain', onclick: () => print() }, icon('printer'), 'Print for the doctor'));
  after.append(sign ? el('button', { type: 'button', className: 'plain', onclick: () => show('first') }, icon('arrow-left'), 'I tapped that by mistake') : el('button', { type: 'button', className: 'plain', textContent: 'Start again', onclick: () => location.reload() }));
  parts.push(after);
  $('result').className = `step ${level}`;
  $('result').replaceChildren(...parts);
  show('result'); tear(level);
}
draw();
