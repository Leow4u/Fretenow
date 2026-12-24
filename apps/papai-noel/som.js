// Todo o som é sintetizado aqui, sem gravações. Melodias em domínio público:
// "Jingle Bells" (Pierpont, 1857), "Noite Feliz" (Gruber, 1818) e "Deck the Halls" (tradicional galesa).
window.CriaSom = function (ac) {
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = m => 440 * 2 ** ((m - 69) / 12);
  const nota = s => 12 * (+s.at(-1) + 1) + N[s[0]] + (s[1] === '#' ? 1 : 0);
  const mel = s => s.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); return [n === '-' ? null : nota(n), +(d || 1)]; });
  const ACORDE = { C: [48, 52, 55], F: [53, 57, 60], G: [43, 50, 55] };
  const jb = 'E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 ';
  const nf = 'G4:1.5 A4:.5 G4 E4:3 ', dh = 'G5:1.5 F5:.5 E5 D5 C5 D5 E5 C5 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5 B4 C5:2 ';
  const MUSICAS = {
    jingle: { bpm: 168, comp: 4, m: mel(jb + 'E5 D5 D5 E5 D5:2 G5:2 ' + jb + 'G5 G5 F5 D5 C5:4'), a: 'CCCCFCGGCCCCFCGC' },
    noite: { bpm: 92, comp: 3, m: mel(nf + nf + 'D5:2 D5 B4:3 C5:2 C5 G4:3 ' + ('A4:2 A4 C5:1.5 B4:.5 A4 ' + nf).repeat(2) + 'D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:.5 D4 C4:6'), a: 'CCCCGGCCFFCCFFCCGGCCCGCC' },
    salao: { bpm: 152, comp: 4, m: mel(dh + dh + 'D5:1.5 E5:.5 F5 D5 E5:1.5 F5:.5 G5 D5 E5:.5 F#5:.5 G5 A5:.5 B5:.5 C6 B5 A5 G5:2 G5:1.5 F5:.5 E5 D5 C5 D5 E5 C5 A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5 E5 D5 C5:2'), a: 'CCGCCCGCGCCGCCFC' },
  };
  // mesa: música, ambiente e efeitos, com um salão de reverberação
  const mestre = ac.createGain(), comp = ac.createDynamicsCompressor(), eco = ac.createConvolver(), ecoG = ac.createGain();
  mestre.gain.value = 1.9; comp.threshold.value = -14; comp.ratio.value = 5; mestre.connect(comp).connect(ac.destination);
  const sr = ac.sampleRate, imp = ac.createBuffer(2, sr * 2.2, sr); for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
  eco.buffer = imp; ecoG.gain.value = .3; eco.connect(ecoG).connect(mestre);
  const bus = v => { const g = ac.createGain(); g.gain.value = v; g.connect(mestre); g.connect(eco); return g; };
  const musica = bus(.55), chegada = bus(.8), fx = bus(.8), guizo = bus(.5), vento = ac.createGain(); vento.gain.value = 0; vento.connect(mestre);
  const ruido = ac.createBuffer(1, sr * 4, sr); { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  function tom(t, f, dur, v, saida, tipo = 'sine', ate, ataque = .004) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(saida); o.start(t); o.stop(t + dur + .02);
  }
  const caixinha = (t, m, v, s) => { const f = hz(m); tom(t, f, 1.7, v, s); tom(t, f * 2, .9, v * .3, s); tom(t, f * 4.02, .35, v * .16, s); tom(t, f * 6.7, .09, v * .1, s); };
  function guizos(t, v, s = guizo) { // sininhos do arreio: chiado agudo com parciais metálicas
    const b = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); b.buffer = ruido; f.type = 'bandpass'; f.frequency.value = 7600; f.Q.value = 2.4;
    g.gain.setValueAtTime(v * .7, t); g.gain.exponentialRampToValueAtTime(.0001, t + .13); b.connect(f).connect(g).connect(s); b.start(t, Math.random() * 3, .15);
    for (const p of [3520, 4310, 5480, 6890]) tom(t, p * (1 + Math.random() * .012), .2, v * .13, s);
  }
  function toca(nome, t0, saida) {
    const { bpm, comp: c, m, a } = MUSICAS[nome], b = 60 / bpm; let t = t0;
    for (const [n, d] of m) { if (n) caixinha(t, n + 12, .2, saida); t += d * b; }
    [...a].forEach((k, i) => { const x = t0 + i * c * b, ac3 = ACORDE[k];
      for (let j = 0; j < c; j++) caixinha(x + j * b, ac3[j === 0 ? 0 : c === 3 ? j : [0, 1, 2, 1][j]] + 12, j ? .05 : .085, saida);
      for (const n of ac3) tom(x, hz(n + 12), c * b * 1.25, .02, saida, 'triangle', 0, .25); });
    return t;
  }
  const api = { MUSICAS, toca, guizos, mestre, musica, chegada };

  // efeitos
  const E = {
    toque: t => tom(t, 1250, .07, .07, fx, 'sine', 1700),
    parada: t => [84, 88, 91].forEach((n, i) => caixinha(t + i * .09, n, .1, fx)),
    apronta: t => { [[0, 190, 120], [.17, 230, 105], [.36, 165, 80]].forEach(([d, a, b]) => { tom(t + d, a, .16, .16, fx, 'sawtooth', b, .02); tom(t + d, a * 2.5, .12, .06, fx, 'square', b * 2, .02); }); }, // resmungo
    pegou: t => { tom(t, 320, .13, .3, fx, 'sine', 1150); [79, 84, 88, 91, 96].forEach((n, i) => caixinha(t + .1 + i * .075, n, .15, fx)); },
    fugiu: t => [0, .15, .3, .45].forEach((d, i) => tom(t + d, 520 - i * 70, .14, .14, fx, 'triangle', 400 - i * 70, .01)),
    copiloto: t => [72, 76, 79, 84, 79, 84, 88, 91].forEach((n, i) => { caixinha(t + i * .13, n + 12, .18, fx); guizos(t + i * .13, .3, fx); }),
    decola: t => { const b = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); b.buffer = ruido; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(250, t); f.frequency.exponentialRampToValueAtTime(2600, t + .9); f.frequency.exponentialRampToValueAtTime(400, t + 1.7); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.4, t + .7); g.gain.exponentialRampToValueAtTime(.0001, t + 1.7); b.connect(f).connect(g).connect(fx); b.start(t); b.stop(t + 1.8); },
  };
  api.efeito = n => { if (ac.state === 'running') E[n](ac.currentTime + .01); };
  api.efeitoEm = (n, t) => E[n](t);

  // ao vivo: agenda um pouco à frente do relógio de áudio
  let fim = 0, i = 0, passo = 0, batida = 0, timer = 0, ventoOn = false, voando = false, noChao = null;
  const ORDEM = ['jingle', 'noite', 'salao'];
  function agenda() {
    if (ac.state !== 'running') return; const t = ac.currentTime;
    if (t > fim - .3) fim = toca(ORDEM[i++ % 3], Math.max(t + .15, fim + 2.5), musica);
    if (batida < t) batida = t + .05;
    while (batida < t + .5) { if (voando) guizos(batida, [.5, .16, .3, .16][passo % 4] * (.85 + Math.random() * .3)); passo++; batida += .19; }
  }
  api.liga = async () => {
    await ac.resume(); clearInterval(timer); timer = setInterval(agenda, 150); agenda();
    if (!ventoOn) { ventoOn = true; const b = ac.createBufferSource(), f = ac.createBiquadFilter(), l = ac.createOscillator(), lg = ac.createGain(); b.buffer = ruido; b.loop = true; f.type = 'lowpass'; f.frequency.value = 420; l.frequency.value = .09; lg.gain.value = 190; l.connect(lg).connect(f.frequency); b.connect(f).connect(vento); b.start(); l.start(); vento.gain.setTargetAtTime(.05, ac.currentTime, 1.5); }
  };
  api.desliga = () => { clearInterval(timer); return ac.suspend(); };
  api.voando = v => voando = v;
  api.chegou = () => { if (ac.state !== 'running') return; const t = ac.currentTime; musica.gain.setTargetAtTime(0, t, .25); chegada.gain.cancelScheduledValues(t); chegada.gain.setValueAtTime(.8, t); if (noChao && t < noChao) return; E.decola(t); for (let k = 0; k < 10; k++) guizos(t + .2 + k * .15, .6, fx); noChao = toca('noite', t + 1.9, chegada); };
  api.segue = () => { const t = ac.currentTime; chegada.gain.setTargetAtTime(0, t, .3); musica.gain.setTargetAtTime(.55, t + .6, .8); noChao = null; };
  return api;
};
