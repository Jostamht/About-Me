// Guitarra sintetizada en el navegador (Karplus-Strong). No usa grabaciones ni servicios externos.
// El bolero es una pieza original: progresión en la menor, bajo, arpegio, melodía y maracas.
const Musica = (() => {
  const AFINACION = [40, 45, 50, 55, 59, 64]; // Mi La Re Sol Si Mi, de la más gruesa a la más fina
  // Trastes por cuerda; null = no se toca
  const ACORDES = {
    Am: [null, 0, 2, 2, 1, 0], A7: [null, 0, 2, 0, 2, 0], Dm: [null, null, 0, 2, 3, 1],
    E7: [0, 2, 0, 1, 0, 0], G7: [3, 2, 0, 0, 0, 1], C: [null, 3, 2, 0, 1, 0], F: [1, 3, 3, 2, 1, 1]
  };
  const COMPASES = ['Am', 'Am', 'Dm', 'Dm', 'E7', 'E7', 'Am', 'A7', 'Dm', 'G7', 'C', 'F', 'Dm', 'E7', 'Am', 'E7'];
  // [tiempo dentro del compás, nota MIDI]
  const MELODIA = [
    [[1, 76], [2.5, 74], [3, 72]], [[0, 71], [.5, 72], [1, 69]], [[1, 77], [2.5, 76], [3, 74]], [[0, 72], [.5, 74], [1, 69]],
    [[1, 74], [2, 71], [2.5, 72], [3, 74]], [[0, 76], [1.5, 74], [2, 71], [3, 68]], [[0, 69]], [[1, 73], [2, 76], [3, 79]],
    [[0, 77], [2.5, 76], [3, 74]], [[0, 74], [1, 71], [2, 74], [3, 77]], [[0, 76], [2.5, 74], [3, 72]], [[0, 72], [1, 69], [2, 72], [3, 76]],
    [[0, 74], [1.5, 77], [2, 76], [3, 74]], [[0, 76], [1, 68], [2, 71], [3, 74]], [[0, 72], [1, 69]], [[2, 71], [3, 74]]
  ];
  const NEGRA = 60 / 92;

  // Lista de notas de una vuelta completa: {t, midi, cuerda, vol} o {t, maraca, vol}
  const PARTITURA = [];
  COMPASES.forEach((nombre, c) => {
    const acorde = ACORDES[nombre], t0 = c * 4;
    const sonantes = acorde.map((f, i) => f === null ? -1 : i).filter(i => i >= 0);
    const [bajo, bajo2] = sonantes;
    const poner = (t, i, vol) => PARTITURA.push({ t: t0 + t, midi: AFINACION[i] + acorde[i], cuerda: i, vol });
    poner(0, bajo, .8); poner(2, bajo2, .6); poner(3, bajo, .6);
    [[.5, 3], [1, 4], [1.5, 5], [2.5, 4], [3.5, 3]].forEach(([t, i]) => poner(t, i, .32));
    MELODIA[c].forEach(([t, midi]) => PARTITURA.push({ t: t0 + t, midi, cuerda: midi >= 74 ? 5 : 4, vol: .62 }));
    for (let k = 0; k < 8; k++) PARTITURA.push({ t: t0 + k / 2, maraca: true, vol: k % 2 ? .035 : .06 });
  });
  PARTITURA.sort((a, b) => a.t - b.t);
  const VUELTA = COMPASES.length * 4;

  function cuerdaPulsada(ctx, midi) {
    const sr = ctx.sampleRate, hz = 440 * 2 ** ((midi - 69) / 12);
    const periodo = sr / hz - .5, n = Math.floor(periodo), frac = periodo - n;
    const largo = Math.floor(sr * 2.6), buffer = ctx.createBuffer(1, largo, sr), y = buffer.getChannelData(0);
    // Ruido suavizado: suena a nylon y no a metal
    let previo = 0;
    for (let i = 0; i <= n; i++) { previo = .55 * previo + .45 * (Math.random() * 2 - 1); y[i] = previo; }
    const caida = Math.pow(.001, 1 / (hz * 2.8));
    for (let i = n + 2; i < largo; i++) {
      const a = y[i - n] * (1 - frac) + y[i - n - 1] * frac;
      const b = y[i - n - 1] * (1 - frac) + (y[i - n - 2] || 0) * frac;
      y[i] += caida * .5 * (a + b);
    }
    let pico = 0;
    for (const v of y) pico = Math.max(pico, Math.abs(v));
    for (let i = 0; i < largo; i++) y[i] = y[i] / pico * Math.min(1, (largo - i) / (sr * .2));
    return buffer;
  }

  function crear(ctx) {
    const salida = ctx.createGain(), filtro = ctx.createBiquadFilter(), compresor = ctx.createDynamicsCompressor();
    filtro.type = 'lowpass'; filtro.frequency.value = 4200;
    salida.gain.value = .5;
    salida.connect(filtro).connect(compresor).connect(ctx.destination);
    const notas = new Map();
    const ruido = ctx.createBuffer(1, ctx.sampleRate * .05, ctx.sampleRate), r = ruido.getChannelData(0);
    for (let i = 0; i < r.length; i++) r[i] = (Math.random() * 2 - 1) * (1 - i / r.length) ** 3;
    return {
      sonar(nota, cuando, destino = salida) {
        const fuente = ctx.createBufferSource(), vol = ctx.createGain();
        if (nota.maraca) fuente.buffer = ruido;
        else {
          if (!notas.has(nota.midi)) notas.set(nota.midi, cuerdaPulsada(ctx, nota.midi));
          fuente.buffer = notas.get(nota.midi);
        }
        vol.gain.value = nota.vol;
        fuente.connect(vol).connect(destino);
        fuente.start(cuando);
      },
      canal() { const g = ctx.createGain(); g.connect(salida); return g; }
    };
  }

  let ctx, guitarra, reloj = null, canal = null, pendientes = [];
  const oyentes = { cuerda: () => {}, estado: () => {} };
  function preparar() {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); guitarra = crear(ctx); }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function parar() {
    if (!reloj) return;
    clearInterval(reloj); reloj = null;
    pendientes.forEach(clearTimeout); pendientes = [];
    canal.gain.setTargetAtTime(0, ctx.currentTime, .08);
    oyentes.estado(false);
  }
  function tocar() {
    preparar();
    canal = guitarra.canal();
    const inicio = ctx.currentTime + .15;
    let i = 0, vuelta = 0;
    const agendar = () => {
      for (;;) {
        const nota = PARTITURA[i], cuando = inicio + (vuelta * VUELTA + nota.t) * NEGRA;
        // El margen cubre las pestañas en segundo plano, donde el reloj va a 1 por segundo
        if (cuando > ctx.currentTime + 1.5) break;
        guitarra.sonar(nota, cuando, canal);
        if (!nota.maraca) pendientes.push(setTimeout(() => oyentes.cuerda(nota.cuerda, nota.vol), Math.max(0, cuando - ctx.currentTime) * 1000));
        if (++i === PARTITURA.length) { i = 0; vuelta++; }
      }
      if (pendientes.length > 200) pendientes = pendientes.slice(-60);
    };
    reloj = setInterval(agendar, 200);
    agendar();
    oyentes.estado(true);
  }
  return {
    ACORDES, PARTITURA, VUELTA, NEGRA, crear, oyentes,
    alternar() { reloj ? parar() : tocar(); },
    pulsar(cuerda, acorde) {
      const traste = ACORDES[acorde][cuerda];
      if (traste === null) return false;
      preparar();
      guitarra.sonar({ midi: AFINACION[cuerda] + traste, vol: .7 }, ctx.currentTime);
      return true;
    }
  };
})();
