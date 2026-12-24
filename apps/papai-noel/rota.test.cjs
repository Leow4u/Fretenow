const test = require('node:test'), assert = require('node:assert/strict');
const R = require('./rota.js');
const Y = 2026, todas = [...R.PARADAS, ...R.EXTRAS];

test('em toda cidade ele chega entre 0h e 1h15 de 25/12, no horário local', () => {
  for (const c of todas) {
    const s = R.montar(Y, c).find(x => x.casa);
    assert.ok(s, c.n);
    const h = (s.t + c.off * 3600e3 - Date.UTC(Y, 11, 25)) / 3600e3;
    assert.ok(h >= 0 && h <= 1.25, `${c.n}: ${h}`);
  }
});
test('a rota só anda para a frente, com qualquer cidade escolhida', () => {
  for (const c of todas) { const r = R.montar(Y, c); for (let i = 1; i < r.length; i++) assert.ok(r[i].t > r[i - 1].t, `${c.n} @ ${r[i].n}`); }
});
test('escolher uma cidade não muda o horário das outras', () => {
  const a = R.montar(Y), b = R.montar(Y, R.EXTRAS[1]);
  for (const s of a) assert.ok(b.some(x => x.n === s.n && x.t === s.t), s.n);
});
test('fuso fora da lista também funciona', () => {
  const r = R.montar(Y, { n: 'Chatham', p: 'NZ', lat: -44, lon: -176.5, off: 13.75 });
  for (let i = 1; i < r.length; i++) assert.ok(r[i].t > r[i - 1].t);
});
test('fases e virada do ano', () => {
  const r = R.montar(Y);
  assert.equal(R.onde(r, Date.UTC(Y, 11, 1)).fase, 'antes');
  assert.equal(R.onde(r, Date.UTC(Y, 11, 24, 15)).de.n, 'Tóquio');
  assert.equal(R.onde(r, Date.UTC(Y, 11, 25, 20)).fase, 'fim');
  assert.equal(R.ano(Date.UTC(Y, 11, 25, 23)), Y);
  assert.equal(R.ano(Date.UTC(Y, 11, 26)), Y + 1);
});
