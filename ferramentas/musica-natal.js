/* Gera a música de Natal do site (assets/musica-natal.mp3).
   Jingle Bells (domínio público), arranjo próprio sintetizado com Web Audio:
   celesta, glockenspiel, cordas, contrabaixo, pizzicato, guizos e bateria de vassourinha.
   O site toca o arquivo pronto (leve até em celular fraco); este código só serve para
   gravar o arquivo de novo se o arranjo mudar. Uso, no console de uma página qualquer:
     const audio = await renderizarMusica(44100);   // AudioBuffer com uma volta inteira
     const wav = paraWav(audio);                      // Blob WAV
   e depois converter para MP3 (por exemplo com ffmpeg). */
async function renderizarMusica(taxa = 44100) {
  // ----- partitura -----
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = (nome, tom = 0) => {
    const m = /^([A-G])(#?)(\d)$/.exec(nome);
    const midi = 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] ? 1 : 0) + tom;
    return 440 * 2 ** ((midi - 69) / 12);
  };
  const ESCALA = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  // a nota uma terça abaixo, dentro de dó maior (segunda voz do refrão)
  const terca = (nome) => {
    const i = ESCALA.indexOf(nome[0]); const o = +nome.slice(-1);
    return ESCALA[(i + 5) % 7] + (i < 2 ? o - 1 : o);
  };

  const EV = []; // { b: batida, tipo, f: frequência ou lista, d: duração em batidas, v: volume }
  const add = (b, tipo, f, d, v = 1) => EV.push({ b, tipo, f, d, v });

  function melodia(inicio, notas, tom, { segunda = false, glock = false, v = 1 } = {}) {
    let b = inicio;
    notas.forEach(([n, d]) => {
      add(b, 'celesta', freq(n, tom), d, v);
      if (segunda) add(b, 'celesta2', freq(terca(n), tom), d, v * 0.55);
      if (glock) add(b, 'glock', freq(n, tom + 12), d, v * 0.5);
      b += d;
    });
  }

  const ACORDE = {
    C: { baixo: ['C3', 'G2'], pad: ['C4', 'E4', 'G4'], pizz: ['E4', 'G4', 'C5'] },
    Am: { baixo: ['A2', 'E3'], pad: ['A3', 'C4', 'E4'], pizz: ['C4', 'E4', 'A4'] },
    F: { baixo: ['F2', 'C3'], pad: ['A3', 'C4', 'F4'], pizz: ['F4', 'A4', 'C5'] },
    G: { baixo: ['G2', 'D3'], pad: ['B3', 'D4', 'G4'], pizz: ['D4', 'G4', 'B4'] },
    G7: { baixo: ['G2', 'D3'], pad: ['B3', 'F4', 'G4'], pizz: ['D4', 'F4', 'B4'] },
    D7: { baixo: ['D3', 'A2'], pad: ['C4', 'F#4', 'A4'], pizz: ['F#4', 'A4', 'C5'] },
  };
  // estilo: quanto mais para o fim, mais cheio
  function acompanhar(compasso, acordes, tom, estilo) {
    acordes.forEach((nome, i) => {
      const a = ACORDE[nome]; const b = (compasso + i) * 4;
      const proximo = acordes[i + 1];
      add(b, 'pad', a.pad.map((n) => freq(n, tom)), 4, estilo === 'intro' ? 0.6 : 1);
      if (estilo !== 'intro') {
        add(b, 'baixo', freq(a.baixo[0], tom), 1.6);
        add(b + 2, 'baixo', freq(a.baixo[1], tom), 1.2);
        // nota de passagem levando ao próximo acorde
        if (proximo && proximo !== nome) add(b + 3.5, 'baixo', freq(a.baixo[1], tom) * 2 ** (-2 / 12), 0.5, 0.7);
        add(b + 1, 'pizz', a.pizz.map((n) => freq(n, tom)), 0.5, estilo === 'refrao' ? 1 : 0.7);
        add(b + 3, 'pizz', a.pizz.map((n) => freq(n, tom)), 0.5, estilo === 'refrao' ? 1 : 0.7);
        add(b + 1, 'caixa', 0, 0, estilo === 'refrao' ? 1 : 0.7);
        add(b + 3, 'caixa', 0, 0, estilo === 'refrao' ? 1 : 0.7);
        add(b, 'bumbo', 0, 0, 1);
        if (estilo === 'refrao') add(b + 2, 'bumbo', 0, 0, 0.8);
      }
      for (let k = 0; k < 8; k++) add(b + k / 2, 'guizo', 0, 0, (k % 2 ? 0.55 : 1) * (estilo === 'intro' ? 0.7 : 1));
    });
  }

  const ESTROFE = [
    ['G4', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['G4', 3], ['G4', .5], ['G4', .5],
    ['G4', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['A4', 4],
    ['A4', 1], ['F5', 1], ['E5', 1], ['D5', 1], ['B4', 4],
    ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['E5', 4],
    ['G4', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['G4', 4],
    ['G4', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['A4', 3], ['A4', 1],
    ['A4', 1], ['F5', 1], ['E5', 1], ['D5', 1], ['G5', 1], ['G5', 1], ['G5', 1], ['G5', 1],
    ['A5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 2], ['G4', 2],
  ];
  const SINOS = [['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', .5], ['E5', 4]];
  const DIVERSAO = [['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5], ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2]];
  const FIM = [['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5], ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4]];
  const REFRAO = [...SINOS, ...DIVERSAO, ...SINOS, ...FIM];
  const ACORDES_ESTROFE = ['C', 'C', 'C', 'F', 'F', 'G', 'G', 'C', 'C', 'C', 'C', 'F', 'F', 'G', 'G', 'G7'];
  const ACORDES_REFRAO = ['C', 'C', 'C', 'C', 'F', 'C', 'D7', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G7', 'C'];

  // 1) introdução: celesta em arpejos sobre C – Am – F – G
  const ARPEJOS = { C: ['C5', 'E5', 'G5', 'C6'], Am: ['A4', 'C5', 'E5', 'A5'], F: ['F4', 'A4', 'C5', 'F5'], G: ['G4', 'B4', 'D5', 'G5'] };
  ['C', 'Am', 'F', 'G'].forEach((nome, c) => {
    const notas = ARPEJOS[nome];
    for (let k = 0; k < 8; k++) add(c * 4 + k / 2, 'celesta', freq(notas[[0, 1, 2, 3, 2, 1, 2, 3][k]]), 0.5, 0.55);
  });
  acompanhar(0, ['C', 'Am', 'F', 'G'], 0, 'intro');
  add(15, 'caixa', 0, 0, 0.6); add(15.5, 'caixa', 0, 0, 0.8);
  // 2) estrofe
  melodia(16, ESTROFE, 0);
  acompanhar(4, ACORDES_ESTROFE, 0, 'estrofe');
  // 3) refrão duas vezes: a segunda com segunda voz e glockenspiel
  melodia(80, REFRAO, 0, { glock: true });
  acompanhar(20, ACORDES_REFRAO, 0, 'refrao');
  melodia(144, REFRAO, 0, { segunda: true, glock: true });
  acompanhar(36, ACORDES_REFRAO, 0, 'refrao');
  // 4) refrão um tom acima, com tudo
  add(206, 'bumbo', 0, 0, 0.8); add(207, 'caixa', 0, 0, 0.9); add(207.5, 'caixa', 0, 0, 1);
  melodia(208, REFRAO, 2, { segunda: true, glock: true, v: 1.05 });
  acompanhar(52, ACORDES_REFRAO, 2, 'refrao');
  // 5) final: "jingle all the way" devagar e um acorde que soa até sumir
  melodia(272, [['F5', 1], ['F5', 1], ['G5', 1], ['G5', 1], ['C6', 4]], 2, { segunda: true, glock: true });
  acompanhar(68, ['G7', 'C'], 2, 'estrofe');
  for (let k = 0; k < 6; k++) add(280 + k / 3, 'glock', freq(['C5', 'E5', 'G5', 'C6', 'E6', 'G6'][k], 2), 2, 0.5);
  const VOLTA = 70 * 4 + 4; // 70 compassos + 1 de respiro antes de recomeçar
  EV.sort((a, b) => a.b - b.b);

  const BATIDA = 60 / 138;
  const BALANCO = 0.06; // colcheias levemente "suingadas"


  // ----- som -----
  const novoBuffer = (canais, tamanho) => new AudioBuffer({ numberOfChannels: canais, length: tamanho, sampleRate: taxa });
  const impulso = novoBuffer(2, Math.floor(taxa * 2.6));
  for (let c = 0; c < 2; c++) {
    const d = impulso.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  }
  const ruido = novoBuffer(1, taxa);
  const dr = ruido.getChannelData(0);
  for (let i = 0; i < dr.length; i++) dr[i] = Math.random() * 2 - 1;

  // uma volta inteira + 3s para o eco do fim, que é somado de volta no começo (loop sem emenda)
  const duracao = VOLTA * BATIDA;
  const ac = new OfflineAudioContext(2, Math.ceil((duracao + 3) * taxa), taxa);
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
  const mestre = ac.createGain(); mestre.gain.value = 0.5;
  mestre.connect(comp).connect(ac.destination);
  const reverb = ac.createConvolver(); reverb.buffer = impulso;
  const molhado = ac.createGain(); molhado.gain.value = 0.55;
  reverb.connect(molhado).connect(mestre);
  const faixa = (pan, envio) => {
    const g = ac.createGain();
    const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p);
    p.connect(mestre);
    const e = ac.createGain(); e.gain.value = envio; p.connect(e).connect(reverb);
    return g;
  };
  const faixas = {
    celesta: faixa(0.05, 0.35), celesta2: faixa(-0.3, 0.4), glock: faixa(0.35, 0.45),
    pad: faixa(0, 0.5), baixo: faixa(0, 0.06), pizz: faixa(-0.2, 0.25),
    guizo: faixa(0.4, 0.2), bateria: faixa(0, 0.12),
  };
  const env = (g, t, pico, ataque, fim) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + fim);
  };
  const osc = (tipo, f, t, fim, destino) => {
    const o = ac.createOscillator(); o.type = tipo; o.frequency.value = f;
    o.connect(destino); o.start(t); o.stop(t + fim + 0.05); return o;
  };

  // celesta: FM com brilho no ataque que vai amaciando
  function celesta(t, f, d, v, destino) {
    const fim = Math.max(1.1, d * BATIDA * 1.6);
    const g = ac.createGain(); env(g, t, 0.2 * v, 0.004, fim); g.connect(destino);
    const portadora = osc('sine', f, t, fim, g);
    const mod = ac.createGain();
    mod.gain.setValueAtTime(f * 1.4, t); mod.gain.exponentialRampToValueAtTime(f * 0.08, t + 0.35);
    mod.connect(portadora.frequency);
    osc('sine', f * 3, t, fim, mod);
    const brilho = ac.createGain(); env(brilho, t, 0.05 * v, 0.002, 0.25); brilho.connect(destino);
    osc('sine', f * 4, t, 0.25, brilho);
  }
  function glock(t, f, v) {
    const g = ac.createGain(); env(g, t, 0.12 * v, 0.002, 1.3); g.connect(faixas.glock);
    osc('sine', f, t, 1.3, g);
    const p = ac.createGain(); env(p, t, 0.035 * v, 0.002, 0.4); p.connect(faixas.glock);
    osc('sine', f * 2.76, t, 0.4, p);
  }
  // cordas de fundo: serras levemente desafinadas, filtradas, entrando devagar
  function pad(t, notas, d, v) {
    const dur = d * BATIDA;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.022 * v, t + 0.35);
    g.gain.setValueAtTime(0.022 * v, t + dur - 0.05);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.4);
    const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 1300; filtro.Q.value = 0.4;
    filtro.connect(g).connect(faixas.pad);
    notas.forEach((f) => [-7, 7].forEach((c) => { osc('sawtooth', f, t, dur + 0.4, filtro).detune.value = c; }));
  }
  // contrabaixo dedilhado
  function baixo(t, f, d, v) {
    const fim = d * BATIDA * 0.95;
    const g = ac.createGain(); env(g, t, 0.36 * v, 0.008, fim);
    const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass';
    filtro.frequency.setValueAtTime(1100, t); filtro.frequency.exponentialRampToValueAtTime(380, t + 0.25);
    filtro.connect(g).connect(faixas.baixo);
    osc('triangle', f, t, fim, filtro); osc('sine', f / 2, t, fim, filtro);
  }
  function pizz(t, notas, v) {
    const g = ac.createGain(); env(g, t, 0.05 * v, 0.004, 0.22);
    const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 2600;
    filtro.connect(g).connect(faixas.pizz);
    notas.forEach((f) => osc('triangle', f, t, 0.22, filtro));
  }
  function barulho(t, dur, filtros, pico, decai, destino) {
    const s = ac.createBufferSource(); s.buffer = ruido;
    let no = s;
    filtros.forEach(([tipo, f, q]) => { const b = ac.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; no.connect(b); no = b; });
    const g = ac.createGain(); env(g, t, pico, 0.002, decai);
    no.connect(g).connect(destino);
    s.start(t, Math.random() * 0.8); s.stop(t + dur);
  }
  // guizos de trenó: três batidinhas metálicas quase juntas
  function guizo(t, v) {
    for (let k = 0; k < 3; k++) barulho(t + k * 0.011, 0.1, [['highpass', 6500, 0.7], ['bandpass', 9800, 1.4]], 0.09 * v * (1 - k * 0.25), 0.07, faixas.guizo);
  }
  function bumbo(t, v) {
    const g = ac.createGain(); env(g, t, 0.5 * v, 0.003, 0.32); g.connect(faixas.bateria);
    const o = osc('sine', 120, t, 0.32, g);
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  }
  // caixa com vassourinha
  function caixa(t, v) {
    barulho(t, 0.2, [['bandpass', 2200, 0.6]], 0.11 * v, 0.17, faixas.bateria);
  }

  function tocarEvento(e, t) {
    switch (e.tipo) {
      case 'celesta': return celesta(t, e.f, e.d, e.v, faixas.celesta);
      case 'celesta2': return celesta(t, e.f, e.d, e.v, faixas.celesta2);
      case 'glock': return glock(t, e.f, e.v);
      case 'pad': return pad(t, e.f, e.d, e.v);
      case 'baixo': return baixo(t, e.f, e.d, e.v);
      case 'pizz': return pizz(t, e.f, e.v);
      case 'guizo': return guizo(t, e.v);
      case 'bumbo': return bumbo(t, e.v);
      case 'caixa': return caixa(t, e.v);
    }
  }

  EV.forEach((e) => tocarEvento(e, (e.b + (e.b % 1 === 0.5 ? BALANCO : 0)) * BATIDA));
  const bruto = await ac.startRendering();
  // dobra a cauda do fim sobre o começo: no loop, o eco do último acorde continua natural
  const n = Math.round(duracao * taxa);
  const final = novoBuffer(2, n);
  for (let c = 0; c < 2; c++) {
    const o = bruto.getChannelData(c), d = final.getChannelData(c);
    d.set(o.subarray(0, n));
    for (let i = n; i < o.length; i++) d[i - n] += o[i];
  }
  return final;
}

function paraWav(buf) {
  const canais = buf.numberOfChannels, n = buf.length, taxa = buf.sampleRate;
  const dados = new DataView(new ArrayBuffer(44 + n * canais * 2));
  const txt = (o, s) => [...s].forEach((c, i) => dados.setUint8(o + i, c.charCodeAt(0)));
  txt(0, 'RIFF'); dados.setUint32(4, 36 + n * canais * 2, true); txt(8, 'WAVE'); txt(12, 'fmt ');
  dados.setUint32(16, 16, true); dados.setUint16(20, 1, true); dados.setUint16(22, canais, true);
  dados.setUint32(24, taxa, true); dados.setUint32(28, taxa * canais * 2, true);
  dados.setUint16(32, canais * 2, true); dados.setUint16(34, 16, true); txt(36, 'data');
  dados.setUint32(40, n * canais * 2, true);
  const ch = [...Array(canais)].map((_, c) => buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < canais; c++) {
    const v = Math.max(-1, Math.min(1, ch[c][i]));
    dados.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2;
  }
  return new Blob([dados], { type: 'audio/wav' });
}
