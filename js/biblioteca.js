// Datos de la biblioteca (biblioteca.json) y su lista para la versión en texto.
const SALAS = {
  cine: { titulo: 'Películas y series', tipos: ['Película', 'Serie', 'Anime'], plural: ['Películas', 'Series', 'Anime'], forma: 'pantalla' },
  libros: { titulo: 'Libros y mangas', tipos: ['Libro', 'Manga'], plural: ['Libros', 'Mangas'], forma: 'tapa' },
  juegos: { titulo: 'Videojuegos', tipos: ['Videojuego'], plural: ['Videojuegos'], forma: 'caja' },
  musica: { titulo: 'Música', tipos: ['Música'], plural: ['Música'], forma: 'cd' }
};
const crear = (tag, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), props); e.append(...hijos); return e; };
const Biblioteca = (() => {
  const datos = fetch('biblioteca.json').then(r => r.ok ? r.json() : Promise.reject(r.status));
  const deSala = (items, id) => items.filter(x => SALAS[id].tipos.includes(x.tipo));
  const enlaceSano = x => /^https:\/\//.test(x.enlace || '') ? x.enlace : '';
  function ficha(item, forma) {
    const visual = crear('div', { className: 'visual' });
    visual.append(item.imagen ? crear('img', { src: item.imagen, alt: '', loading: 'lazy' }) : crear('strong', { textContent: item.titulo }));
    const li = crear('li', { className: forma }, visual, crear('b', { textContent: item.titulo }), crear('small', { textContent: item.tipo }));
    if (item.nota) li.append(crear('p', { textContent: item.nota }));
    if (enlaceSano(item)) li.append(crear('a', { href: item.enlace, target: '_blank', rel: 'noopener noreferrer', textContent: item.tipo === 'Música' ? 'Escuchar' : 'Ver más' }));
    return li;
  }
  const estantes = document.getElementById('estantes');
  datos.then(items => estantes.replaceChildren(...Object.entries(SALAS).flatMap(([id, sala]) => {
    const suyos = deSala(items, id);
    return suyos.length ? [crear('h3', { textContent: sala.titulo }), crear('ul', {}, ...suyos.map(x => ficha(x, sala.forma)))] : [];
  }))).catch(() => estantes.replaceChildren(crear('p', { textContent: 'No se pudo cargar la biblioteca. Revisa tu conexión y recarga la página.' })));
  return { datos, deSala, enlaceSano };
})();
