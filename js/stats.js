// Las dos ruedas de stats, al estilo de las fichas de Stand de JoJo.
// Para cambiar una: edita su nivel (0 a 100) o su nota. La letra se calcula sola.
const RUEDAS = {
  yo: {
    titulo: '「José Pablo」',
    stats: [
      ['Confianza', 94, '9,4 de 10, según una encuesta a diez amigos.'],
      ['Carisma', 86, '8,6 de 10, según una encuesta a diez amigos.'],
      ['Buen tipo', 95, '9,5 de 10, según una encuesta a diez amigos.'],
      ['Inteligencia', 86, '8,6 de 10, según una encuesta a diez amigos.'],
      ['Inglés', 92, 'Diploma of Proficiency in English, 2017.'],
      ['Potencial', 96, 'Siempre hay algo nuevo que aprender.']
    ]
  },
  hobbies: {
    titulo: '「Side quests」',
    stats: [
      ['Diseño', 82], ['Fotografía', 66], ['Canto', 64], ['Arts & Crafts', 60], ['Weightlifting', 50],
      ['Dibujar', 41], ['Cocina', 38], ['Pintar', 16], ['Baile', 12], ['Costurar', 9]
    ].map(([n, v]) => [n, v, `Nivel ${v} de 100, puesto por mí.`])
  }
};
const letra = v => v >= 90 ? 'A' : v >= 70 ? 'B' : v >= 50 ? 'C' : v >= 30 ? 'D' : 'E';

function dibujarRueda(caja, id, { titulo, stats }) {
  const n = stats.length, R = 150;
  const punto = (i, r) => {
    const a = i / n * 2 * Math.PI - Math.PI / 2;
    return [r * Math.cos(a), r * Math.sin(a)].map(v => +v.toFixed(2));
  };
  const linea = (a, b) => `M${a.join()}L${b.join()}`;
  const poligono = f => stats.map((s, i) => punto(i, f(s, i)).join()).join(' ');
  let marcas = '', ejes = '', textos = '';
  for (let k = 0; k < 120; k++) {
    const a = k * 3 * Math.PI / 180, r = k % 5 ? 202 : 198;
    marcas += `M${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}L${(208 * Math.cos(a)).toFixed(1)} ${(208 * Math.sin(a)).toFixed(1)}`;
  }
  stats.forEach(([nombre, v], i) => {
    ejes += linea([0, 0], punto(i, R));
    // Rayitas de la escala, perpendiculares al eje
    const a = i / n * 2 * Math.PI - Math.PI / 2;
    for (let k = 1; k <= 5; k++) {
      const [x, y] = punto(i, R * k / 5), dx = -Math.sin(a) * 5, dy = Math.cos(a) * 5;
      ejes += linea([x - dx, y - dy], [x + dx, y + dy]);
    }
    // Los nombres de la mitad de abajo se escriben al revés para que se lean derechos
    const abajo = Math.sin(a) > .3, medio = Math.PI / n, r = abajo ? 233.5 : 222.5;
    const p = b => `${(r * Math.cos(b)).toFixed(2)} ${(r * Math.sin(b)).toFixed(2)}`;
    const [desde, hasta] = abajo ? [a + medio, a - medio] : [a - medio, a + medio];
    const [lx, ly] = punto(i, 176);
    textos += `<g class="stat" data-i="${i}" role="button" tabindex="0" aria-label="${nombre}: ${letra(v)}">
      <path class="zona" d="M0 0L${punto(i - .5, 246).join()}A246 246 0 0 1 ${punto(i + .5, 246).join()}Z"/>
      <path id="${id}-${i}" d="M${p(desde)}A${r} ${r} 0 0 ${abajo ? 0 : 1} ${p(hasta)}" fill="none"/>
      <text class="nombre"><textPath href="#${id}-${i}" startOffset="50%">${nombre.replace('&', '&amp;')}</textPath></text>
      <text class="letra" x="${lx}" y="${ly}">${letra(v)}</text></g>`;
  });
  const escala = ['E', 'D', 'C', 'B', 'A'].map((l, k) => `<text class="escala" x="9" y="${-R * (k + 1) / 5 + 10}">${l}</text>`).join('');
  caja.innerHTML = `<svg viewBox="-250 -250 500 500" role="group" aria-label="${titulo}">
    <circle class="aro" r="228"/><circle class="borde" r="246"/><circle class="borde" r="210"/>
    <path class="marcas" d="${marcas}"/><circle class="tenue" r="${R}"/>
    <path class="ejes" d="${ejes}"/>
    <polygon class="forma" points="${poligono(s => Math.max(R * .06, s[1] / 100 * R))}"/>
    ${escala}${textos}</svg>
    <figcaption><b>${titulo}</b><span aria-live="polite"></span></figcaption>`;
  const nota = caja.querySelector('span');
  const grupos = [...caja.querySelectorAll('.stat')];
  const elegir = i => {
    grupos.forEach((g, k) => g.classList.toggle('activa', k === i));
    nota.textContent = `${stats[i][0]}: ${stats[i][2] || letra(stats[i][1])}`;
  };
  grupos.forEach((g, i) => {
    g.addEventListener('click', () => elegir(i));
    g.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') elegir(i); });
    g.addEventListener('focus', () => elegir(i));
  });
  elegir(0);
  // La forma se despliega una vez, cuando la rueda entra en pantalla
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { caja.classList.add('lista'); o.disconnect(); } }, { threshold: .35 }).observe(caja);
}
document.querySelectorAll('[data-rueda]').forEach(caja => dibujarRueda(caja, caja.dataset.rueda, RUEDAS[caja.dataset.rueda]));
