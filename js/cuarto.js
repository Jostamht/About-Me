// La cámara, los toques y las fichas del cuarto. Los muebles están en js/altillo.js.
(() => {
  const raiz = document.documentElement, $ = id => document.getElementById(id);
  const caja3d = $('cuarto3d'), lienzo = caja3d.querySelector('canvas'), ficha = $('ficha');
  const enlaces = Object.fromEntries([...document.querySelectorAll('.objetos a')].map(a => [a.hash.slice(1), a]));
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NOMBRE = Object.fromEntries(Object.entries(enlaces).map(([k, a]) => [k, a.textContent]));
  let vivo = false, construido = false;

  /* ---------- versión en texto ---------- */
  function aTexto(falla) { raiz.classList.remove('en3d'); vivo = false; $('a3d').hidden = !!falla; scrollTo(0, 0); }
  $('a-texto').addEventListener('click', () => { aTexto(false); $('a3d').focus(); });
  $('a3d').addEventListener('click', () => { raiz.classList.add('en3d'); vivo = true; construido ? dispatchEvent(new Event('resize')) : cargar(); });
  function cargar() {
    const s = document.createElement('script');
    s.src = 'js/three.js'; s.onerror = () => aTexto(true);
    s.onload = async () => {
      const items = await Biblioteca.datos.catch(() => []);
      // Los carteles se dibujan con estas letras, así que tienen que estar listas
      await Promise.race([Promise.all(['700 40px "Space Grotesk"', '700 40px "DM Sans"', '500 40px "DM Sans"'].map(f => document.fonts.load(f))), new Promise(ok => setTimeout(ok, 2500))]).catch(() => {});
      try { construir(items); construido = vivo = true; } catch (e) { console.warn(e); aTexto(true); }
    };
    document.head.append(s);
  }
  cargar();

  function construir(items) {
    const T = THREE, rad = Math.PI / 180;
    const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
    render.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.6 : 2));
    render.shadowMap.enabled = true; render.shadowMap.autoUpdate = false; // las sombras se calculan una vez
    render.toneMapping = T.ACESFilmicToneMapping; render.toneMappingExposure = 1.3;
    const camara = new T.PerspectiveCamera(50, 1, .05, 30);
    let pendiente = false, pide = () => {};
    const A = Altillo(T, items, { quieto, alCargar: () => pide() }), { mundo, piezas, estado: est } = A;

    /* ---------- dónde se para la cámara en cada lugar ---------- */
    // mira: punto que se ve; de: dirección hacia la cámara; w y h: cuánto tiene que entrar en pantalla
    const X = [1, 0, 0], Z = [0, 0, 1];
    const LUGARES = {
      'sobre-mi': i => [{ mira: [-3.2, 1.62, 1.85], de: [1, 0, .12], w: 1.05, h: 1.35 }, { mira: [-3.2, 1.62, .52], de: X, w: 1.12, h: 1.12 }, { mira: [-3.2, 1.62, -.62], de: X, w: 1.12, h: 1.12 }][i],
      cine: () => ({ mira: [.05, .96, -1.42], de: [0, .05, 1], w: .98, h: .84 }),
      libros: () => ({ mira: [-1.13, 1.1, -1.7], de: [.12, .1, 1], w: 1.25, h: 1.9 }),
      juegos: () => ({ mira: [.68, .6, -1.5], de: [.1, .22, 1], w: 1, h: .8 }),
      musica: () => ({ mira: [2.35, .7, -.5], de: [-.32, .38, 1], w: .85, h: .6 }),
      trabajo: i => i ? { mira: [-2.5, 1.35, -1.7], de: [.12, .12, 1], w: 1.3, h: 1.1 } : { mira: [-2.62, 1.02, -1.6], de: [.12, .16, 1], w: .78, h: .5 },
      recorrido: i => ({ mira: piezas.recorrido[i].foco, de: [.02, -.1, 1], w: .4, h: .44 }),
      contacto: () => ({ mira: [2.62, .72, .95], de: [-1, .5, .38], w: .8, h: .62 })
    };
    const ANCLA = { 'sobre-mi': [-3.2, 2.32, -.05], cine: [-.08, .06, -1.4], libros: [-1.13, .02, -1.55], juegos: [.92, 1.08, -1.5], musica: [2.36, .98, -.5], trabajo: [-2.65, 1.36, -1.6], recorrido: [.18, 2.52, -1.9], contacto: [2.62, .98, .95] };

    /* ---------- estado ---------- */
    let modo = 'portada', lugar = null, sel = 0, girando = false, W = 1, H = 1, visto = 0;
    const pie = { x: .3, z: 3.2 }, pieMeta = { x: .3, z: 3.2 };
    let yaw = -.14, pit = -.06, vy = 0, vp = 0, orbY = 0, orbP = 0, tilt = 0, tiltB = null, sx = 0, sy = 0, px = 0, py = 0;
    const act = { pos: new T.Vector3(), mira: new T.Vector3(), fov: 50, ox: 0, oy: 0 }, meta = { pos: new T.Vector3(), mira: new T.Vector3(), fov: 50, ox: 0, oy: 0 }, des = { pos: new T.Vector3(), mira: new T.Vector3(), fov: 50, ox: 0, oy: 0 };
    let vuelo = null, luces = false, encendiendo = null, hora = 0, destino = null, manual = false, alto = 0, ancho = 0, fijo = null;
    const limitar = (v, a, b) => Math.min(b, Math.max(a, v)), angosto = () => W < 700;
    const reloj = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
    const copiar = (a, b) => { a.pos.copy(b.pos); a.mira.copy(b.mira); a.fov = b.fov; a.ox = b.ox; a.oy = b.oy; };

    // En pantallas anchas la ficha va a la derecha; en el celular, abajo. La cámara centra en lo que queda libre.
    function medirFicha() { const f = !ficha.hidden; alto = f && W < 900 ? ficha.offsetHeight + 14 : 0; ancho = f && W >= 900 ? ficha.offsetWidth + 28 : 0; }
    function encuadrar(out, { mira, de, w, h }, arriba, abajo, lado, fov = 40) {
      const tv = Math.tan(fov / 2 * rad), libre = Math.max(160, H - arriba - abajo), d = Math.max(h / (2 * tv) * H / libre, w / (2 * tv * (W - lado) / H), .55);
      const [x, y, z] = de, base = Math.atan2(x, z) + orbY, alza = limitar(Math.atan2(y, Math.hypot(x, z)) + orbP, -.35, 1.1);
      out.mira.set(...mira); out.pos.set(Math.sin(base) * Math.cos(alza), Math.sin(alza), Math.cos(base) * Math.cos(alza)).multiplyScalar(d).add(out.mira);
      out.pos.x = limitar(out.pos.x, -3.1, 3.2); out.pos.y = limitar(out.pos.y, .25, 3.4); out.pos.z = limitar(out.pos.z, -1.8, 4.25);
      out.fov = fov; out.ox = lado / 2; out.oy = (abajo - arriba) / 2;
    }
    const v = new T.Vector3(), u = new T.Vector3(), q = new T.Quaternion(), q2 = new T.Quaternion(), eu = new T.Euler();
    function ubicar() {
      if (modo === 'portada') {
        const m = angosto();
        encuadrar(meta, { mira: [-3.2, 1.62, 1.85], de: [1, .02, m ? .1 : .2], w: m ? .8 : .1, h: m ? 1 : 1.32 }, 0, m ? H * .3 : 0, 0, 44);
        meta.pos.z += sx * .25; meta.pos.y -= sy * .15;
        if (!m) meta.ox = -W * .2;
      } else if (modo === 'cuarto') {
        const a = yaw + tilt + sx * .1, b = limitar(pit - sy * .06, -1.1, .9), camina = Math.sin(visto * 9) * .012 * Math.min(1, Math.hypot(pieMeta.x - pie.x, pieMeta.z - pie.z) * 2);
        meta.pos.set(pie.x + sx * .12, 1.52 + camina, pie.z);
        meta.mira.set(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)).multiplyScalar(3).add(meta.pos);
        meta.fov = W > H ? 50 : 62; meta.ox = meta.oy = 0;
      } else encuadrar(meta, LUGARES[lugar](Math.min(sel, piezas[lugar].length - 1)), 62, alto, ancho);
    }
    function viajar(ms, fin) { copiar(des, act); vuelo = { t0: performance.now(), ms: quieto ? 1 : ms, fin }; girando = false; pedir(); }

    /* ---------- ir a un lugar, volver, elegir ---------- */
    function entrar() {
      if (modo !== 'portada') return;
      modo = 'cuarto'; caja3d.dataset.modo = 'cuarto'; prender(true); if (quieto) est.encendido = 1; else encendiendo = performance.now() + 500;
      viajar(2600); setTimeout(() => $('pista').classList.add('vista'), 9000);
    }
    function abrir(id, i = 0) {
      const antes = lugar;
      if (modo === 'portada') { prender(true); est.encendido = 1; }
      soltar(); modo = 'lugar'; lugar = est.lugar = id; caja3d.dataset.modo = 'lugar'; ficha.dataset.lugar = id; orbY = orbP = 0; senalar(null);
      $('volver').hidden = false; ficha.hidden = false; ficha.style.animation = 'none'; void ficha.offsetWidth; ficha.style.animation = '';
      filtro = null; armarTira(); elegir(limitar(i, 0, piezas[id].length - 1), true);
      viajar(antes ? 1300 : 1150); if (!antes) $('ficha-titulo').focus({ preventScroll: true });
    }
    function cerrar() {
      if (modo !== 'lugar') return;
      const era = lugar; soltar(); modo = 'cuarto'; lugar = est.lugar = null; caja3d.dataset.modo = 'cuarto'; ficha.hidden = true; $('volver').hidden = true;
      // Al volver se queda mirando hacia donde estaba
      const [x, , z] = ANCLA[era]; yaw = Math.atan2(x - pie.x, -(z - pie.z)); pit = -.07; vy = vp = 0;
      viajar(1100); enlaces[era].focus({ preventScroll: true }); senalar(null);
    }
    let filtro = null;
    const visibles = () => piezas[lugar].map((p, i) => i).filter(i => !filtro || piezas[lugar][i].item.tipo === filtro);
    function armarTira() {
      const lista = piezas[lugar], tira = $('tira');
      tira.replaceChildren(...(lista.length > 1 ? visibles().map(i => {
        const { item, icono } = lista[i], b = crear('button', { type: 'button', ariaLabel: item.titulo || (item.rueda ? item.rueda.titulo : 'Retrato') });
        b.dataset.i = i;
        b.append(item.imagen ? crear('img', { src: item.imagen, alt: '', loading: 'lazy', draggable: false }) : crear('span', { textContent: icono || (item.tipo === 'retrato' ? 'Hola' : item.rueda ? item.rueda.titulo.replace(/[「」]/g, '') : item.titulo) }));
        b.addEventListener('click', () => elegir(i)); return b;
      }) : []));
      const sala = SALAS[lugar];
      $('filtros').replaceChildren(...(sala && sala.tipos.length > 1 ? [null, ...sala.tipos].map((t, k) => {
        const b = crear('button', { type: 'button', textContent: t ? sala.plural[k - 1] : 'Todo' }); b.setAttribute('aria-pressed', String(filtro === t));
        b.addEventListener('click', () => { filtro = t; armarTira(); const vis = visibles(); if (vis.length && !vis.includes(sel)) elegir(vis[0]); else marcarTira(); }); return b;
      }) : []));
    }
    function marcarTira() {
      $('tira').querySelectorAll('button').forEach(b => { const si = +b.dataset.i === sel; b.setAttribute('aria-pressed', String(si)); if (si) { const t = b.parentNode; t.scrollTo({ left: b.offsetLeft - t.offsetLeft - t.clientWidth / 2 + b.offsetWidth / 2, behavior: quieto ? 'auto' : 'smooth' }); } });
    }
    function elegir(i, primera) {
      const p = piezas[lugar][i];
      soltar(); sel = i;
      const nota = $('ficha-nota'), acc = $('ficha-acciones'); acc.replaceChildren();
      let titulo = NOMBRE[lugar], tipo = '', texto = '';
      const boton = (t, href) => acc.append(crear('a', { className: 'boton', href, target: '_blank', rel: 'noopener noreferrer', textContent: t }));
      if (!p) tipo = 'Todavía no hay nada aquí.';
      else if (p.item.tipo === 'retrato') { titulo = 'Hola, soy José Pablo'; tipo = document.querySelector('.portada .grande').textContent; }
      else if (p.item.rueda) {
        titulo = p.item.rueda.titulo;
        $('filtros').replaceChildren(...p.item.rueda.stats.map(([n, val], k) => { const b = crear('button', { type: 'button', textContent: `${n} ${letra(val)}` }); b.addEventListener('click', () => sector(k)); return b; }));
        sector(0);
      } else {
        const it = p.item; titulo = it.titulo; tipo = it.tipo + (it.momento ? ', ' + it.momento.toLowerCase() : ''); texto = it.nota || '';
        if (Biblioteca.enlaceSano(it)) boton(it.boton || (it.tipo === 'Música' ? 'Escuchar' : 'Ver más'), it.enlace);
        (it.enlaces || []).forEach(([t, h]) => boton(t, h));
        if (it.bolero) { const b = crear('button', { type: 'button', className: 'boton', id: 'bolero', textContent: est.gira ? 'Parar' : 'Tocar' }); b.addEventListener('click', () => Musica.alternar()); acc.append(b); }
        if (p.g && !p.quieta) tomar(p);
      }
      if (!p?.item.rueda && !SALAS[lugar]) $('filtros').replaceChildren();
      if (!p?.item.rueda) nota.textContent = texto;
      $('ficha-titulo').textContent = titulo; $('ficha-tipo').textContent = tipo;
      if (lugar === 'cine' && p) A.sintonizar(i);
      marcarTira(); medirFicha(); if (!primera) viajar(700);
    }
    function sector(k) {
      const p = piezas['sobre-mi'][sel], [n, val, txt] = p.item.rueda.stats[k];
      p.item.r.elegir(k); $('ficha-nota').textContent = `${n}, ${letra(val)}. ${txt}`;
      [...$('filtros').children].forEach((b, j) => { b.setAttribute('aria-pressed', String(j === k)); if (j === k) b.parentNode.scrollTo({ left: b.offsetLeft - b.parentNode.offsetLeft - 60, behavior: 'smooth' }); });
      medirFicha(); pedir();
    }
    // Tomar una pieza en la mano: viene hacia la cámara y se puede girar
    let mano = null; const sueltas = new Set();
    function tomar(p) { p.vestir?.(); p.g.visible = true; p.ry = p.rx = 0; p.vry = quieto ? 0 : 2.2; p.meta = 1; mano = p; sueltas.add(p); }
    function soltar() { if (mano) { mano.meta = 0; mano = null; } }
    function moverPiezas(dt) {
      camara.getWorldDirection(u);
      sueltas.forEach(p => {
        p.k = quieto ? p.meta : p.k + (p.meta - p.k) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(p.k - p.meta) < .003) p.k = p.meta;
        if (p === mano) { if (!girando) { p.vry *= Math.exp(-dt * 2.4); p.ry += p.vry * dt; p.rx += (0 - p.rx) * (1 - Math.exp(-dt * 1.5)); if (!quieto && Math.abs(p.vry) < .3) p.ry += (Math.round(p.ry / (2 * Math.PI)) * 2 * Math.PI + Math.sin(visto * .8) * .22 - p.ry) * (1 - Math.exp(-dt * (p.tocada ? 0 : 1.6))); } }
        const tv = Math.tan(camara.fov / 2 * rad), libre = Math.max(160, H - 62 - alto);
        const d = Math.max(p.h * 1.22 / (2 * tv) * H / libre, p.w * 1.45 / (2 * tv * (W - ancho) / H), .3);
        v.copy(camara.position).addScaledVector(u, d);
        eu.set(p.rx, p.ry, 0, 'XYZ'); q.setFromEuler(eu); q2.copy(camara.quaternion).multiply(q);
        p.g.position.lerpVectors(p.casa.pos, v, p.k); if (p.k > 0 && p.k < 1) p.g.position.z += Math.sin(p.k * Math.PI) * .12;
        p.g.quaternion.slerpQuaternions(p.casa.quat, q2, p.k);
        if (p.oculta) p.g.scale.setScalar(Math.max(.01, p.k));
        const luz = .22 + .5 * p.k, propio = 1 - .78 * p.k; // en la mano muestra sus colores de verdad, sin el tinte del cuarto
        (p.luces || [p.luz]).forEach(m => { if (m?.map) { m.emissiveIntensity = luz; m.color.setScalar(propio); } });
        if (!p.meta && p.k === 0) { sueltas.delete(p); if (p.oculta) p.g.visible = false; }
      });
      A.cercana.position.copy(camara.position); A.cercana.position.y += .25; A.cercana.intensity += ((mano ? .9 : lugar ? .3 : 0) - A.cercana.intensity) * (1 - Math.exp(-dt * 5));
    }

    /* ---------- direcciones: cada lugar tiene la suya, así el botón atrás vuelve al cuarto ---------- */
    let dentro = false, pedido = 0;
    function ruta() { const id = location.hash.slice(1); if (LUGARES[id]) abrir(id, pedido); else if (modo === 'lugar') cerrar(); pedido = 0; }
    function ir(id, i = 0) { if (lugar === id) { if (i !== sel) elegir(i); return; } pedido = i; if (lugar) { history.replaceState(null, '', '#' + id); ruta(); } else { dentro = true; location.hash = id; } }
    function salir() { if (dentro) { dentro = false; history.back(); } else { history.replaceState(null, '', location.pathname + location.search); cerrar(); } }
    addEventListener('hashchange', () => vivo && ruta());
    Object.entries(enlaces).forEach(([id, a]) => {
      a.addEventListener('click', e => { e.preventDefault(); ir(id); });
      a.addEventListener('pointerenter', e => e.pointerType === 'mouse' && senalar(id)); a.addEventListener('pointerleave', () => senalar(null));
      // Con el teclado, la vista gira hacia el lugar enfocado
      a.addEventListener('focus', () => { if (modo === 'cuarto' && a.matches(':focus-visible')) { const [x, , z] = ANCLA[id]; yaw = Math.atan2(x - pie.x, -(z - pie.z)); senalar(id); } });
    });
    $('volver').addEventListener('click', salir); $('entrar').addEventListener('click', entrar);

    /* ---------- tocar el cuarto ---------- */
    const rayo = new T.Raycaster(), punto = new T.Vector2();
    function apuntar(e) {
      punto.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); rayo.setFromCamera(punto, camara);
      const h = rayo.intersectObjects(A.tocables, false).find(x => { for (let o = x.object; o; o = o.parent) if (!o.visible) return false; return true; }); if (!h) return {};
      const r = { punto: h.point, piso: h.object.userData.piso, tele: h.object.userData.tele };
      for (let o = h.object; o; o = o.parent) { r.lugar ??= o.userData.lugar; r.pieza ??= o.userData.pieza; }
      return r;
    }
    function senalar(id) {
      if (est.encima === id) return; est.encima = id;
      Object.entries(enlaces).forEach(([k, a]) => a.classList.toggle('cerca', k === id));
      if (id === 'cine' && !lugar) A.sintonizar(canalLibre = (canalLibre + 1) % Math.max(1, piezas.cine.length));
      pedir();
    }
    let canalLibre = 0;
    const dedos = new Map(); let corrido = 0, pellizco = 0, ultimo = 0;
    lienzo.addEventListener('pointerdown', e => {
      dedos.set(e.pointerId, [e.clientX, e.clientY]); lienzo.setPointerCapture(e.pointerId); if (dedos.size === 1) corrido = 0;
      if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pellizco = Math.hypot(a[0] - b[0], a[1] - b[1]); corrido = 99; }
      vy = vp = 0; ultimo = performance.now(); if (mano) girando = true; pedir();
    });
    lienzo.addEventListener('pointermove', e => {
      const d = dedos.get(e.pointerId);
      if (!d) { if (e.pointerType === 'mouse') { px = e.clientX / W - .5; py = e.clientY / H - .5; if (!vuelo) { const r = apuntar(e); lienzo.classList.toggle('toca', !!(r.lugar || r.piso && modo === 'cuarto')); if (modo === 'cuarto') senalar(r.lugar || null); } pedir(); } return; }
      const dx = e.clientX - d[0], dy = e.clientY - d[1], ahora = performance.now(), dt = Math.max(8, ahora - ultimo) / 1000; dedos.set(e.pointerId, [e.clientX, e.clientY]);
      if (dedos.size === 2) { const [a, b] = [...dedos.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (modo === 'cuarto') caminar((n - pellizco) * .008); pellizco = n; return; }
      corrido += Math.abs(dx) + Math.abs(dy); if (corrido < 6) return; ultimo = ahora; $('pista').classList.add('vista');
      if (mano) { mano.tocada = true; mano.ry += dx * .011; mano.rx = limitar(mano.rx + dy * .008, -1.2, 1.2); mano.vry = dx * .011 / dt * .6; }
      else if (modo === 'cuarto') { const r = camara.fov * rad / H * 1.15; yaw -= dx * r; pit = limitar(pit + dy * r, -1, .85); vy = -dx * r / dt * .5; vp = dy * r / dt * .5; }
      else if (modo === 'lugar') { orbY = limitar(orbY - dx * .004, -.55, .55); orbP = limitar(orbP + dy * .003, -.3, .4); }
      pedir();
    });
    const fin = e => { dedos.delete(e.pointerId); if (!dedos.size) { girando = false; if (performance.now() - ultimo > 90) vy = vp = 0; } };
    lienzo.addEventListener('pointercancel', fin);
    lienzo.addEventListener('pointerup', e => { fin(e); if (corrido < 6 && !dedos.size) tocar(e); });
    lienzo.addEventListener('wheel', e => { e.preventDefault(); if (modo === 'cuarto') caminar(-e.deltaY * .0025); }, { passive: false });
    lienzo.addEventListener('pointerleave', () => { if (!dedos.size) { px = py = 0; senalar(null); } });
    function tocar(e) {
      if (vuelo && modo === 'portada') return; if (modo === 'portada') return entrar();
      const r = apuntar(e);
      if (r.lugar === 'cielo') return pasarHora(); if (r.lugar === 'luces') return prender(!luces); if (r.lugar === 'planta') { est.empuje = 1; return pedir(); }
      if (modo === 'cuarto') {
        if (LUGARES[r.lugar]) ir(r.lugar, r.pieza ?? 0);
        else if (r.piso) { pieMeta.x = r.punto.x; pieMeta.z = r.punto.z; acotar(); A.paso.position.set(pieMeta.x, .03, pieMeta.z); A.paso.material.opacity = .9; pedir(); }
        return;
      }
      if (r.lugar === lugar) {
        const p = piezas[lugar][sel];
        if (r.pieza != null && r.pieza !== sel) elegir(r.pieza);
        else if (p?.item.r) sector(p.item.r.sector(r.punto));
        else if (r.tele) { const vis = visibles(); elegir(vis[(vis.indexOf(sel) + 1) % vis.length]); }
        else if (p?.item.bolero) Musica.alternar();
      } else if (LUGARES[r.lugar]) ir(r.lugar, r.pieza ?? 0);
    }
    // Zona libre de muebles por donde se camina
    function acotar() { pieMeta.x = limitar(pieMeta.x, -2.3, 1.85); pieMeta.z = limitar(pieMeta.z, Math.abs(pieMeta.x) > .9 ? 1 : .6, 3.75); }
    function caminar(d) { pieMeta.x += Math.sin(yaw) * d; pieMeta.z -= Math.cos(yaw) * d; acotar(); $('pista').classList.add('vista'); pedir(); }
    addEventListener('keydown', e => {
      if (!vivo || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape' && modo === 'lugar') return salir();
      const lado = { ArrowLeft: -1, ArrowRight: 1 }[e.key], paso = { ArrowUp: .35, ArrowDown: -.35 }[e.key];
      if (modo === 'cuarto' && lado) { vy = lado * 1.5; pedir(); } else if (modo === 'cuarto' && paso) caminar(paso);
      else if (modo === 'lugar' && lado) { const vis = visibles(); if (vis.length > 1) elegir(vis[(vis.indexOf(sel) + lado + vis.length) % vis.length]); } else return;
      e.preventDefault();
    });
    // En celulares que lo permiten sin pedir permiso, inclinar el teléfono también mueve la vista
    if (!quieto && !window.DeviceOrientationEvent?.requestPermission) addEventListener('deviceorientation', e => { if (e.gamma == null) return; tiltB = tiltB == null ? e.gamma : tiltB + (e.gamma - tiltB) * .01; tilt = limitar((e.gamma - tiltB) / 60, -.35, .35); });

    /* ---------- luces, hora y música ---------- */
    function prender(si) { luces = si; $('luces').setAttribute('aria-pressed', String(si)); if (quieto) est.luzK = +si; ajustar(); pedir(); }
    function ajustar() { est.hora = hora; A.ajustar(); }
    function pasarHora() {
      manual = true; const base = (destino ?? hora) % 24, sig = [6.7, 12, 18.7, 23].find(h => h > base + .8) ?? 30.7;
      destino = sig < hora ? sig + 24 : sig; if (quieto) { hora = destino % 24; destino = null; ajustar(); } pedir();
    }
    $('luces').addEventListener('click', () => prender(!luces)); $('hora').addEventListener('click', pasarHora); $('tocar').addEventListener('click', () => Musica.alternar());
    setInterval(() => { if (!manual && destino == null) { hora = reloj(); ajustar(); pedir(); } }, 60000);
    Musica.oyentes.estado = si => { est.gira = si; $('tocar').setAttribute('aria-pressed', String(si)); const b = $('bolero'); if (b) b.textContent = si ? 'Parar' : 'Tocar'; pedir(); };
    Musica.oyentes.cuerda = (cuerda, vol) => A.focos.forEach((f, i) => { if (i % 6 === cuerda % 6) f.golpe = .5 + Math.min(1, vol || .5) * .5; });

    /* ---------- cuadro a cuadro ---------- */
    const suave = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    function medir() {
      W = caja3d.clientWidth; H = caja3d.clientHeight; if (!W || !H) return;
      render.setSize(W, H, false); camara.aspect = W / H; medirFicha(); if (!vuelo) fijo = true; pedir();
    }
    function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(cuadro); } }
    pide = pedir;
    let antes = 0, lentos = 0;
    function cuadro(ahora) {
      pendiente = false; if (!raiz.classList.contains('en3d')) return;
      const demora = ahora - antes; antes = ahora; const dt = Math.min(.05, demora / 1000); visto = quieto ? 3 : ahora / 1000;
      // Si el equipo no da abasto, baja la resolución
      if (!quieto && demora < 400) { lentos = demora > 30 ? lentos + 1 : Math.max(0, lentos - .7); if (lentos > 30 && render.getPixelRatio() > .9) { render.setPixelRatio(Math.max(.9, render.getPixelRatio() * .8)); lentos = 0; render.setSize(W, H, false); } }
      const ir2 = (a, b, k) => quieto ? b : a + (b - a) * (1 - Math.exp(-dt * k));
      if (!dedos.size) { yaw += vy * dt; pit = limitar(pit + vp * dt, -1, .85); vy *= Math.exp(-dt * 4); vp *= Math.exp(-dt * 4); if (modo === 'cuarto') pit += (-.06 - pit) * (1 - Math.exp(-dt * .25)); }
      pie.x = ir2(pie.x, pieMeta.x, 2.6); pie.z = ir2(pie.z, pieMeta.z, 2.6); sx = ir2(sx, px, 4); sy = ir2(sy, py, 4);
      if (destino != null) { hora += Math.min(destino - hora, dt * Math.max(2.5, (destino - hora) * 1.6)); if (destino - hora < .02) { hora = destino % 24; destino = null; } ajustar(); }
      if (Math.abs(est.luzK - luces) > .004) { est.luzK = ir2(est.luzK, +luces, 4); ajustar(); }
      if (encendiendo) { est.encendido = limitar((ahora - encendiendo) / 2200, 0, 1); if (est.encendido === 1) encendiendo = null; }
      ubicar();
      if (vuelo) {
        const t = Math.min(1, (ahora - vuelo.t0) / vuelo.ms), k = suave(Math.max(0, t));
        act.pos.lerpVectors(des.pos, meta.pos, k); act.mira.lerpVectors(des.mira, meta.mira, k);
        // El camino pasa un poco por el centro del cuarto, así no atraviesa muebles
        const c = Math.sin(k * Math.PI) * Math.min(.35, des.pos.distanceTo(meta.pos) * .12); act.pos.lerp(v.set(-.2, 1.6, 2), c);
        ['fov', 'ox', 'oy'].forEach(n => act[n] = des[n] + (meta[n] - des[n]) * k);
        if (t === 1) vuelo = null;
      } else if (modo === 'cuarto' || quieto || fijo) { copiar(act, meta); fijo = null; }
      else { act.pos.lerp(meta.pos, 1 - Math.exp(-dt * 9)); act.mira.lerp(meta.mira, 1 - Math.exp(-dt * 9)); act.fov = meta.fov; act.ox = ir2(act.ox, meta.ox, 9); act.oy = ir2(act.oy, meta.oy, 9); }
      camara.position.copy(act.pos); camara.fov = act.fov; camara.setViewOffset(W, H, act.ox, act.oy, W, H); camara.lookAt(act.mira); camara.updateMatrixWorld();
      moverPiezas(dt); A.cuadro(visto, dt);
      render.render(mundo, camara);
      if (modo === 'cuarto') colocar();
      if (!quieto && !document.hidden || vuelo || sueltas.size && [...sueltas].some(p => p.k !== p.meta)) pedir();
    }
    // Etiquetas sobre los objetos; las que quedan fuera de la vista esperan en el borde
    function colocar() {
      if (angosto()) return;
      const puestas = [], fuera = [];
      const poner = (a, x, y, ver) => { a.style.opacity = ver ? '' : 0; a.style.pointerEvents = ver ? '' : 'none'; if (ver) puestas.push([a, x, y, a.offsetWidth]); };
      Object.entries(ANCLA).forEach(([id, p]) => {
        const a = enlaces[id], w = a.offsetWidth / 2 + 12; v.set(...p);
        let giro = Math.atan2(p[0] - camara.position.x, -(p[2] - camara.position.z)) - (yaw + tilt); giro = Math.atan2(Math.sin(giro), Math.cos(giro));
        v.project(camara); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
        if (Math.abs(giro) > 1.3 || x < 0 || x > W) fuera.push([Math.abs(giro), giro < 0 ? w : W - w, a]); else poner(a, limitar(x, w, W - w), limitar(y, 90, H - 40), true);
      });
      const pila = {};
      fuera.sort((a, b) => a[0] - b[0]).forEach(([g, x, a]) => { const lado = x < W / 2, n = pila[lado] = (pila[lado] ?? -1) + 1; poner(a, x, H * .5, g < 2 && n < 2); });
      // Si dos etiquetas se pisan, la segunda baja
      puestas.sort((a, b) => a[2] - b[2]).forEach((e, i) => { for (let k = 0; k < i; k++) { const o = puestas[k]; if (Math.abs(o[1] - e[1]) < (o[3] + e[3]) / 2 + 6 && Math.abs(o[2] - e[2]) < 45) { e[2] = o[2] + 47; k = -1; } } e[0].style.transform = `translate(${e[1].toFixed(1)}px,${e[2].toFixed(1)}px) translate(-50%,-50%)`; });
    }

    hora = reloj(); caja3d.dataset.modo = 'portada'; est.encendido = 0; prender(false); medir();
    render.shadowMap.needsUpdate = true; fijo = true; ubicar(); copiar(act, meta);
    new ResizeObserver(medir).observe(caja3d); new ResizeObserver(() => { medirFicha(); }).observe(ficha);
    addEventListener('resize', medir); document.addEventListener('visibilitychange', pedir);
    if (LUGARES[location.hash.slice(1)]) ruta();
    caja3d.classList.add('listo'); pedir();
    window.Cuarto = { info: () => ({ modo, lugar, sel, dpr: render.getPixelRatio(), dibujos: render.info.render.calls, triangulos: render.info.render.triangles }), mirar: (y, p = 0) => { yaw = y; pit = p; pedir(); } };
  }
})();
