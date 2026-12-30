const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const COLORES = ['azul', 'celeste', 'morado', 'turquesa', 'naranja', 'verde'];
const NS = 'http://www.w3.org/2000/svg';

// Dibuja seis cuerdas sobre las filas (o columnas) de un contenedor y las hace vibrar.
function crearCuerdas(caja, vertical) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const filas = [...caja.children];
  const cuerdas = filas.map((fila, i) => {
    const trazo = document.createElementNS(NS, 'path');
    trazo.setAttribute('class', 'trazo ' + COLORES[i]);
    svg.append(trazo);
    return { fila, trazo, amplitud: 0, inicio: 0, centro: 0 };
  });
  caja.prepend(svg);
  caja.classList.add('viva');
  let largo = 0, activo = false;

  function trazar(c, ahora) {
    const t = (ahora - c.inicio) / 1000, a = c.amplitud * Math.exp(-3.2 * t), w = 34;
    const viva = a > .3;
    let d = '';
    const pasos = viva ? 28 : 1;
    for (let k = 0; k <= pasos; k++) {
      const s = k / pasos;
      const off = viva ? a * (Math.sin(Math.PI * s) * Math.cos(w * t) + .35 * Math.sin(2 * Math.PI * s) * Math.cos(2 * w * t)) : 0;
      const p = (s * largo).toFixed(1), q = (c.centro + off).toFixed(1);
      d += (k ? 'L' : 'M') + (vertical ? q + ' ' + p : p + ' ' + q);
    }
    c.trazo.setAttribute('d', d);
    if (!viva) c.amplitud = 0;
    return viva;
  }
  function cuadro(ahora) {
    activo = cuerdas.map(c => c.amplitud ? trazar(c, ahora) : false).some(Boolean);
    if (activo) requestAnimationFrame(cuadro);
  }
  function medir() {
    largo = vertical ? caja.clientHeight : caja.clientWidth;
    svg.setAttribute('viewBox', `0 0 ${caja.clientWidth} ${caja.clientHeight}`);
    cuerdas.forEach(c => {
      c.centro = vertical ? c.fila.offsetLeft + c.fila.offsetWidth / 2 : c.fila.offsetTop + c.fila.offsetHeight / 2;
      trazar(c, performance.now());
    });
  }
  new ResizeObserver(medir).observe(caja);
  medir();
  return {
    pulsar(i, fuerza) {
      if (quieto.matches) return;
      cuerdas[i].amplitud = fuerza;
      cuerdas[i].inicio = performance.now();
      if (!activo) { activo = true; requestAnimationFrame(cuadro); }
    }
  };
}

// Portada: cada cuerda es una sección.
const cajaPortada = document.getElementById('cuerdas');
const portada = crearCuerdas(cajaPortada, false);
[...cajaPortada.querySelectorAll('a')].forEach((a, i) => {
  a.addEventListener('pointerenter', () => portada.pulsar(i, 13));
  a.addEventListener('focus', () => portada.pulsar(i, 13));
});
// Un rasgueo de saludo al cargar
COLORES.forEach((_, i) => setTimeout(() => portada.pulsar(i, 16), 350 + i * 90));

// Sección Música: seis cuerdas para tocar.
const caja = document.getElementById('instrumento');
caja.innerHTML = COLORES.map((_, i) => `<button type="button" aria-label="Cuerda ${6 - i}"></button>`).join('');
const instrumento = crearCuerdas(caja, true);
const botones = [...caja.querySelectorAll('button')];
let acorde = 'Am', ultima = -1;

function tocarCuerda(i) {
  if (Musica.pulsar(i, acorde)) instrumento.pulsar(i, 20);
}
function apagarMudas() {
  botones.forEach((b, i) => {
    const muda = Musica.ACORDES[acorde][i] === null;
    b.disabled = muda;
    caja.querySelectorAll('.trazo')[i].classList.toggle('muda', muda);
  });
}
const cuerdaEn = e => botones.findIndex(b => {
  const r = b.getBoundingClientRect();
  return e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY <= r.bottom;
});
// El navegador solo deja sonar después de un toque; desde ahí basta con pasar el mouse.
let permiso = false;
caja.addEventListener('pointerdown', e => {
  permiso = true;
  if (caja.hasPointerCapture?.(e.pointerId)) caja.releasePointerCapture(e.pointerId);
  ultima = cuerdaEn(e);
  if (ultima >= 0) tocarCuerda(ultima);
});
caja.addEventListener('pointermove', e => {
  const i = cuerdaEn(e);
  if (i === ultima) return;
  // Con movimientos rápidos se saltan cuerdas: se tocan también las del medio
  const desde = ultima < 0 ? i : ultima, paso = Math.sign(i - desde);
  ultima = i;
  if (i < 0) return;
  for (let k = desde === i ? i : desde + paso; ; k += paso) {
    if (permiso) tocarCuerda(k); else instrumento.pulsar(k, 12);
    if (k === i) break;
  }
});
caja.addEventListener('pointerleave', () => { ultima = -1; });
// Teclado: Enter o espacio sobre cada cuerda (detail 0 = no vino del mouse)
caja.addEventListener('click', e => {
  const i = botones.indexOf(e.target);
  if (e.detail === 0 && i >= 0) { permiso = true; tocarCuerda(i); }
});
document.querySelectorAll('[data-acorde]').forEach(b => b.addEventListener('click', () => {
  acorde = b.dataset.acorde;
  permiso = true;
  document.querySelectorAll('[data-acorde]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
  apagarMudas();
  // Rasgueo del acorde elegido
  COLORES.forEach((_, i) => setTimeout(() => tocarCuerda(i), i * 45));
}));
apagarMudas();

// El bolero
const botonesBolero = document.querySelectorAll('[data-bolero]');
botonesBolero.forEach(b => b.addEventListener('click', () => Musica.alternar()));
Musica.oyentes.cuerda = (i, vol) => { portada.pulsar(i, 6 + vol * 14); instrumento.pulsar(i, 8 + vol * 18); };
Musica.oyentes.estado = sonando => {
  botonesBolero.forEach(b => { b.textContent = sonando ? 'Parar el bolero' : 'Tocar un bolero'; });
  document.querySelector('.parar').hidden = !sonando;
};

// Menú: marca la sección que se está viendo.
const enlaces = document.querySelectorAll('.barra nav a');
const vista = new IntersectionObserver(entradas => entradas.forEach(e => {
  if (e.isIntersecting) enlaces.forEach(a => {
    if (a.hash === '#' + e.target.id) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
}), { rootMargin: '-25% 0px -65% 0px' });
document.querySelectorAll('main section[id]').forEach(s => vista.observe(s));
