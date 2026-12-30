// Las cuatro bibliotecas. Los datos están en biblioteca.json.
const SALAS = {
  cine: { titulo: 'Películas y series', tipos: ['Película', 'Serie', 'Anime'], plural: ['Películas', 'Series', 'Anime'], forma: 'pantalla' },
  libros: { titulo: 'Libros y mangas', tipos: ['Libro', 'Manga'], plural: ['Libros', 'Mangas'], forma: 'tapa' },
  juegos: { titulo: 'Videojuegos', tipos: ['Videojuego'], plural: ['Videojuegos'], forma: 'caja' },
  musica: { titulo: 'Música', tipos: ['Música'], plural: ['Música'], forma: 'cd' }
};
const Biblioteca = (() => {
  const dialogo = document.getElementById('biblioteca'), estantes = document.getElementById('estantes');
  const filtros = document.getElementById('filtros'), bolero = document.getElementById('bolero');
  const datos = fetch('biblioteca.json').then(r => r.ok ? r.json() : Promise.reject(r.status));
  const crear = (tag, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), props); e.append(...hijos); return e; };
  let volverA = null, dentro = false;

  function ficha(item, forma) {
    const visual = crear('div', { className: 'visual' });
    if (item.imagen) visual.append(crear('img', { src: item.imagen, alt: '', loading: 'lazy' }));
    else visual.append(crear('strong', { textContent: item.titulo }));
    const li = crear('li', { className: forma }, visual, crear('b', { textContent: item.titulo }), crear('small', { textContent: item.tipo }));
    if (item.nota) li.append(crear('p', { textContent: item.nota }));
    if (/^https:\/\//.test(item.enlace || '')) li.append(crear('a', { href: item.enlace, target: '_blank', rel: 'noopener noreferrer', textContent: item.tipo === 'Música' ? 'Escuchar' : 'Ver más' }));
    return li;
  }
  function pintar(sala, items, tipo) {
    const vistos = items.filter(x => sala.tipos.includes(x.tipo) && (!tipo || x.tipo === tipo));
    estantes.replaceChildren(...['De ahora', 'De siempre'].flatMap(momento => {
      const grupo = vistos.filter(x => x.momento === momento);
      return grupo.length ? [crear('h3', { textContent: momento }), crear('ul', {}, ...grupo.map(x => ficha(x, sala.forma)))] : [];
    }));
  }
  async function abrir(id) {
    const sala = SALAS[id];
    document.getElementById('biblioteca-titulo').textContent = sala.titulo;
    document.getElementById('reproductor').hidden = id !== 'musica';
    dialogo.dataset.sala = id;
    filtros.replaceChildren(); estantes.replaceChildren();
    if (!dialogo.open) dialogo.showModal();
    dialogo.scrollTop = 0;
    try {
      const items = await datos;
      if (location.hash !== '#' + id) return;
      if (sala.tipos.length > 1) {
        const boton = (texto, tipo) => crear('button', { type: 'button', textContent: texto, onclick: e => {
          [...filtros.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
          pintar(sala, items, tipo);
        } });
        filtros.append(boton('Todo', null), ...sala.tipos.map((t, i) => boton(sala.plural[i], t)));
        [...filtros.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === 0)));
      }
      pintar(sala, items, null);
    } catch (_) {
      estantes.replaceChildren(crear('p', { textContent: 'No se pudo cargar la biblioteca. Revisa tu conexión y recarga la página.' }));
    }
  }

  // Cada sala vive en su propia dirección (#cine, #libros…), así el botón atrás del celular vuelve al cuarto.
  let turno = 0;
  async function ruta() {
    const id = location.hash.slice(1), mio = ++turno;
    if (SALAS[id]) {
      if (!dialogo.open) await window.Cuarto?.acercar(id);
      if (mio === turno) abrir(id);
    } else if (dialogo.open) {
      dialogo.close();
      window.Cuarto?.alejar();
      volverA?.focus({ preventScroll: true });
    }
  }
  function salir() {
    if (dentro) { dentro = false; history.back(); }
    else { history.replaceState(null, '', '#cuarto'); ruta(); document.getElementById('cuarto').scrollIntoView(); }
  }
  document.querySelectorAll('.objetos a').forEach(a => a.addEventListener('click', () => {
    if (SALAS[a.dataset.objeto]) { volverA = a; dentro = true; }
  }));
  document.getElementById('cerrar').addEventListener('click', salir);
  dialogo.addEventListener('cancel', e => { e.preventDefault(); salir(); });
  addEventListener('hashchange', ruta);
  ruta();

  const tocar = document.getElementById('tocar');
  [bolero, tocar].forEach(b => b.addEventListener('click', () => Musica.alternar()));
  Musica.oyentes.estado = sonando => {
    bolero.textContent = sonando ? 'Parar' : 'Tocar';
    tocar.setAttribute('aria-pressed', String(sonando));
    document.querySelector('.disco').classList.toggle('gira', sonando);
    window.Cuarto?.girar(sonando);
  };
  return { datos };
})();
