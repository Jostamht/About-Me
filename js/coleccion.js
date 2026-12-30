// Bibliotecas grandes: lista con buscador, filtros y orden, y una página por título.
// Los datos salen de datos/<biblioteca>.json, que se arma solo desde la carpeta contenido/.
(() => {
  const SALAS_ = {
    cine: { menu: 'Cine', titulo: 'Cine y series', uno: 'título', otros: 'títulos', todos: 'Todo el cine y series' },
    libros: { menu: 'Libros', titulo: 'Libros y mangas', uno: 'título', otros: 'títulos', todos: 'Todos los libros' },
    videojuegos: { menu: 'Videojuegos', titulo: 'Videojuegos', uno: 'juego', otros: 'juegos', todos: 'Todos los videojuegos' },
    musica: { menu: 'Música', titulo: 'Música', uno: 'disco', otros: 'discos', todos: 'Toda la música' }
  };
  const $ = id => document.getElementById(id), raiz = document.documentElement;
  const h = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c.filter(x => x != null && x !== '')); return e; };
  const plano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
  const dia = f => { const [a, m, d] = f.split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; };
  const cuantos = (n, s) => `${n.toLocaleString('es')} ${n === 1 ? s.uno : s.otros}`;

  /* ---------- día y noche ---------- */
  const hora = new Date().getHours(); let noche = hora < 6 || hora >= 18;
  const luz = () => { raiz.classList.toggle('noche', noche); $('hora').setAttribute('aria-label', noche ? 'Ver de día' : 'Ver de noche'); requestAnimationFrame(() => document.querySelector('meta[name=theme-color]').content = getComputedStyle(raiz).getPropertyValue('--banda').trim()); };
  $('hora').onclick = () => { noche = !noche; luz(); };

  /* ---------- datos ---------- */
  const cargados = {}, pide = r => fetch(r).then(x => x.ok ? x.json() : Promise.reject(new Error(x.status)));
  const biblioteca = id => cargados[id] ??= pide(`datos/${id}.json`).then(l => l.map(x => ({ ...x, clave: plano([x.titulo, x.estudio, x.autor, x.tipo, ...(x.genero || [])].join(' ')) }))).catch(e => { delete cargados[id]; throw e; });
  let sala = null, items = [], visibles = [], vista = 'tapas', arriba = 0;

  /* ---------- piezas ---------- */
  const imagen = x => x.dibujo ? `assets/ejemplo/${x.dibujo}.webp` : x.portada;
  function tapa(x, conNota = true) {
    const src = imagen(x), caja = h('span', { className: 'tapa-caja' });
    if (src) { const im = h('img', { src, alt: '', loading: 'lazy', decoding: 'async' }); im.onerror = () => { im.remove(); caja.classList.add('falta'); caja.prepend(x.titulo); }; caja.append(im); } else { caja.classList.add('falta'); caja.append(x.titulo); }
    if (x.dibujo) { caja.append(h('b', { textContent: x.titulo.replace(/ de ejemplo (\d+)$/, ' de\u00a0ejemplo\u00a0$1') })); if (x.dibujo.endsWith('5')) caja.classList.add('clara'); }
    if (conNota && x.nota) caja.append(nota(x));
    return caja;
  }
  const nota = x => { const n = h('span', { className: 'nota' }, h('span', { className: 'oculto', textContent: 'Nota ' }), x.nota); n.dataset.n = x.nota; return n; };
  const pie = x => [x.plataforma || x.autor || x.tipo, x.anio].filter(Boolean).join(', ');
  const enlace = x => `#${sala}-${x.id}`;
  const enTapa = x => h('li', {}, h('a', { href: enlace(x) }, tapa(x), h('span', { className: 't', textContent: x.titulo }), h('small', { textContent: pie(x) })));
  const enRenglon = x => h('li', {}, h('a', { href: enlace(x) }, tapa(x, false), h('span', {}, h('span', { className: 't', textContent: x.titulo }), h('small', { textContent: pie(x) })), h('span', { className: 'fr', textContent: x.frase || '' }), h('small', { className: 'cu', textContent: x.fecha ? dia(x.fecha) : x.estado || '' }), x.nota ? nota(x) : ''));

  /* ---------- lista ---------- */
  const por = (a, b) => a < b ? -1 : a > b ? 1 : 0, alfa = (a, b) => a.titulo.localeCompare(b.titulo, 'es', { numeric: true });
  const ORDENES = {
    fecha: [(a, b) => por(b.fecha || '', a.fecha || '') || alfa(a, b), x => x.fecha ? x.fecha.slice(0, 4) : x.estado === 'Pendiente' ? 'Pendientes' : 'Sin fecha'],
    nota: [(a, b) => por(a.nota || 'Z', b.nota || 'Z') || por(b.fecha || '', a.fecha || '') || alfa(a, b), x => x.nota ? `Nota ${x.nota}` : 'Sin nota'],
    titulo: [alfa, x => plano(x.titulo)[0].replace(/[^a-z]/, '0-9').toUpperCase()],
    anio: [(a, b) => (b.anio || 0) - (a.anio || 0) || alfa(a, b), x => x.anio ? `Años ${String(x.anio - x.anio % 10).slice(x.anio < 2000 ? 2 : 0)}` : 'Sin año']
  };
  const SELECTS = { genero: x => x.genero || (x.tipo && sala !== 'videojuegos' ? [x.tipo] : []), plataforma: x => x.plataforma ? [x.plataforma] : [], nota: x => x.nota ? [x.nota] : [] };
  function opciones() {
    for (const k in SELECTS) {
      const v = [...new Set(items.flatMap(SELECTS[k]))].sort((a, b) => a.localeCompare(b, 'es'));
      $(k).replaceChildren(h('option', { value: '', textContent: k === 'nota' ? 'Todas' : k === 'plataforma' ? 'Todas' : 'Todos' }), ...v.map(o => h('option', { value: o, textContent: o }))); $(k).parentElement.hidden = v.length < 2;
    }
    $('resena').checked = false; $('resena').parentElement.hidden = !items.some(x => x.texto); $('q').value = ''; $('barra').hidden = items.length < 2;
    $('orden').value = items.some(x => x.fecha) ? 'fecha' : 'titulo';
  }
  function pintar() {
    const palabras = plano($('q').value).split(/\s+/).filter(Boolean), [orden, grupo] = ORDENES[$('orden').value];
    let puestos = $('resena').checked ? 1 : 0; for (const k in SELECTS) puestos += $(k).value ? 1 : 0;
    visibles = items.filter(x => palabras.every(p => x.clave.includes(p)) && (!$('resena').checked || x.texto) && Object.keys(SELECTS).every(k => !$(k).value || SELECTS[k](x).includes($(k).value))).sort(orden);
    const grupos = new Map(); visibles.forEach(x => { const g = items.length > 24 ? grupo(x) : ''; grupos.has(g) ? grupos.get(g).push(x) : grupos.set(g, [x]); });
    const secciones = [...grupos].map(([n, l]) => h('section', { className: 'grupo' }, grupos.size > 1 ? h('h2', {}, n, h('small', { textContent: cuantos(l.length, SALAS_[sala]) })) : '', h('ul', { className: vista }, ...l.map(vista === 'tapas' ? enTapa : enRenglon))));
    $('grupos').replaceChildren(...(visibles.length ? secciones : [h('p', { className: 'nada', textContent: items.length ? 'Nada coincide con esa búsqueda. Prueba con otra palabra o quita los filtros.' : 'Todavía no hay nada en este estante.' })]));
    $('saltos').hidden = grupos.size < 3; $('saltos').replaceChildren(...[...grupos.keys()].map((n, i) => h('button', { type: 'button', textContent: n, onclick: () => secciones[i].scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' }) })));
    const filtrado = palabras.length || puestos; $('cuenta').parentElement.hidden = !filtrado; $('cuenta').textContent = filtrado ? cuantos(visibles.length, SALAS_[sala]) : ''; $('limpiar').hidden = !filtrado; $('abre').textContent = puestos ? `Filtros (${puestos})` : 'Filtros';
  }
  let espera; $('q').oninput = () => { clearTimeout(espera); espera = setTimeout(pintar, 90); };
  $('barra').onsubmit = e => { e.preventDefault(); pintar(); $('q').blur(); }; $('controles').onchange = pintar;
  $('abre').onclick = () => $('abre').setAttribute('aria-expanded', String($('controles').classList.toggle('abierto')));
  $('limpiar').onclick = () => { $('q').value = ''; $('resena').checked = false; for (const k in SELECTS) $(k).value = ''; pintar(); $('q').focus(); };
  document.querySelectorAll('[data-vista]').forEach(b => b.onclick = () => { vista = b.dataset.vista; document.querySelectorAll('[data-vista]').forEach(o => o.setAttribute('aria-pressed', String(o === b))); pintar(); });
  $('menu').append(...Object.entries(SALAS_).map(([id, s]) => { const a = h('a', { href: '#' + id, textContent: s.menu }); a.dataset.id = id; return a; }));

  function portada() {
    const s = SALAS_[sala], con = items.filter(x => x.texto), u = [...con].filter(x => x.fecha && x.estado === 'Terminado').sort(ORDENES.fecha[0])[0];
    $('nombre').textContent = s.titulo; $('cuantos').textContent = items.length ? cuantos(items.length, s) + (con.length ? `, ${con.length} con reseña.` : '.') : '';
    $('ultimo').hidden = !u; const t = u || items.find(x => imagen(x)); $('tele').toggleAttribute('hidden', !t || !['videojuegos', 'cine'].includes(sala));
    if (t) { $('tele').href = enlace(t); $('tele').setAttribute('aria-label', t.titulo); $('tele-fondo').setAttribute('href', imagen(t)); $('tele-tapa').setAttribute('href', imagen(t)); $('tele-rotulo').textContent = t.dibujo ? t.titulo.replace(/ de ejemplo (\d+)$/, ' de\u00a0ejemplo\u00a0$1') : ''; }
    if (u) { $('ultimo-titulo').textContent = u.titulo; $('ultimo-frase').textContent = u.frase || ''; $('ultimo-enlace').href = enlace(u); }
  }

  /* ---------- página de un título ---------- */
  function abrir(x) {
    $('atras').href = '#' + sala; $('atras').textContent = SALAS_[sala].todos; $('f-tapa').replaceChildren(tapa(x, false)); $('f-titulo').textContent = x.titulo;
    $('f-datos').textContent = [[x.estudio || x.autor, x.anio].filter(Boolean).join(', '), (x.genero || [x.tipo]).join(' y '), x.plataforma ? `Jugado en ${x.plataforma === 'Celular' ? 'el celular' : x.plataforma}` : ''].filter(Boolean).join('. ') + '.';
    const cuando = x.fecha ? (x.estado === 'Terminado' || !x.estado ? 'Terminado el ' : x.estado === 'Jugando' ? 'Jugando desde el ' : 'Abandonado el ') + dia(x.fecha) : x.estado || '';
    $('f-veredicto').replaceChildren(...(x.nota ? [nota(x)] : []), ...(cuando ? [h('span', {}, cuando, x.horas ? h('br') : '', x.horas ? `${x.horas} horas de juego` : '')] : []));
    $('f-frase').textContent = x.frase || ''; $('f-spoilers').hidden = true; $('f-spoilers').open = false; $('f-texto').replaceChildren(...(x.texto ? [] : [h('p', { textContent: 'Todavía no tiene reseña.' })]));
    if (x.texto) pide(`datos/${sala}/${x.texto}.json`).then(t => { if (actual !== x) return; $('f-texto').innerHTML = t.html; if (t.spoilers) { $('f-spoilers').hidden = false; $('f-spoilers').lastElementChild.innerHTML = t.spoilers; } }).catch(() => { $('f-texto').textContent = 'No se pudo cargar la reseña. Revisa tu conexión y recarga la página.'; });
    const VALOR = { A: 96, B: 79, C: 60, D: 40, E: 19 }, r = x.rueda && Object.entries(x.rueda); $('f-rueda').parentElement.hidden = !r; $('f-rueda').classList.remove('lista'); $('f-rueda').replaceChildren();
    if (r) dibujarRueda($('f-rueda'), 'juego', { titulo: x.titulo, stats: r.map(([k, v]) => [k, VALOR[v] ?? 50]) });
    const g = SELECTS.genero(x)[0], otros = items.filter(o => o !== x && SELECTS.genero(o).includes(g)).sort(ORDENES.nota[0]).slice(0, 6);
    $('parecidos').hidden = !otros.length; $('parecidos').firstElementChild.textContent = `Más de ${(g || '').toLowerCase()}`; $('parecidos').lastElementChild.replaceChildren(...otros.map(enTapa));
    const l = visibles.includes(x) ? visibles : items, i = l.indexOf(x), v = (o, t) => o ? [h('a', { href: enlace(o) }, h('small', { textContent: t }), o.titulo)] : [];
    $('vecinos').replaceChildren(...v(l[i - 1], 'Anterior'), ...v(l[i + 1], 'Siguiente'));
  }

  /* ---------- direcciones: #videojuegos y #videojuegos-nombre-del-juego ---------- */
  let actual = null, turno = 0;
  async function ruta() {
    const yo = ++turno, [, s, id] = location.hash.match(/^#(cine|libros|videojuegos|musica)(?:-(.+))?$/) || [, 'videojuegos'];
    let datos; try { datos = await biblioteca(s); } catch { if (!items.length) $('grupos').replaceChildren(h('p', { className: 'nada', textContent: 'No se pudo cargar la biblioteca. Revisa tu conexión y recarga la página.' })); return; }
    if (yo !== turno) return;
    const nuevo = id && datos.find(x => x.id === id) || null, antes = actual, primera = sala === null;
    if (!$('lista').hidden) arriba = scrollY;
    const cambia = () => {
      if (s !== sala) { sala = s; items = datos; raiz.dataset.sala = s; arriba = 0; opciones(); pintar(); portada(); luz(); document.querySelectorAll('#menu a').forEach(a => a.dataset.id === s ? (a.setAttribute('aria-current', 'page'), $('menu').scrollTo({ left: a.offsetLeft - $('menu').offsetLeft - 60 })) : a.removeAttribute('aria-current')); }
      actual = nuevo; if (nuevo) abrir(nuevo); $('lista').hidden = !!nuevo; $('ficha').hidden = !nuevo;
      document.title = (nuevo ? nuevo.titulo + ', ' : SALAS_[s].titulo + ', ') + 'biblioteca de José Pablo Hurtado';
      scrollTo({ top: nuevo ? 0 : arriba, behavior: 'instant' }); if (!primera) (nuevo ? $('f-titulo') : antes ? [...document.querySelectorAll('#grupos a')].find(a => a.hash === `#${s}-${antes.id}`) || $('nombre') : $('nombre')).focus({ preventScroll: true });
    };
    // La tapa que se toca viaja hasta la página del título, y de vuelta
    const caja = x => { const a = x && [...document.querySelectorAll('#grupos a,#parecidos a')].find(a => a.hash === `#${s}-${x.id}` && a.offsetParent); const r = a?.getBoundingClientRect(); return r && r.bottom > 0 && r.top < innerHeight ? a.firstElementChild : null; };
    if (primera || quieto || !document.startViewTransition || s !== sala) return cambia();
    const marca = e => { if (e) e.style.viewTransitionName = 'tapa'; return e; }, sale = marca(nuevo ? caja(nuevo) : $('f-tapa').firstElementChild);
    const t = document.startViewTransition(() => { cambia(); if (sale) sale.style.viewTransitionName = ''; t.llega = marca(nuevo ? $('f-tapa').firstElementChild : caja(antes)); });
    t.finished.finally(() => { if (t.llega) t.llega.style.viewTransitionName = ''; });
  }
  addEventListener('hashchange', ruta); luz(); ruta();
})();
