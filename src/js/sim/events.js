// Events and omens drawn from Roman history. Each offers choices with real tradeoffs.
import { RES } from './data.js';

export const EVENTS = [
  { id: 'sabines', age: [0, 0], once: true, minPop: 15, date: { en: 'c. 750 BC', es: 'c. 750 a. C.' },
    title: { en: 'The Sabine War', es: 'La guerra sabina' },
    text: { en: 'King Titus Tatius and the Sabines march on the young city. Legend says the Sabine women threw themselves between the armies.',
            es: 'El rey Tito Tacio y los sabinos marchan contra la joven ciudad. Cuenta la leyenda que las sabinas se interpusieron entre los ejércitos.' },
    choices: [
      { label: { en: 'Unite the peoples (share the rule)', es: 'Unir los pueblos (compartir el trono)' }, fx: { pop: 8, food: -20, happy: -5 } },
      { label: { en: 'Pay tribute in grain', es: 'Pagar tributo en grano' }, fx: { food: -40 } },
      { label: { en: 'Fight at the Capitoline', es: 'Luchar en el Capitolio' }, fx: { pop: -4, wood: 15, happy: 8 } },
    ] },
  { id: 'lupercalia', age: [0, 3], minPop: 10, date: { en: '15 February', es: '15 de febrero' },
    title: { en: 'Lupercalia', es: 'Lupercales' },
    text: { en: 'At the cave where the she-wolf nursed Romulus and Remus, the Luperci run the bounds of the Palatine.',
            es: 'En la cueva donde la loba amamantó a Rómulo y Remo, los lupercos recorren los límites del Palatino.' },
    choices: [
      { label: { en: 'Hold a great feast (−25 food)', es: 'Celebrar un gran festín (−25 comida)' }, fx: { food: -25, happy: 14 } },
      { label: { en: 'A modest rite', es: 'Un rito modesto' }, fx: { happy: 3 } },
    ] },
  { id: 'flood', age: [0, 6], minPop: 12, date: { en: 'recurring; great floods 414 BC, 54 BC', es: 'recurrente; grandes crecidas 414 a. C., 54 a. C.' },
    title: { en: 'The Tiber floods', es: 'El Tíber se desborda' },
    text: { en: 'Pater Tiberinus rises over his banks and the lowlands are under water.',
            es: 'El padre Tíber sale de su cauce y las tierras bajas quedan anegadas.' },
    choices: [
      { label: { en: 'Save the granaries (−wood)', es: 'Salvar los graneros (−madera)' }, fx: { wood: -20, food: -10 } },
      { label: { en: 'Let the waters pass', es: 'Dejar pasar las aguas' }, fx: { food: -45, happy: -4 } },
    ] },
  { id: 'harvest', age: [0, 6], minPop: 8, date: { en: 'Consualia, 21 August', es: 'Consualia, 21 de agosto' },
    title: { en: 'A bountiful harvest', es: 'Una cosecha abundante' },
    text: { en: 'Consus, god of the stored grain, has blessed the fields.',
            es: 'Conso, dios del grano almacenado, ha bendecido los campos.' },
    choices: [
      { label: { en: 'Store it all', es: 'Guardarlo todo' }, fx: { food: 50 } },
      { label: { en: 'Trade the surplus for timber', es: 'Cambiar el excedente por madera' }, fx: { food: 15, wood: 30 } },
    ] },
  { id: 'vestal', age: [0, 1], once: true, minPop: 20, need: 'shrine', date: { en: 'c. 715 BC', es: 'c. 715 a. C.' },
    title: { en: 'Numa and the Vestals', es: 'Numa y las vestales' },
    text: { en: 'The peaceful king Numa Pompilius asks that six Vestal Virgins keep the hearth of Rome alight forever.',
            es: 'El pacífico rey Numa Pompilio pide que seis vírgenes vestales mantengan encendido para siempre el hogar de Roma.' },
    choices: [
      { label: { en: 'Endow the order (−20 stone)', es: 'Dotar la orden (−20 piedra)' }, fx: { stone: -20, happy: 12 } },
      { label: { en: 'Not yet', es: 'Todavía no' }, fx: { happy: -3 } },
    ] },
];

export function stepEvents(s, dt) {
  if (s.flags.happyMod) {
    s.flags.happyMod *= Math.pow(0.5, dt / 90);
    if (Math.abs(s.flags.happyMod) < 0.3) s.flags.happyMod = 0;
  }
  if (s.ev.pending || s.flags.noEvents) return;
  s.ev.next -= dt;
  if (s.ev.next > 0) return;
  const r = mulberryLike(s);
  const pool = EVENTS.filter(e => s.age >= e.age[0] && s.age <= e.age[1]
    && (!e.once || !s.ev.seen[e.id]) && s.pop >= (e.minPop || 0)
    && (!e.need || s.b.some(b => b.k === e.need)) && s.ev.last !== e.id);
  s.ev.next = 75 + r * 60;
  if (!pool.length) return;
  const e = pool[Math.floor(mulberryLike(s) * pool.length)];
  s.ev.pending = e.id;
}

function mulberryLike(s) {
  s.rng = (s.rng * 1664525 + 1013904223) >>> 0;
  return s.rng / 4294967296;
}

export function eventById(id) { return EVENTS.find(e => e.id === id); }

export function chooseEvent(s, i) {
  const e = eventById(s.ev.pending);
  if (!e) { s.ev.pending = null; return false; }
  const c = e.choices[i] || e.choices[0];
  applyFx(s, c.fx);
  s.ev.seen[e.id] = (s.ev.seen[e.id] || 0) + 1;
  s.ev.last = e.id;
  s.ev.pending = null;
  s.feed.push({ t: s.t, key: 'eventDone', args: { id: e.id, i } });
  return true;
}

export function applyFx(s, fx) {
  for (const r of RES) if (fx[r]) s.res[r] = Math.max(0, s.res[r] + fx[r]);
  if (fx.pop) s.pop = Math.max(2, s.pop + fx.pop);
  if (fx.happy) s.flags.happyMod = (s.flags.happyMod || 0) + fx.happy;
}
