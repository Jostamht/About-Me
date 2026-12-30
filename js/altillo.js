// Los muebles, las luces y el cielo del cuarto. js/cuarto.js mueve la cámara y muestra las fichas.
const COLOR = { azul: '#5b8cff', morado: '#a06bff', verde: '#4fd68a', naranja: '#ff9d42' };

function Altillo(T, items, { quieto, alCargar }) {
  const mundo = new T.Scene(); mundo.background = new T.Color('#0d0b26');

  /* ---------- ayudas ---------- */
  const mat = (color, rough = .8, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const plana = (color, extra = {}) => new T.MeshBasicMaterial({ color, ...extra });
  const M = {
    madera: mat('#5a4a9c', .65), madera2: mat('#3d3277', .75), negro: mat('#1c1838', .45), gris: mat('#4a4478', .5),
    naranja: mat('#f08a35', .6), azul: mat('#3f6fe0', .8), morado: mat('#7d4fd6', .8), verde: mat('#35a86b', .75), crema: mat('#d9d2f0', .85),
    metal: mat('#a9a6d6', .35, { metalness: .6 }), kraft: mat('#c9a06a', .9), kraft2: mat('#a98350', .9)
  };
  const poner = (padre, geo, x, y, z, m) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
  const caja = (padre, w, h, d, x, y, z, m, r = 0) => poner(padre, r ? new T.RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d), x, y, z, m);
  const cilindro = (padre, r1, r2, h, x, y, z, m, seg = 28) => poner(padre, new T.CylinderGeometry(r1, r2, h, seg), x, y, z, m);
  const tubo = (padre, puntos, r, m, seg = 40) => poner(padre, new T.TubeGeometry(new T.CatmullRomCurve3(puntos.map(p => new T.Vector3(...p))), seg, r, 6), 0, 0, 0, m);
  const dibujo = (w, h, f, rx = 1, ry = 1) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
  };
  let semilla = 7;
  const azar = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
  const cargador = new T.TextureLoader();
  // Carga una imagen y la recorta para llenar una superficie de proporción dada
  const imagen = (src, proporcion, listo, foco = .5) => cargador.load(src, t => {
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const p = t.image.width / t.image.height;
    if (p > proporcion) { t.repeat.set(proporcion / p, 1); t.offset.set((1 - proporcion / p) / 2, 0); }
    else { t.repeat.set(1, p / proporcion); t.offset.set(0, (1 - p / proporcion) * foco); }
    listo(t); alCargar();
  });
  const lamina = (padre, w, h, x, y, z, src, foco) => {
    const m = mat('#4a3f86', .7), o = poner(padre, new T.PlaneGeometry(w, h), x, y, z, m); o.castShadow = false;
    if (src) imagen(src, w / h, t => { m.map = t; m.color.set('#fff'); m.needsUpdate = true; }, foco);
    return o;
  };
  const difuso = dibujo(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#ffffff70'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  // Resplandor: un círculo difuso que suma luz
  const brillo = (padre, x, y, z, tam, color, fuerza) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: difuso, color, opacity: fuerza, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
    s.position.set(x, y, z); s.scale.setScalar(tam); padre.add(s); return s;
  };
  // Un grupo es un lugar que se puede tocar. "vivo" quiere decir que se mueve y no se funde con el resto.
  const grupo = (lugar, x, y, z, vivo) => { const g = new T.Group(); g.position.set(x, y, z); g.userData.lugar = lugar; g.userData.vivo = vivo; mundo.add(g); return g; };
  const movil = (padre, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.userData.vivo = true; padre.add(g); return g; };

  /* ---------- altillo ---------- */
  const tablas = dibujo(512, 512, (c, w) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = `hsl(${246 + azar() * 10} ${36 + azar() * 10}% ${30 + azar() * 7}%)`; c.fillRect(0, i * 64, w, 64);
      for (let k = 0; k < 22; k++) { c.fillStyle = `rgba(12,8,40,${azar() * .2})`; c.fillRect(azar() * w, i * 64 + azar() * 62, 60 + azar() * 220, 1 + azar() * 2); }
      c.fillStyle = 'rgba(8,5,30,.6)'; c.fillRect(0, i * 64, w, 2); c.fillRect((i * 197) % w, i * 64, 2, 64);
    }
  }, 3, 3);
  const rayas = dibujo(128, 8, (c, w, h) => { c.fillStyle = '#5548a6'; c.fillRect(0, 0, w, h); c.fillStyle = '#4c409a'; c.fillRect(0, 0, 64, h); c.fillStyle = '#41368a'; c.fillRect(0, 0, 2, h); c.fillRect(64, 0, 2, h); }, 13, 1);
  const pared = mat('#fff', .95, { map: rayas }), lisa = mat('#4a3f94', .95), zocalo = mat('#382e78', .8);
  const piso = caja(mundo, 7, .1, 7, 0, -.05, 1, mat('#fff', .55, { map: tablas })); piso.userData = { piso: true, vivo: true };
  const sinSombra = o => (o.castShadow = false, o);
  caja(mundo, 7, 3.9, .1, 0, 1.95, -2.05, pared);
  sinSombra(caja(mundo, 7, 3.9, .1, 0, 1.95, 4.45, pared));
  caja(mundo, .1, 3.9, 7, -3.3, 1.95, 1, lisa);
  sinSombra(caja(mundo, .1, 5, 7, 3.4, 2.5, 1, lisa));
  sinSombra(caja(mundo, 7, .1, 7, 0, 3.75, 1, lisa));
  [[-1.985, 6.6], [4.385, 6.6]].forEach(([z, w]) => { caja(mundo, w, .62, .03, 0, .31, z, zocalo); caja(mundo, w, .05, .06, 0, .64, z, M.madera2); });
  [-3.235, 3.335].forEach(x => { caja(mundo, .03, .62, 6.5, x, .31, 1.2, zocalo); caja(mundo, .06, .05, 6.5, x, .64, 1.2, M.madera2); });
  // Vigas del techo
  [2.2, 3.5].forEach(z => sinSombra(caja(mundo, 6.7, .16, .16, 0, 3.62, z, M.madera2)));
  // Techo inclinado, con el hueco del tragaluz. También se abre hacia el centro del cuarto.
  const techo = new T.Group(); techo.position.set(.5, 3.15, -2.02); techo.rotation.order = 'ZXY'; techo.rotation.z = -Math.atan2(2.2, 2.8); techo.rotation.x = -.62; mundo.add(techo);
  const V = { x0: .98, x1: 2.4, z0: .26, z1: 1.55 };
  const trozo = (x0, x1, z0, z1) => caja(techo, x1 - x0, .12, z1 - z0, (x0 + x1) / 2, .06, (z0 + z1) / 2, lisa);
  trozo(-6, V.x0, -1.2, 11); trozo(V.x1, 7, -1.2, 11); trozo(V.x0, V.x1, -1.2, V.z0); trozo(V.x0, V.x1, V.z1, 11);
  const mx = (V.x0 + V.x1) / 2, mz = (V.z0 + V.z1) / 2, an = V.x1 - V.x0, al = V.z1 - V.z0;
  const marco = new T.Group(); marco.userData.lugar = 'cielo'; techo.add(marco);
  [[V.x0, mz, .08, al + .08], [V.x1, mz, .08, al + .08], [mx, V.z0, an, .08], [mx, V.z1, an, .08], [mx, mz, .035, al], [mx, mz, an, .035]].forEach(([x, z, w, d], i) => caja(marco, w, i < 4 ? .2 : .05, d, x, .04, z, i < 4 ? M.madera : M.madera2));
  [.06, 1.9].forEach(z => caja(techo, 4.6, .14, .14, 1.9, -.06, z, M.madera2));

  /* ---------- cielo ---------- */
  // hora, arriba, horizonte, luz que entra, fuerza de esa luz, luz del cuarto, estrellas
  const HORAS = [[0, '#0a1245', '#2c4bb0', '#7d9bff', 5.5, .8, 1], [5, '#101a5c', '#3a4fb8', '#8a9dff', 5, .85, .9], [6.7, '#5367d6', '#ffb27d', '#ffbc93', 6.5, 1.15, .15], [9, '#2f7df0', '#a8dcff', '#dfeaff', 8, 1.7, 0], [16.5, '#2f7df0', '#b5dcff', '#ffeedd', 8, 1.7, 0], [18.7, '#4a3bb0', '#ff8f4d', '#ff9a5c', 7.5, 1.1, .1], [20.5, '#101a5c', '#4a3fb0', '#8a92ff', 5, .85, .9], [24, '#0a1245', '#2c4bb0', '#7d9bff', 5.5, .8, 1]];
  const cie = document.createElement('canvas'); cie.width = cie.height = 320; const cx = cie.getContext('2d');
  const texCielo = new T.CanvasTexture(cie); texCielo.colorSpace = T.SRGBColorSpace;
  const estrellas = Array.from({ length: 90 }, () => [azar() * 320, azar() * 300, .5 + azar() * 1.3, azar() * 7]);
  const nubes = Array.from({ length: 4 }, (_, i) => [i * 110 + azar() * 40, 70 + azar() * 190, .6 + azar() * .6]);
  const c1 = new T.Color(), c2 = new T.Color();
  let ahora = {};
  function calcular(hora) {
    const i = Math.max(1, HORAS.findIndex(h => h[0] > hora % 24)), a = HORAS[i - 1], b = HORAS[i], k = (hora % 24 - a[0]) / (b[0] - a[0]);
    const mezcla = j => '#' + c1.set(a[j]).lerp(c2.set(b[j]), k).getHexString(), num = j => a[j] + (b[j] - a[j]) * k;
    ahora = { arriba: mezcla(1), abajo: mezcla(2), luz: mezcla(3), fuerza: num(4), cuarto: num(5), estrellas: num(6) };
  }
  function pintarCielo(t) {
    const { arriba, abajo, estrellas: ver } = ahora, W = 320;
    const g = cx.createLinearGradient(0, 0, W * .5, W); g.addColorStop(.1, arriba); g.addColorStop(1, abajo); cx.fillStyle = g; cx.fillRect(0, 0, W, W);
    cx.fillStyle = '#fff';
    if (ver > .02) {
      estrellas.forEach(([x, y, r, f]) => { cx.globalAlpha = ver * (.55 + .45 * Math.sin(t * 1.6 + f)); cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); });
      cx.globalAlpha = ver; cx.fillStyle = '#e9ecff'; cx.beginPath(); cx.arc(150, 170, 21, 0, 7); cx.fill();
      cx.fillStyle = '#c3caf5'; [[144, 163, 5], [157, 176, 4], [147, 179, 3]].forEach(([x, y, r]) => { cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); });
      // Una estrella fugaz cada tanto
      const f = t % 11; if (f > 9.6 && f < 10.4) { const k = (f - 9.6) / .8, x = 40 + k * 230, y = 40 + k * 90, s = cx.createLinearGradient(x - 60, y - 24, x, y); s.addColorStop(0, '#fff0'); s.addColorStop(1, '#fff'); cx.globalAlpha = ver * Math.sin(k * Math.PI); cx.strokeStyle = s; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x - 60, y - 24); cx.lineTo(x, y); cx.stroke(); }
    }
    nubes.forEach(([x0, y, e]) => { const x = (x0 + t * 5 * e) % 460 - 70; cx.globalAlpha = .1 + (1 - ver) * .5; cx.fillStyle = '#fff'; cx.beginPath(); [[0, 0, 22], [24, -9, 26], [50, 0, 20], [24, 7, 24]].forEach(([dx, dy, r]) => { cx.moveTo(x + dx * e + r * e, y + dy * e); cx.ellipse(x + dx * e, y + dy * e, r * e, r * e * .62, 0, 0, 7); }); cx.fill(); });
    cx.globalAlpha = 1; texCielo.needsUpdate = true;
  }
  const cielo = new T.Mesh(new T.PlaneGeometry(2.9, 3.1), plana('#fff', { map: texCielo, side: T.DoubleSide, toneMapped: false }));
  cielo.rotation.x = Math.PI / 2; cielo.position.set(mx, .5, mz); cielo.userData.vivo = true; marco.add(cielo);

  /* ---------- luces ---------- */
  const ambiente = new T.HemisphereLight('#8f8cff', '#40308a', 1.2); mundo.add(ambiente);
  const relleno = new T.PointLight('#7a6bff', 5, 9, 1.4); relleno.position.set(-.4, 2.5, 2.3); mundo.add(relleno);
  // Aplique junto a la puerta y luz de la mesita del teléfono
  const luzPuerta = new T.PointLight('#ff9a4a', 5, 4.2, 1.5); luzPuerta.position.set(.5, 2.35, 3.9); mundo.add(luzPuerta);
  const luzTel = new T.PointLight('#8f6bff', 4, 3.6, 1.5); luzTel.position.set(2.2, 1.9, 1.6); mundo.add(luzTel);
  const centroV = new T.Vector3(), dirV = new T.Vector3(.56, .8, -.2).normalize();
  techo.updateMatrixWorld(); centroV.set(mx, 0, mz).applyMatrix4(techo.matrixWorld);
  const astro = new T.DirectionalLight('#fff', 5); astro.position.copy(centroV).addScaledVector(dirV, 4); astro.target.position.copy(centroV); astro.castShadow = true;
  astro.shadow.mapSize.set(2048, 2048); astro.shadow.bias = -.0006; astro.shadow.normalBias = .02;
  Object.assign(astro.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: .1, far: 14 }); mundo.add(astro, astro.target);
  // El rayo que entra por el tragaluz
  const esquinas = [[V.x0, V.z0], [V.x1, V.z0], [V.x1, V.z1], [V.x0, V.z1]].map(([x, z]) => new T.Vector3(x, 0, z).applyMatrix4(techo.matrixWorld));
  const pos = [], col = [];
  esquinas.forEach((a, i) => { const b = esquinas[(i + 1) % 4], f = p => p.clone().addScaledVector(dirV, -(p.y / dirV.y) * .92), A = f(a), B = f(b); [[a, 1], [b, 1], [B, 0], [a, 1], [B, 0], [A, 0]].forEach(([p, k]) => { pos.push(p.x, p.y, p.z); col.push(k, k, k); }); });
  const geoRayo = new T.BufferGeometry(); geoRayo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geoRayo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const rayoLuz = new T.Mesh(geoRayo, plana('#fff', { vertexColors: true, blending: T.AdditiveBlending, transparent: true, opacity: .04, depthWrite: false, side: T.DoubleSide })); rayoLuz.userData = { vivo: true, aire: true }; mundo.add(rayoLuz);
  const N = 90, polvo = Array.from({ length: N }, () => [azar(), azar(), azar(), azar() * 7]);
  const geoPolvo = new T.BufferGeometry(); geoPolvo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(N * 3), 3));
  const motas = new T.Points(geoPolvo, new T.PointsMaterial({ map: difuso, size: .035, transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false })); motas.frustumCulled = false; mundo.add(motas);
  const pv = new T.Vector3();
  function moverPolvo(t) {
    const p = geoPolvo.attributes.position;
    polvo.forEach(([u, v, w, f], i) => { const k = (w + t * .012) % 1; pv.set(V.x0 + u * an, 0, V.z0 + v * al).applyMatrix4(techo.matrixWorld).addScaledVector(dirV, -k * 2.6); p.setXYZ(i, pv.x + Math.sin(t * .4 + f) * .08, pv.y, pv.z + Math.cos(t * .3 + f) * .08); });
    p.needsUpdate = true;
  }
  // Guirnalda: da la vuelta por las paredes y baja por la viga
  const guirnalda = grupo('luces', 0, 0, 0), focos = [];
  const tramo = (pts, n) => {
    const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
    sinSombra(poner(guirnalda, new T.TubeGeometry(cv, 80, .009, 5), 0, 0, 0, M.negro));
    for (let i = 0; i < n; i++) {
      const p = cv.getPointAt((i + .5) / n), m = plana('#ffd9a0', { toneMapped: false });
      const b = poner(guirnalda, new T.SphereGeometry(.03, 10, 8), p.x, p.y - .045, p.z, m); b.scale.y = 1.25; b.castShadow = b.receiveShadow = false; b.userData.vivo = true;
      sinSombra(cilindro(guirnalda, .013, .013, .03, p.x, p.y - .01, p.z, M.negro, 8));
      focos.push({ m, s: brillo(guirnalda, p.x - Math.sign(p.x) * Math.min(.17, Math.max(0, Math.abs(p.x) - 2.4)), p.y - .045, p.z + (p.z < -1.5 ? .17 : 0), .34, '#ff9a45', .7), f: azar() * 7, golpe: 0 });
    }
  };
  tramo([[-3.2, 2.72, 4.3], [-3.18, 2.45, 3.6], [-3.2, 2.72, 2.8], [-3.18, 2.45, 2], [-3.2, 2.72, 1.2], [-3.18, 2.45, .4], [-3.2, 2.72, -.4], [-3.18, 2.45, -1.2], [-3.2, 2.84, -1.93]], 17);
  tramo([[-3.2, 2.86, -1.93], [-2.6, 2.6, -1.9], [-1.95, 2.82, -1.93], [-1.25, 2.56, -1.9], [-.5, 2.82, -1.93], [.15, 2.6, -1.9], [.72, 2.84, -1.93]], 16);
  tramo([0, 1, 2, 3, 4, 5, 6].map(i => new T.Vector3(.3 + i * .5, i % 2 ? -.2 : -.14, .13).applyMatrix4(techo.matrixWorld).toArray()), 12);
  const luzG = [[-1.2, 2.45, -1.45], [1.7, 1.95, -.2], [-2.7, 2.3, 1.6]].map(p => { const l = new T.PointLight('#ff9440', 4, 4, 1.6); l.position.set(...p); mundo.add(l); return l; });

  /* ---------- piezas que se toman en la mano ---------- */
  // Cada lugar guarda sus piezas: { g, w, h, item, casa } o solo { item } si no tiene un sitio propio
  const piezas = { 'sobre-mi': [], cine: [], libros: [], juegos: [], musica: [], trabajo: [], recorrido: [], contacto: [] };
  const colorDe = img => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 1, 1); const [r, g, b] = x.getImageData(0, 0, 1, 1).data; return `rgb(${r},${g},${b})`; };
  const partir = (c, texto, ancho) => texto.split(/\s+/).reduce((l, p) => { const u = l[l.length - 1]; if (u && c.measureText(u + ' ' + p).width < ancho) l[l.length - 1] = u + ' ' + p; else l.push(p); return l; }, []);
  const reverso = (item, fondo) => dibujo(270, 400, (c, w, h) => {
    c.fillStyle = fondo; c.fillRect(0, 0, w, h); c.fillStyle = '#0d0b26a0'; c.fillRect(0, 0, w, h); c.fillStyle = '#f3f1ff';
    c.font = '700 30px "Space Grotesk", sans-serif'; let y = 60; partir(c, item.titulo, w - 48).forEach(l => { c.fillText(l, 24, y); y += 34; });
    c.font = '500 20px "DM Sans", sans-serif'; c.fillText(item.tipo, 24, y + 6); y += 52; partir(c, item.nota || '', w - 48).slice(0, 8).forEach(l => { c.fillText(l, 24, y); y += 27; });
  });
  const cartel = (item, w, h) => dibujo(270, Math.round(270 * h / w), (c, W, H) => { c.fillStyle = '#3a2f92'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = '700 34px "Space Grotesk", sans-serif'; partir(c, item.titulo, W - 40).forEach((l, i) => c.fillText(l, 22, 60 + i * 40)); });
  // Tapa con imagen propia: brilla un poco para que se lea en la penumbra, y más cuando está en la mano
  const conLuz = (m, t) => { m.map = m.emissiveMap = t; m.color.set('#fff'); m.emissive.set('#fff'); m.emissiveIntensity = .22; m.needsUpdate = true; };
  function volumen(item, w, h, d, tipo) {
    const g = new T.Group(); g.userData.vivo = true;
    const frente = mat('#4a3f86', .55), lomo = mat('#3a2f7a', .6), atras = mat('#fff', .7), hojas = tipo === 'libro' ? M.crema : lomo;
    // Caras: derecha, izquierda, arriba, abajo, frente, atrás
    poner(g, new T.BoxGeometry(w, h, d), 0, 0, 0, [hojas, lomo, hojas, hojas, frente, atras]);
    const p = { g, w, h, item, luz: frente, vestida: false };
    p.vestir = () => {
      if (p.vestida) return; p.vestida = true;
      const poner2 = fondo => { lomo.color.set(tipo === 'libro' ? fondo : '#1c1838'); conLuz(atras, reverso(item, fondo)); };
      if (item.imagen) imagen(item.imagen, w / h, t => { conLuz(frente, t); poner2(colorDe(t.image)); }, .5);
      else { conLuz(frente, cartel(item, w, h)); poner2('#3a2f92'); }
    };
    return p;
  }
  // Coloca una pieza en su sitio; sin sitio, sale de adentro del mueble
  function guardar(lugar, p, padre, sitio, giro = [0, 0, 0], respaldo) {
    if (p.g) {
      padre.updateMatrixWorld(true);
      p.g.rotation.set(...giro); p.g.position.set(...(sitio || respaldo)).applyMatrix4(padre.matrixWorld);
      const q = new T.Quaternion(); padre.getWorldQuaternion(q); p.g.quaternion.premultiply(q);
      p.casa = { pos: p.g.position.clone(), quat: p.g.quaternion.clone() }; p.oculta = !sitio; p.g.visible = !!sitio;
      p.g.userData.lugar = lugar; p.g.userData.pieza = piezas[lugar].length; mundo.add(p.g); if (sitio) p.vestir?.();
      p.k = 0;
    }
    piezas[lugar].push(p); return p;
  }

  /* ---------- sobre mí: retrato y ruedas de stats en la pared izquierda ---------- */
  const muro = new T.Group(); muro.position.set(-3.235, 0, 0); muro.rotation.y = Math.PI / 2; mundo.add(muro); // x del muro = -z del cuarto
  const retrato = new T.Group(); retrato.userData.lugar = 'sobre-mi'; retrato.position.set(-1.85, 1.62, 0); muro.add(retrato);
  caja(retrato, .93, 1.27, .05, 0, 0, .02, M.madera, .012);
  const matRetrato = plana('#1a1140', { toneMapped: false }), foto = poner(retrato, new T.PlaneGeometry(.84, 1.177), 0, 0, .048, matRetrato); foto.castShadow = false; foto.userData = { vivo: true, pieza: 0 };
  imagen('assets/retrato.jpg', .84 / 1.177, t => { matRetrato.map = t; matRetrato.color.set('#fff'); matRetrato.needsUpdate = true; });
  const haloR = new T.Mesh(new T.PlaneGeometry(2.8, 2.8), plana('#7a3df0', { map: difuso, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); haloR.position.z = .008; haloR.userData = { vivo: true, aire: true }; retrato.add(haloR);
  piezas['sobre-mi'].push({ item: { tipo: 'retrato' } });
  const ruedas = Object.values(RUEDAS).map((rueda, i) => {
    const [aroC, formaC] = [[COLOR.naranja, '#8a4df0'], [COLOR.verde, '#3f74f5']][i], R = .5, n = rueda.stats.length;
    const g = new T.Group(); g.userData = { lugar: 'sobre-mi', pieza: i + 1, vivo: true }; g.position.set([-.52, .62][i], 1.62, .02); muro.add(g);
    const lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = 1024; const c = lienzo.getContext('2d');
    const tex = new T.CanvasTexture(lienzo); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const ang = k => k / n * 2 * Math.PI - Math.PI / 2;
    function pintar(activa) {
      c.setTransform(1, 0, 0, 1, 512, 512); c.clearRect(-512, -512, 1024, 1024); c.lineCap = 'butt';
      c.fillStyle = '#120e36'; c.beginPath(); c.arc(0, 0, 510, 0, 7); c.fill();
      if (activa >= 0) { c.fillStyle = '#ffffff24'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 425, ang(activa - .5), ang(activa + .5)); c.fill(); }
      c.strokeStyle = aroC; c.lineWidth = 76; c.beginPath(); c.arc(0, 0, 468, 0, 7); c.stroke();
      c.lineWidth = 3; for (let k = 0; k < 120; k++) { const a = k * Math.PI / 60, r = k % 5 ? 404 : 394; c.beginPath(); c.moveTo(r * Math.cos(a), r * Math.sin(a)); c.lineTo(420 * Math.cos(a), 420 * Math.sin(a)); c.stroke(); }
      c.beginPath(); c.arc(0, 0, 300, 0, 7); c.stroke(); c.globalAlpha = .75;
      for (let k = 0; k < n; k++) { const a = ang(k), x = Math.cos(a), y = Math.sin(a); c.beginPath(); c.moveTo(0, 0); c.lineTo(300 * x, 300 * y); for (let j = 1; j <= 5; j++) { c.moveTo(60 * j * x - 9 * y, 60 * j * y + 9 * x); c.lineTo(60 * j * x + 9 * y, 60 * j * y - 9 * x); } c.stroke(); }
      c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'middle';
      rueda.stats.forEach(([nombre, v], k) => {
        const a = ang(k), abajo = Math.sin(a) > .3;
        c.fillStyle = k === activa ? aroC : '#f3f1ff'; c.font = `700 ${n > 7 ? 54 : 66}px "Space Grotesk", sans-serif`; c.fillText(letra(v), 350 * Math.cos(a), 350 * Math.sin(a));
        // Nombre curvo sobre el aro; abajo se escribe al revés para que se lea derecho
        c.fillStyle = '#170f33'; c.font = `700 ${n > 7 ? 35 : 41}px "Space Grotesk", sans-serif`;
        const total = c.measureText(nombre).width / 468, s = abajo ? -1 : 1; let b = a - s * total / 2;
        [...nombre].forEach(ch => { const w = c.measureText(ch).width / 468; b += s * w / 2; c.save(); c.rotate(b + Math.PI / 2); c.translate(0, -468); if (abajo) c.rotate(Math.PI); c.fillText(ch, 0, 2); c.restore(); b += s * w / 2; });
      });
      tex.needsUpdate = true;
    }
    pintar(-1);
    const disco = cilindro(g, R, R, .035, 0, 0, 0, M.madera2, 64); disco.rotation.x = Math.PI / 2;
    const cara = poner(g, new T.CircleGeometry(R, 72), 0, 0, .019, mat('#777', .7, { map: tex, emissiveMap: tex, emissive: '#fff', emissiveIntensity: .42 })); cara.castShadow = false;
    [[R, .014], [R * .835, .006]].forEach(([r, e]) => poner(g, new T.TorusGeometry(r, e, 10, 90), 0, 0, .022, mat(aroC, .35, { metalness: .4, emissive: aroC, emissiveIntensity: .25 })).castShadow = false);
    // El polígono es una gema facetada que sale de la rueda
    const pts = rueda.stats.map(([, v], k) => [Math.max(.07, v / 100) * R * .586 * Math.cos(ang(k)), -Math.max(.07, v / 100) * R * .586 * Math.sin(ang(k))]), ps = [];
    pts.forEach((p, k) => { const q = pts[(k + 1) % n]; ps.push(0, 0, .13, q[0], q[1], .035, p[0], p[1], .035, p[0], p[1], .035, q[0], q[1], .035, q[0], q[1], 0, p[0], p[1], .035, q[0], q[1], 0, p[0], p[1], 0); });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); geo.computeVertexNormals();
    const gema = poner(g, geo, 0, 0, .018, mat(formaC, .22, { metalness: .15, emissive: formaC, emissiveIntensity: .45, transparent: true, opacity: .86, side: T.DoubleSide })); gema.castShadow = false;
    const r = { g, gema, pintar, activa: -1, n, elegir(k) { r.activa = k; pintar(k); }, sector: punto => { const l = g.worldToLocal(punto.clone()), a = Math.atan2(-l.y, l.x) + Math.PI / 2; return Math.round(((a + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * n) % n; } };
    piezas['sobre-mi'].push({ item: { tipo: 'rueda', rueda, r } });
    return r;
  });

  /* ---------- trabajo: escritorio, laptop y las tres marcas ---------- */
  const mesa = grupo('trabajo', -2.48, 0, -1.6);
  caja(mesa, 1.4, .05, .72, 0, .76, 0, M.madera, .012); caja(mesa, .42, .66, .62, -.44, .4, 0, M.madera2, .01);
  [.24, .46, .66].forEach(y => { caja(mesa, .36, .17, .02, -.44, y - .03, .315, M.madera, .008); cilindro(mesa, .014, .014, .02, -.44, y - .03, .335, M.naranja, 12).rotation.x = Math.PI / 2; });
  [-.28, .28].forEach(z => cilindro(mesa, .022, .018, .74, .62, .37, z, M.madera2, 12));
  const laptop = new T.Group(); laptop.position.set(-.18, .785, .08); laptop.userData.pieza = 0; mesa.add(laptop);
  caja(laptop, .62, .02, .4, 0, .012, 0, M.metal, .008); sinSombra(caja(laptop, .54, .004, .2, 0, .024, -.04, M.negro));
  const tapa = movil(laptop, 0, .02, -.19); tapa.rotation.x = -.2;
  caja(tapa, .62, .41, .014, 0, .205, 0, M.metal, .006);
  const pantLaptop = new T.Mesh(new T.PlaneGeometry(.58, .37), plana('#fff', { toneMapped: false, map: dibujo(870, 555, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#eaf1ff'); g.addColorStop(1, '#c9d6ff'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#5b2a86'; c.beginPath(); c.arc(168, 321, 24, 0, 7); c.fill(); c.font = '700 159px "Space Grotesk", sans-serif'; c.fillStyle = '#17123c'; c.fillText('jotapg', 204, 342);
  }) })); pantLaptop.position.set(0, .207, .009); tapa.add(pantLaptop);
  brillo(laptop, 0, .24, -.12, 1.7, '#4a78ff', .4);
  const luzLaptop = new T.PointLight('#6a93ff', 2.4, 2.6, 1.7); luzLaptop.position.set(-2.66, 1.05, -1.05); mundo.add(luzLaptop);
  const lampara = grupo('luces', -1.93, .785, -1.76);
  cilindro(lampara, .09, .1, .025, 0, .012, 0, M.naranja); cilindro(lampara, .011, .011, .4, 0, .2, 0, M.naranja, 10);
  const pantallaL = sinSombra(cilindro(lampara, .075, .16, .19, 0, .45, 0, mat('#ff9d42', .7, { emissive: '#ff7a1f', emissiveIntensity: .9, side: T.DoubleSide }), 36)); pantallaL.userData.vivo = true;
  const halo = brillo(lampara, 0, .42, .1, 1.5, '#ff8a35', .5);
  const luzLamp = new T.PointLight('#ff9a4a', 7, 4.6, 1.6); luzLamp.position.set(-1.95, 1.25, -1.45); luzLamp.castShadow = true; luzLamp.shadow.mapSize.set(1024, 1024); luzLamp.shadow.bias = -.004; luzLamp.shadow.radius = 5; mundo.add(luzLamp);
  const silla = grupo('', -1.72, 0, -.55); silla.rotation.y = -1.05;
  caja(silla, .42, .05, .4, 0, .45, 0, M.azul, .02); caja(silla, .4, .2, .035, 0, .74, .2, M.azul, .015);
  [[-.17, -.16], [.17, -.16], [-.17, .18], [.17, .18]].forEach(([x, z]) => cilindro(silla, .014, .012, z > 0 ? .82 : .45, x, z > 0 ? .41 : .22, z, M.metal, 10));
  caja(mundo, 1.16, .04, .28, -2.52, 1.6, -1.86, M.madera, .008);

  // Textos y enlaces salen de la versión en texto de la página, para no escribirlos dos veces
  const de = (m, s) => document.querySelector(`[data-marca=${m}] ${s}`), parrafos = m => [...document.querySelectorAll(`[data-marca=${m}] .cuento p`)].map(p => p.textContent);
  const [j1, j2] = parrafos('jotapg'), [n1, n2] = parrafos('negro');
  piezas.trabajo.push({ g: null, item: { titulo: '.jotapg', tipo: j1, nota: j2.split('.')[0] + '.', enlace: de('jotapg', '.boton').href, boton: 'Visitar .jotapg' } });
  document.querySelectorAll('[data-pieza=invitacion]').forEach((a, i) => {
    const p = volumen({ titulo: a.querySelector('b').textContent, tipo: 'Invitación de boda, .jotapg', imagen: a.querySelector('img').getAttribute('src'), enlace: a.href, boton: 'Abrir invitación' }, .125, .25, .014, 'caja');
    guardar('trabajo', p, mundo, [-2.3 + i * .125, .915, -1.5 + i * .05], [-.14, -.12 - i * .1, 0]);
  });
  const sello = new Image(); sello.src = 'assets/negro-logo.png';
  const estampado = (w, h, fondo, tinta, ancho, y) => {
    const t = dibujo(w, h, (c) => { c.fillStyle = fondo; c.fillRect(0, 0, w, h); }), c = t.image.getContext('2d');
    sello.decode().then(() => { const o = document.createElement('canvas'), an2 = w * ancho, al2 = an2 * sello.naturalHeight / sello.naturalWidth; o.width = an2; o.height = al2; const x = o.getContext('2d'); x.drawImage(sello, 0, 0, an2, al2); x.globalCompositeOperation = 'source-in'; x.fillStyle = tinta; x.fillRect(0, 0, an2, al2); c.drawImage(o, (w - an2) / 2, h * y - al2 / 2); t.needsUpdate = true; alCargar(); }).catch(() => {});
    return t;
  };
  const brilla = t => { const m = mat('#fff', .85); conLuz(m, t); return m; };
  { // El Negro: bolsa, caja y carta
    const bolsa = new T.Group(); bolsa.userData.vivo = true; const fr = brilla(estampado(512, 700, '#c9a06a', '#22190F', .76, .5));
    poner(bolsa, new T.BoxGeometry(.2, .27, .1), 0, -.02, 0, [M.kraft2, M.kraft2, M.kraft2, M.kraft2, fr, fr]);
    [.045, -.045].forEach(z => tubo(bolsa, [[-.045, .11, z], [-.045, .165, z], [-.03, .18, z], [.03, .18, z], [.045, .165, z], [.045, .11, z]], .005, M.kraft2, 24));
    guardar('trabajo', { g: bolsa, w: .24, h: .37, luz: fr, item: { titulo: 'El Negro', tipo: n1, nota: n2 } }, mundo, [-2.94, 1.775, -1.86], [0, .25, 0]);
    const burger = new T.Group(); burger.userData.vivo = true; const cubierta = brilla(estampado(700, 420, '#c9a06a', '#22190F', .62, .5)), base = brilla(estampado(700, 260, '#a98350', '#22190F', .34, .5));
    const trapecio = (y, h, a, b, m) => { const o = poner(burger, new T.CylinderGeometry(a * Math.SQRT1_2, b * Math.SQRT1_2, h, 4, 1), 0, y, 0, m); o.rotation.y = Math.PI / 4; return o; };
    trapecio(.05, .1, .17, .235, M.kraft); trapecio(-.045, .09, .235, .19, M.kraft2);
    const plano = (w, h, y, z, inc, m) => { const o = sinSombra(poner(burger, new T.PlaneGeometry(w, h), 0, y, z, m)); o.rotation.x = inc; };
    plano(.165, .099, .05, .1022, -.314, cubierta); plano(.17, .063, -.045, .1072, .244, base);
    const arriba = sinSombra(poner(burger, new T.PlaneGeometry(.165, .099), 0, .101, 0, cubierta)); arriba.rotation.x = -Math.PI / 2;
    guardar('trabajo', { g: burger, w: .26, h: .24, luz: cubierta, item: { titulo: 'El Negro, caja', tipo: 'Empaque para llevar', nota: 'Cartón kraft y una sola tinta.' }, icono: 'Caja' }, mundo, [-2.66, 1.71, -1.84], [0, -.2, 0]);
    const carta = volumen({ titulo: 'El Negro, carta', tipo: 'Menú de hamburguesas', imagen: 'assets/negro-carta.jpg' }, .3, .208, .012, 'caja');
    guardar('trabajo', carta, mundo, [-2.39, 1.72, -1.9], [-.12, 0, 0]);
  }
  { // Migaja: una caja con un logo distinto en cada cara
    const caras = Array.from({ length: 6 }, () => mat('#4a3f86', .6)), g = new T.Group(); g.userData.vivo = true;
    poner(g, new T.BoxGeometry(.2, .166, .2), 0, 0, 0, caras);
    imagen('assets/migaja-logos.jpg', 1000 / 1250, t => caras.forEach((m, i) => { const u = t.clone(); u.repeat.set(.488, .32); u.offset.set(i % 2 * .5 + .006, (2 - (i >> 1)) / 3 + .0066); u.needsUpdate = true; conLuz(m, u); }));
    guardar('trabajo', { g, w: .27, h: .25, luces: caras, item: { titulo: 'Migaja', tipo: parrafos('migaja')[0], nota: 'Gira la caja, cada cara lleva un logo.', imagen: 'assets/migaja-logos.jpg' } }, mundo, [-2.1, 1.705, -1.85], [0, .5, 0]);
  }

  /* ---------- librero ---------- */
  const libros = grupo('libros', -1.13, 0, -1.78);
  caja(libros, 1.1, 2.12, .03, 0, 1.06, -.16, M.madera2);
  [-.55, .55].forEach(x => caja(libros, .045, 2.12, .34, x, 1.06, 0, M.madera));
  const filas = [1.605, 1.095, .585, .075];
  [.05, .56, 1.07, 1.58, 2.1].forEach(y => caja(libros, 1.12, .045, .34, 0, y, 0, M.madera));
  const tonos = ['#4f7df0', '#8a5ae0', '#3fae74', '#f0913f', '#2f4bb0', '#d9d2f0', '#5c3fae', '#2f8f8a'].map(c => mat(c, .75));
  const orden = [[0, 0], [1, 2], [2, 0], [3, 2], [0, 2], [2, 2], [1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]], ocupado = new Set();
  Biblioteca.deSala(items, 'libros').forEach((item, i) => {
    const s = orden[i]; if (s) ocupado.add(s.join());
    guardar('libros', volumen(item, .27, .4, .045, 'libro'), libros, s && [-.35 + s[1] * .35, filas[s[0]] + .2, .08], [-.05, 0, 0], [0, 1.1, -.1]);
  });
  filas.forEach((y, f) => [0, 1, 2].forEach(c => {
    if (ocupado.has([f, c].join())) return;
    let x = -.52 + c * .35; const hasta = x + .345;
    while (x < hasta - .02) {
      const w = Math.min(.03 + azar() * .035, hasta - x), h = .29 + azar() * .13;
      const l = caja(libros, w - .003, h, .21, x + w / 2, y + h / 2, .02, tonos[azar() * tonos.length | 0]);
      if (azar() > .5) sinSombra(caja(libros, w - .002, .014, .213, x + w / 2, y + h * .8, .021, M.crema));
      if (azar() > .94) l.rotation.z = -.1;
      x += w;
    }
  }));
  const camaraF = new T.Group(); camaraF.position.set(-.95, 2.125, -1.72); camaraF.rotation.y = .25; mundo.add(camaraF);
  caja(camaraF, .2, .13, .09, 0, .065, 0, M.negro, .015); caja(camaraF, .2, .035, .092, 0, .115, 0, M.metal, .008); caja(camaraF, .07, .035, .06, 0, .145, 0, M.negro, .008);
  [[.052, .06, .06], [.044, .03, .1]].forEach(([r, l, z]) => cilindro(camaraF, r, r, l, 0, .06, z, M.gris).rotation.x = Math.PI / 2);
  poner(camaraF, new T.CircleGeometry(.036, 24), 0, .06, .1161, mat('#3a55d8', .1, { metalness: .4 }));

  /* ---------- tele, consola y juegos ---------- */
  const cine = grupo('cine', .22, 0, -1.66);
  caja(cine, 1.55, .05, .5, .04, .5, 0, M.madera, .015); caja(cine, 1.55, .05, .5, .04, .12, 0, M.madera, .015);
  [-.71, .2, .79].forEach(x => caja(cine, .05, .42, .48, x, .3, 0, M.madera2)); caja(cine, 1.5, .4, .02, .04, .3, -.23, M.madera2);
  caja(cine, 1.02, .8, .5, -.17, .94, 0, M.negro, .08); caja(cine, .94, .71, .04, -.17, .95, .25, M.gris, .02);
  const matTele = plana('#26357a', { toneMapped: false }), geoTele = new T.PlaneGeometry(.82, .575, 16, 12), gp = geoTele.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setZ(i, .022 * (1 - (gp.getX(i) / .41) ** 2) * (1 - (gp.getY(i) / .2875) ** 2)); // vidrio curvo
  const pantalla = poner(cine, geoTele, -.17, .975, .272, matTele); pantalla.castShadow = false; pantalla.userData = { vivo: true, tele: true };
  [.09, .15, .21].forEach(x => cilindro(cine, .014, .014, .02, x, .63, .275, M.naranja, 16).rotation.x = Math.PI / 2);
  [-1, 1].forEach(s => { cilindro(cine, .006, .006, .36, -.17 + s * .09, 1.49, -.05, M.metal, 8).rotation.z = -s * .5; });
  const luzTele = new T.PointLight('#6f8cff', 4, 3.2, 1.6); luzTele.position.set(.05, .95, -.95); mundo.add(luzTele);
  brillo(cine, -.17, .97, .3, 1.9, '#4a6cff', .16);
  const canales = Biblioteca.deSala(items, 'cine');
  canales.forEach((item, i) => {
    const p = volumen(item, .135, .2, .018, 'caja'); p.quieta = true; // no va a la mano: se ve en la tele
    guardar('cine', p, cine, i < 6 && [-.6 + i * .125, .25, .1 + (i % 2) * .03], [-.1, .12, 0], [0, .3, 0]);
  });
  let canal = -1, zap = 0;
  function sintonizar(i) {
    if (!canales.length || i === canal) return;
    canal = (i + canales.length) % canales.length; zap = 1; const item = canales[canal];
    const ver = t => { if (canales[canal] === item) { matTele.map = t; matTele.color.set('#fff'); matTele.needsUpdate = true; } };
    if (item.textura) ver(item.textura); else if (item.imagen) imagen(item.imagen, .82 / .575, t => { item.textura = t; ver(t); }, .72); else ver(item.textura = cartel(item, .82, .575));
  }
  if (canales.length) sintonizar(0);

  const juegos = grupo('juegos', .75, .53, -1.62);
  caja(juegos, .13, .36, .32, -.02, .18, 0, M.negro, .012);
  for (let i = 0; i < 5; i++) caja(juegos, .132, .008, .322, -.02, .05 + i * .03, 0, M.gris);
  sinSombra(caja(juegos, .1, .014, .006, -.02, .3, .162, plana(COLOR.verde, { toneMapped: false })));
  const luzLed = brillo(juegos, -.02, .3, .18, .45, COLOR.verde, .6);
  const mando = movil(juegos, -.15, -.475, 1.42); mando.rotation.y = .45;
  caja(mando, .24, .05, .13, 0, 0, 0, M.crema, .024);
  [-1, 1].forEach(s => { caja(mando, .075, .05, .17, s * .105, -.004, .05, M.crema, .024).rotation.y = s * .28; cilindro(mando, .022, .02, .03, s * .045, .035, .04, M.negro, 20); });
  Object.values(COLOR).forEach((c, i) => cilindro(mando, .011, .011, .012, .092 + [0, .021, 0, -.021][i], .03, -.018 + [-.021, 0, .021, 0][i], mat(c, .4, { emissive: c, emissiveIntensity: .5 }), 12));
  tubo(juegos, [[-.18, -.48, 1.34], [-.22, -.505, 1.05], [.1, -.505, .85], [.21, -.505, .5], [.24, -.4, .32], [.12, .0, .3], [-.02, .04, .17]], .007, M.negro, 50);
  Biblioteca.deSala(items, 'juegos').forEach((item, i) => guardar('juegos', volumen(item, .2, .285, .028, 'caja'), juegos, i < 2 && [-.17 + i * .23, -.23, .1], [-.1, -.08, 0], [0, -.2, 0]));

  /* ---------- recorrido: tarjetas colgadas sobre la tele ---------- */
  const cuerda = [[-.5, 2.36, -1.95], [-.05, 2.27, -1.93], [.4, 2.27, -1.93], [.86, 2.38, -1.95]]; sinSombra(tubo(mundo, cuerda, .006, M.crema, 40));
  const curva = new T.CatmullRomCurve3(cuerda.map(p => new T.Vector3(...p)));
  document.querySelectorAll('.camino li').forEach((li, i, todos) => {
    const anio = li.querySelector('b').textContent, texto = li.textContent.replace(anio, '').trim(), c = Object.values(COLOR)[i % 4], p = curva.getPointAt((i + .5) / todos.length);
    const g = new T.Group(); g.userData = { vivo: true, lugar: 'recorrido', pieza: i }; g.position.copy(p); mundo.add(g);
    const frente = mat('#fff', .8); conLuz(frente, dibujo(480, 560, (x, w, h) => {
      x.fillStyle = '#f3f1ff'; x.fillRect(0, 0, w, h); x.fillStyle = c; x.fillRect(0, 0, w, 250); x.fillStyle = '#170f33'; x.font = '700 172px "Space Grotesk", sans-serif'; x.textAlign = 'center'; x.fillText(anio, w / 2, 186);
      x.font = '700 42px "DM Sans", sans-serif'; const l = partir(x, texto, w - 60); l.forEach((s, k) => x.fillText(s, w / 2, 330 + k * 52));
    }));
    poner(g, new T.BoxGeometry(.29, .338, .008), 0, -.175, 0, [M.crema, M.crema, M.crema, M.crema, frente, M.crema]);
    caja(g, .02, .06, .02, 0, 0, .008, M.naranja, .004);
    piezas.recorrido.push({ colgada: g, luz: frente, item: { titulo: anio, tipo: texto }, foco: [p.x, p.y - .175, p.z] });
  });

  /* ---------- alfombra, cama, cajonera con el discman ---------- */
  const alfombra = dibujo(512, 512, (c, w) => {
    [['#3a2d86', 256], ['#5b8cff', 238], ['#33277c', 226], ['#8a5ae0', 176], ['#33277c', 164], ['#ff9d42', 104], ['#33277c', 94], ['#3fae74', 44]].forEach(([k, r]) => { c.fillStyle = k; c.beginPath(); c.arc(w / 2, w / 2, r, 0, 7); c.fill(); });
    for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(10,6,40,${azar() * .18})`; c.fillRect(azar() * w, azar() * w, 2, 2); }
  });
  const tapete = sinSombra(cilindro(mundo, 1.2, 1.2, .025, .2, .013, .25, [M.morado, mat('#fff', 1, { map: alfombra }), M.morado], 64)); tapete.userData = { piso: true, vivo: true };
  const cama = new T.Group(); cama.position.set(2.2, 0, -1.48); mundo.add(cama);
  caja(cama, 1.95, .2, .98, 0, .2, 0, M.madera, .02); caja(cama, .06, .8, .98, -.96, .4, 0, M.madera, .02);
  [[-.9, .42], [.9, .42]].forEach(([x, z]) => cilindro(cama, .03, .025, .12, x, .06, z, M.madera2, 12));
  caja(cama, 1.86, .2, .92, .02, .38, 0, M.crema, .07);
  const manta = new T.PlaneGeometry(1.32, 1.34, 44, 40), pp = manta.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const u = pp.getX(i), v = .67 - pp.getY(i); // v va de la pared hacia el borde, y ahí cae
    const cae = Math.max(0, v - .94), dobl = Math.sin(u * 9 + v * 2.5) * .012 + Math.sin(u * 17 - v * 6) * .007;
    pp.setXYZ(i, u + (cae ? Math.sin(u * 7) * cae * .06 : 0), .525 - cae + dobl + (v < .94 ? Math.sin(v * 7 + u * 3) * .012 : 0) + Math.max(0, .06 - Math.abs(u + .6)) * .5, Math.min(v, .94) - .43 + (cae ? .02 + Math.sin(u * 19) * .018 * Math.min(1, cae * 6) : 0));
  }
  manta.computeVertexNormals(); poner(cama, manta, .32, 0, 0, mat('#4668e8', .95, { side: T.DoubleSide }));
  [[-.66, .58, -.12, M.morado, .1], [-.52, .6, .16, M.naranja, -.25]].forEach(([x, y, z, m, r]) => { const c = poner(cama, new T.SphereGeometry(.5, 24, 16), x, y, z, m); c.scale.set(.16, .38, .42); c.rotation.set(r, r * 2, -.45); });

  const cajon = grupo('musica', 2.42, 0, -.55); cajon.rotation.y = -.18;
  caja(cajon, .66, .5, .42, 0, .29, 0, M.crema, .015); caja(cajon, .72, .035, .47, 0, .555, 0, M.madera, .01);
  [.18, .4].forEach(y => { caja(cajon, .58, .18, .02, 0, y, .213, M.crema, .008); caja(cajon, .12, .018, .02, 0, y + .02, .228, M.madera2, .006); });
  [-.28, .28].forEach(x => [-.16, .16].forEach(z => cilindro(cajon, .02, .015, .06, x, .02, z, M.madera2, 10)));
  const musica = grupo('musica', 2.36, .575, -.52); musica.rotation.y = -.22;
  const disca = new T.Group(); disca.position.set(-.08, .15, -.02); disca.rotation.x = Math.PI / 2 - .42; musica.add(disca);
  cilindro(disca, .155, .155, .045, 0, 0, 0, M.metal, 48); cilindro(disca, .147, .147, .012, 0, .026, 0, M.negro, 48);
  const disco = poner(disca, new T.CircleGeometry(.13, 48), 0, .034, 0, mat('#fff', .25, { metalness: .35, map: dibujo(256, 256, (c, w) => {
    const g = c.createConicGradient(0, w / 2, w / 2); ['#dfe4ff', '#5b8cff', '#a06bff', '#dfe4ff', '#ff9d42', '#dfe4ff', '#4fd68a', '#5b8cff', '#dfe4ff'].forEach((k, i, a) => g.addColorStop(i / (a.length - 1), k));
    c.fillStyle = g; c.fillRect(0, 0, w, w); c.fillStyle = '#1c1838'; c.beginPath(); c.arc(w / 2, w / 2, 26, 0, 7); c.fill(); c.fillRect(121, 30, 14, 46);
  }) })); disco.rotation.x = -Math.PI / 2; disco.userData.vivo = true;
  caja(musica, .2, .03, .16, -.08, .012, -.03, M.madera2, .008);
  const audi = new T.Group(); audi.position.set(.2, .012, .07); audi.rotation.y = .5; musica.add(audi);
  poner(audi, new T.TorusGeometry(.085, .01, 8, 30, Math.PI), 0, .03, 0, M.negro).rotation.x = -1.25;
  [-1, 1].forEach(s => cilindro(audi, .042, .042, .03, s * .085, .03, 0, M.naranja, 22));
  tubo(musica, [[.12, .01, .1], [.05, .008, .16], [-.02, .008, .1], [-.05, .02, .02]], .004, M.negro, 24);
  const notas = ['♪', '♫', '♪'].map((n, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: dibujo(64, 64, c => { c.fillStyle = '#fff'; c.font = '52px sans-serif'; c.textAlign = 'center'; c.fillText(n, 32, 50); }), color: [COLOR.naranja, COLOR.verde, COLOR.morado][i], transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(.1); musica.add(s); return s; });
  piezas.musica.push({ item: { titulo: 'Bolero del cuarto', tipo: 'Pieza original en la menor, tocada en vivo por la página', bolero: true } });
  Biblioteca.deSala(items, 'musica').forEach((item, i) => guardar('musica', volumen(item, .2, .2, .014, 'caja'), cajon, i < 3 && [-.24 + i * .06, .68, -.17], [-.2, .1, 0], [0, .4, 0]));

  /* ---------- contacto: teléfono en una mesita ---------- */
  const tel = grupo('contacto', 2.62, 0, .95);
  cilindro(tel, .3, .3, .035, 0, .6, 0, M.madera, 48); cilindro(tel, .03, .03, .56, 0, .3, 0, M.madera2, 16); cilindro(tel, .19, .2, .03, 0, .015, 0, M.madera2, 36);
  const fono = new T.Group(); fono.position.set(0, .62, 0); fono.rotation.y = -1.15; tel.add(fono);
  const cuerpo = mat('#7d4fd6', .3), base4 = cilindro(fono, .1, .165, .1, 0, .05, 0, cuerpo, 4); base4.rotation.y = Math.PI / 4; caja(fono, .24, .025, .24, 0, .012, 0, cuerpo, .012);
  const dial = new T.Group(); dial.position.set(0, .062, .099); dial.rotation.x = -.62; fono.add(dial);
  cilindro(dial, .062, .066, .012, 0, 0, 0, M.crema, 36).rotation.x = Math.PI / 2; cilindro(dial, .02, .02, .016, 0, 0, .002, M.naranja, 24).rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) { const a = i * .56 - .9; cilindro(dial, .009, .009, .014, Math.cos(a) * .043, Math.sin(a) * .043, .002, M.negro, 12).rotation.x = Math.PI / 2; }
  const auri = movil(fono, 0, .135, -.01); tubo(auri, [[-.125, 0, 0], [-.07, .028, 0], [.07, .028, 0], [.125, 0, 0]], .017, cuerpo, 24);
  [-1, 1].forEach(s => { cilindro(auri, .034, .04, .035, s * .125, -.012, 0, cuerpo, 24); });
  piezas.contacto.push({ item: { titulo: document.querySelector('#contacto h2').textContent, tipo: 'Escríbeme por donde te quede mejor.', enlaces: [...document.querySelectorAll('.redes a')].map(a => [a.textContent, a.href]) } });

  /* ---------- plantas, pesas, fotos, puerta ---------- */
  const hoja = ['#4fc27f', '#3aa876', '#74dd92'].map(c => mat(c, .6, { side: T.DoubleSide, emissive: '#1f8a4a', emissiveIntensity: .28 }));
  const geoHoja = new T.SphereGeometry(.5, 10, 8);
  const ponerHoja = (padre, x, y, z, ancho, largo, rx, ry, rz, i) => { const h = poner(padre, geoHoja, x, y, z, hoja[i % 3]); h.scale.set(ancho, largo, .018); h.rotation.set(rx, ry, rz); };
  // Planta que cuelga del librero
  cilindro(mundo, .08, .06, .12, -1.5, 2.18, -1.72, M.naranja);
  for (let i = 0; i < 5; i++) for (let k = 0; k < 4 + i % 3 * 2; k++) { const a = i * 1.1 - 1.9; ponerHoja(mundo, -1.5 + Math.sin(a) * (.07 + Math.min(k, 2) * .045), 2.26 - k * .085, -1.65 + Math.cos(a) * .05 + Math.min(k, 2) * .05, .07, .09, .2, 0, a + (k % 2 ? .7 : -.7), i + k); }
  const maceta = (x, z, e, giro) => {
    const p = grupo('planta', x, 0, z), hs = movil(p, 0, .3, 0); p.scale.setScalar(e); p.rotation.y = giro;
    cilindro(p, .19, .14, .34, 0, .17, 0, M.morado); cilindro(p, .175, .175, .02, 0, .335, 0, M.negro);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26, inc = .08 + i * .035, alto = .55 + (i * 37 % 5) * .11, hx = Math.sin(a) * inc * 2.4, hz = Math.cos(a) * inc * 2.4;
      tubo(hs, [[Math.sin(a) * .03, 0, Math.cos(a) * .03], [hx * .4, alto * .5, hz * .4], [hx, alto, hz]], .009, hoja[1], 12);
      for (let k = 0; k < 5; k++) { const f = .35 + k * .16, s = k % 2 ? 1 : -1; ponerHoja(hs, hx * f + s * .075, alto * f + .05, hz * f + .02, .12, .24, -.25, a * .3, -s * (.95 - k * .13), i + k); }
      ponerHoja(hs, hx, alto + .1, hz, .11, .24, -.2, a, hx * .6, i);
    }
    return hs;
  };
  const matas = [maceta(-2.92, 1.18, .74, .4), maceta(2.8, 3.8, 1.15, -2.2)];
  [[1.62, .55, .5], [1.5, .83, .25]].forEach(([x, z, r]) => { const g = new T.Group(); g.position.set(x, .08, z); g.rotation.y = r; mundo.add(g); cilindro(g, .015, .015, .28, 0, 0, 0, M.metal, 12).rotation.z = Math.PI / 2; [-.14, -.1, .1, .14].forEach(d => { const R = Math.abs(d) > .12 ? .06 : .078; cilindro(g, R, R, .034, d, 0, 0, M.gris, 8).rotation.z = Math.PI / 2; }); });
  caja(mundo, .45, .53, .035, 1.78, 1.42, -1.98, M.madera2, .008); lamina(mundo, .38, .46, 1.78, 1.42, -1.96, 'assets/photo-running.jpg', .5);
  const atras = new T.Group(); atras.position.set(0, 0, 4.38); atras.rotation.y = Math.PI; mundo.add(atras);
  caja(atras, 1.04, 2.2, .06, .7, 1.1, 0, M.madera2, .01); caja(atras, .9, 2.08, .05, .7, 1.05, .03, M.madera, .01);
  [[.72, .8], [1.62, .72]].forEach(([y, h]) => caja(atras, .66, h, .02, .7, y - .1, .055, M.madera2, .012)); poner(atras, new T.SphereGeometry(.035, 20, 14), 1.06, 1.02, .1, M.naranja);
  sinSombra(caja(mundo, .95, .02, .55, -.7, .012, 3.95, M.verde, .008));
  caja(atras, .72, .86, .04, -1.1, 1.65, .01, M.madera2, .008); lamina(atras, .64, .78, -1.1, 1.65, .035, 'assets/photo-trekking.jpg', .25);
  // Rincón de los hobbies: atril con un cuadro y micrófono
  const atril = new T.Group(); atril.position.set(2.75, 0, 2.55); atril.rotation.y = -1.75; mundo.add(atril);
  [[-.3, .12, .1], [.3, .12, -.1]].forEach(([x, z, r]) => { cilindro(atril, .016, .016, 1.75, x * .75, .86, z * .5, M.madera, 10).rotation.z = r; });
  cilindro(atril, .016, .016, 1.7, 0, .82, -.28, M.madera, 10).rotation.x = .3; caja(atril, .72, .035, .09, 0, .72, .13, M.madera2, .008);
  const cuadroP = new T.Group(); cuadroP.position.set(0, 1.09, .13); cuadroP.rotation.x = -.08; atril.add(cuadroP); caja(cuadroP, .78, .7, .03, 0, 0, 0, M.crema);
  const mLienzo = mat('#fff', .9); conLuz(mLienzo, dibujo(520, 460, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b2a8c'); g.addColorStop(.55, '#a06bff'); g.addColorStop(.8, '#ff9d42'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffe2b0'; c.beginPath(); c.arc(360, 190, 52, 0, 7); c.fill();
    [['#5b3fc0', 270, 60], ['#2f57c9', 330, 44], ['#2f8f6a', 385, 28]].forEach(([k, y, r], i) => { c.fillStyle = k; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 10) c.lineTo(x, y + Math.sin(x / 70 + i * 2) * r * .6 + Math.sin(x / 31 + i) * r * .3); c.lineTo(w, h); c.fill(); });
  })); sinSombra(poner(cuadroP, new T.PlaneGeometry(.74, .655), 0, 0, .017, mLienzo));
  const micro = new T.Group(); micro.position.set(2.35, 0, 1.72); micro.rotation.y = -1.9; mundo.add(micro);
  cilindro(micro, .15, .16, .025, 0, .012, 0, M.negro, 32); cilindro(micro, .011, .011, 1.32, 0, .67, 0, M.metal, 12); const cab = new T.Group(); cab.position.set(0, 1.36, .02); cab.rotation.x = .75; micro.add(cab);
  cilindro(cab, .026, .018, .17, 0, 0, 0, M.negro, 20); poner(cab, new T.SphereGeometry(.042, 20, 14), 0, .11, 0, M.metal); cilindro(cab, .03, .03, .012, 0, .08, 0, M.naranja, 20);

  const aplique = plana('#ffc070', { toneMapped: false }); const bombilla = poner(mundo, new T.SphereGeometry(.075, 20, 14), .02, 2.2, 4.27, aplique); bombilla.castShadow = false; bombilla.userData = { vivo: true, lugar: 'luces' };
  cilindro(mundo, .05, .05, .03, .02, 2.2, 4.36, M.naranja).rotation.x = Math.PI / 2;
  // Aro que marca hacia dónde se camina
  const paso = new T.Mesh(new T.RingGeometry(.12, .16, 40), plana('#fff', { transparent: true, opacity: 0, depthWrite: false })); paso.rotation.x = -Math.PI / 2; paso.position.y = .03; paso.userData = { vivo: true, aire: true }; mundo.add(paso);
  // Luz que sigue a la cámara para ver bien lo que se tiene cerca
  const cercana = new T.PointLight('#fff4e6', 0, 2.6, 1.2); mundo.add(cercana);

  /* ---------- fundir lo que no se mueve: muchas menos piezas que dibujar ---------- */
  function fundir() {
    mundo.updateMatrixWorld(true);
    const lotes = new Map();
    const mirar = (o, lugar, pieza) => {
      if (o.userData.vivo) return;
      if (o.userData.lugar !== undefined) lugar = o.userData.lugar; if (o.userData.pieza !== undefined) pieza = o.userData.pieza;
      if (o.isMesh && !Array.isArray(o.material) && !o.material.transparent) {
        const k = [o.material.uuid, o.castShadow, o.receiveShadow, lugar, pieza].join();
        if (!lotes.has(k)) lotes.set(k, { m: o.material, c: o.castShadow, r: o.receiveShadow, lugar, pieza, mallas: [] });
        lotes.get(k).mallas.push(o);
      }
      o.children.forEach(h => mirar(h, lugar, pieza));
    };
    mirar(mundo);
    lotes.forEach(({ m, c, r, lugar, pieza, mallas }) => {
      if (mallas.length < 2) return;
      const geos = mallas.map(o => { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); Object.keys(g.attributes).forEach(a => ['position', 'normal', 'uv'].includes(a) || g.deleteAttribute(a)); g.clearGroups(); return g; });
      const f = new T.Mesh(T.mergeGeometries(geos), m); f.castShadow = c; f.receiveShadow = r; f.userData = { lugar, pieza }; mundo.add(f);
      mallas.forEach(o => { o.removeFromParent(); });
    });
  }
  fundir();
  const tocables = []; mundo.traverse(o => { if (o.isMesh && !o.userData.aire) tocables.push(o); });

  /* ---------- cuadro a cuadro ---------- */
  const e = { hora: 0, luzK: 0, encendido: 1, gira: false, encima: null, lugar: null, empuje: 0 };
  function ajustar() {
    calcular(e.hora); const c = ahora, k = e.luzK;
    astro.color.set(c.luz); astro.intensity = c.fuerza; rayoLuz.material.color.set(c.luz); motas.material.color.set(c.luz);
    ambiente.intensity = c.cuarto * (.55 + .45 * k); relleno.intensity = c.cuarto * (1.4 + 2 * k);
    luzLamp.intensity = 7 * k; luzPuerta.intensity = 5.5 * k; aplique.color.setRGB(.2 + .8 * k, .15 + .6 * k, .25 + .1 * k); luzTel.intensity = 2 + 2.6 * k; pantallaL.material.emissiveIntensity = .95 * k; halo.material.opacity = .5 * k;
  }
  function cuadro(t, dt) {
    const ir = (a, b, v) => quieto ? b : a + (b - a) * (1 - Math.exp(-dt * v)), E = id => e.encima === id || e.lugar === id ? 1 : 0;
    // Guirnalda: al entrar se prende foco por foco; cada nota del bolero enciende algunos
    const sumas = [0, 0, 0], cuantos = [16, 12, 17];
    focos.forEach((f, i) => {
      const tr = i < 17 ? 2 : i < 33 ? 0 : 1, on = Math.min(1, Math.max(0, e.encendido * (focos.length + 6) - i) / 5);
      f.golpe *= Math.exp(-dt * 4); const k = e.luzK * on * ((e.gira ? .45 : .85) + .12 * Math.sin(t * 1.3 + f.f) + f.golpe * 1.2);
      f.m.color.setRGB(.16 + k * .84, .13 + k * .46, .25 - k * .05); f.s.material.opacity = k * .62; sumas[tr] += k / cuantos[tr];
    });
    luzG.forEach((l, i) => l.intensity = [4.4, 3.8, 3.6][i] * sumas[i]);
    haloR.material.opacity = .28 + .3 * (1 - e.luzK);
    zap *= Math.exp(-dt * 7); luzTele.intensity = 3.2 + Math.sin(t * 7) * .15 + zap * 4; if (matTele.map) matTele.color.setScalar(1 + zap * 1.4);
    // La imagen de la tele se pasea de arriba a abajo
    const tx = matTele.map; if (tx && !quieto && tx.repeat.y < 1) tx.offset.y = (1 - tx.repeat.y) * (.5 + .46 * Math.sin(t * .35 + 1.2));
    mando.position.y = ir(mando.position.y, -.475 + E('juegos') * .1, 8); mando.rotation.z = (mando.position.y + .475) * Math.sin(t * 5) * 1.6;
    luzLed.material.opacity = .5 + .2 * Math.sin(t * 2) + E('juegos') * .3;
    tapa.rotation.x = ir(tapa.rotation.x, -.2 - (e.encima === 'trabajo') * .1, 8);
    if (e.gira || E('musica')) disco.rotation.z -= dt * (e.gira ? 5 : 1.6);
    notas.forEach((s, i) => { const k = (t * .35 + i / 3) % 1; s.position.set(-.05 + Math.sin(k * 6 + i * 2) * .1 + i * .05, .25 + k * .5, .1); s.material.opacity = e.gira ? Math.sin(k * Math.PI) : 0; });
    e.empuje *= Math.exp(-dt * 1.6); matas.forEach((h, i) => { h.rotation.z = Math.sin(t * .9 + i) * .012 + Math.sin(t * 7) * e.empuje * .14; h.rotation.x = Math.cos(t * .7 + i) * .01; });
    auri.rotation.z = E('contacto') * Math.sin(t * 38) * .05 * (Math.sin(t * 3) > .2); auri.position.y = .135 + Math.abs(auri.rotation.z) * .2;
    piezas.recorrido.forEach((p, i) => { p.colgada.rotation.x = Math.sin(t * .8 + i) * .015; p.colgada.rotation.z = Math.sin(t * .6 + i * 2) * .02; });
    ruedas.forEach(r => { const k = r.gema.userData.k = ir(r.gema.userData.k ?? .02, e.encendido > .4 ? 1 : .02, 3); r.gema.scale.set(k, k, .4 + .6 * k); r.gema.rotation.z = (1 - k) * -2.4; });
    paso.material.opacity *= Math.exp(-dt * 2.2);
    pintarCielo(t); moverPolvo(t);
  }
  return { mundo, piezas, piso, tocables, ruedas, focos, paso, cercana, estado: e, ajustar, cuadro, sintonizar };
}
