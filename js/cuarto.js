// El cuarto en 3D: un altillo de noche. El cielo del tragaluz sigue la hora de quien visita.
// Lee biblioteca.json: lo último que se sube aparece también en la tele, el librero y los juegos.
window.Cuarto = null;
(() => {
  const escena = document.getElementById('escena'), lienzo = escena.querySelector('canvas');
  const enlaces = Object.fromEntries([...escena.querySelectorAll('.objetos a')].map(a => [a.dataset.objeto, a]));
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLOR = { azul: '#5b8cff', morado: '#a06bff', verde: '#4fd68a', naranja: '#ff9d42' };
  const DE = { cine: COLOR.azul, libros: COLOR.morado, juegos: COLOR.verde, musica: COLOR.naranja, trabajo: COLOR.azul, cielo: COLOR.azul, luces: COLOR.naranja, planta: COLOR.verde };

  // Three.js pesa: se descarga recién cuando el cuarto está por aparecer
  new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting) return;
    o.disconnect();
    const s = document.createElement('script');
    s.src = 'js/three.js';
    s.onload = () => { try { construir(); } catch (e) { console.warn(e); sin3d(); } };
    s.onerror = sin3d;
    document.head.append(s);
  }, { rootMargin: '900px' }).observe(escena);
  function sin3d() { escena.classList.add('sin-3d'); window.Cuarto = null; }

  function construir() {
    const T = THREE;
    const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true });
    render.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.75 : 2));
    render.shadowMap.enabled = true;
    render.shadowMap.autoUpdate = false; // nada que haga sombra se mueve: se calcula una vez
    render.toneMapping = T.ACESFilmicToneMapping;
    render.toneMappingExposure = 1.3;
    const mundo = new T.Scene(), camara = new T.PerspectiveCamera(36, 1, .1, 40);
    mundo.background = new T.Color('#0d0b26');

    /* ---------- ayudas ---------- */
    const mat = (color, rough = .8, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, ...extra });
    const luzPlana = (color, extra = {}) => new T.MeshBasicMaterial({ color, ...extra });
    const M = {
      madera: mat('#5a4a9c', .65), madera2: mat('#3d3277', .75), negro: mat('#1c1838', .45), gris: mat('#4a4478', .5),
      naranja: mat('#f08a35', .6), azul: mat('#3f6fe0', .8), morado: mat('#7d4fd6', .8), verde: mat('#35a86b', .75), crema: mat('#d9d2f0', .85), metal: mat('#a9a6d6', .35, { metalness: .6 })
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
      t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
      const p = t.image.width / t.image.height;
      if (p > proporcion) { t.repeat.set(proporcion / p, 1); t.offset.set((1 - proporcion / p) / 2, 0); }
      else { t.repeat.set(1, p / proporcion); t.offset.set(0, (1 - p / proporcion) * foco); }
      listo(t); pedir();
    });
    const lamina = (padre, w, h, x, y, z, src, foco) => {
      const m = mat('#4a3f86', .7), o = poner(padre, new T.PlaneGeometry(w, h), x, y, z, m); o.castShadow = false;
      if (src) imagen(src, w / h, t => { m.map = t; m.color.set('#fff'); m.needsUpdate = true; }, foco);
      return o;
    };
    // Resplandor: un círculo difuso que suma luz
    const difuso = dibujo(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#ffffff70'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
    const brillo = (padre, x, y, z, tam, color, fuerza) => {
      const s = new T.Sprite(new T.SpriteMaterial({ map: difuso, color, opacity: fuerza, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
      s.position.set(x, y, z); s.scale.setScalar(tam); padre.add(s); return s;
    };
    const O = {};
    const grupo = (id, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); g.userData.id = id; mundo.add(g); return O[id] = g; };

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
    caja(mundo, 7, .1, 7, 0, -.05, 1, mat('#fff', .6, { map: tablas }));
    caja(mundo, 7, 3.9, .1, 0, 1.95, -2.05, pared);
    caja(mundo, .1, 3.9, 7, -3.3, 1.95, 1, lisa);
    caja(mundo, .1, 5, 7, 3.4, 2.5, 1, lisa).castShadow = false;
    caja(mundo, 6.6, .62, .03, 0, .31, -1.985, zocalo); caja(mundo, 6.6, .05, .06, 0, .64, -1.98, M.madera2);
    caja(mundo, .03, .62, 6, -3.235, .31, 1, zocalo); caja(mundo, .06, .05, 6, -3.23, .64, 1, M.madera2);
    caja(mundo, 7, .1, 7, 0, 3.75, 1, lisa).castShadow = false;
    // Techo inclinado, con el hueco del tragaluz
    const techo = new T.Group(); techo.position.set(.5, 3.15, -2.02); techo.rotation.order = 'ZXY'; techo.rotation.z = -Math.atan2(2.2, 2.8); techo.rotation.x = -.62; mundo.add(techo); // también se abre hacia quien mira
    const V = { x0: .98, x1: 2.4, z0: .26, z1: 1.55 };
    const trozo = (x0, x1, z0, z1) => caja(techo, x1 - x0, .12, z1 - z0, (x0 + x1) / 2, .06, (z0 + z1) / 2, lisa);
    trozo(-6, V.x0, -1.2, 6); trozo(V.x1, 4.6, -1.2, 6); trozo(V.x0, V.x1, -1.2, V.z0); trozo(V.x0, V.x1, V.z1, 6);
    const mx = (V.x0 + V.x1) / 2, mz = (V.z0 + V.z1) / 2, an = V.x1 - V.x0, al = V.z1 - V.z0;
    const marco = grupo('cielo', 0, 0, 0); mundo.remove(marco); techo.add(marco);
    [[V.x0, mz, .08, al + .08], [V.x1, mz, .08, al + .08], [mx, V.z0, an, .08], [mx, V.z1, an, .08], [mx, mz, .035, al], [mx, mz, an, .035]].forEach(([x, z, w, d], i) => caja(marco, w, i < 4 ? .2 : .05, d, x, .04, z, i < 4 ? M.madera : M.madera2));
    [.06, 1.9].forEach(z => caja(techo, 4.6, .14, .14, 1.9, -.06, z, M.madera2));

    /* ---------- cielo ---------- */
    // hora, arriba, horizonte, luz que entra, fuerza de esa luz, luz del cuarto, estrellas
    const HORAS = [[0, '#0a1245', '#2c4bb0', '#7d9bff', 5.5, .72, 1], [5, '#101a5c', '#3a4fb8', '#8a9dff', 5, .75, .9], [6.7, '#5367d6', '#ffb27d', '#ffbc93', 6.5, 1.05, .15], [9, '#2f7df0', '#a8dcff', '#dfeaff', 8, 1.6, 0], [16.5, '#2f7df0', '#b5dcff', '#ffeedd', 8, 1.6, 0], [18.7, '#4a3bb0', '#ff8f4d', '#ff9a5c', 7.5, 1, .1], [20.5, '#101a5c', '#4a3fb0', '#8a92ff', 5, .75, .9], [24, '#0a1245', '#2c4bb0', '#7d9bff', 5.5, .72, 1]];
    const reloj = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
    let hora = reloj(), destino = null, luces = true;
    const cie = document.createElement('canvas'); cie.width = cie.height = 320; const cx = cie.getContext('2d');
    const texCielo = new T.CanvasTexture(cie); texCielo.colorSpace = T.SRGBColorSpace;
    const estrellas = Array.from({ length: 90 }, () => [azar() * 320, azar() * 300, .5 + azar() * 1.3, azar() * 7]);
    const nubes = Array.from({ length: 4 }, (_, i) => [i * 110 + azar() * 40, 70 + azar() * 190, .6 + azar() * .6]);
    const c1 = new T.Color(), c2 = new T.Color();
    let ahoraCielo = {};
    function calcular() {
      const i = Math.max(1, HORAS.findIndex(h => h[0] > hora % 24)), a = HORAS[i - 1], b = HORAS[i], k = (hora % 24 - a[0]) / (b[0] - a[0]);
      const mezcla = j => '#' + c1.set(a[j]).lerp(c2.set(b[j]), k).getHexString(), num = j => a[j] + (b[j] - a[j]) * k;
      ahoraCielo = { arriba: mezcla(1), abajo: mezcla(2), luz: mezcla(3), fuerza: num(4), cuarto: num(5), estrellas: num(6) };
    }
    function pintarCielo(t) {
      const { arriba, abajo, estrellas: ver } = ahoraCielo, W = 320;
      const g = cx.createLinearGradient(0, 0, W * .5, W); g.addColorStop(.1, arriba); g.addColorStop(1, abajo); cx.fillStyle = g; cx.fillRect(0, 0, W, W);
      cx.fillStyle = '#fff';
      if (ver > .02) {
        estrellas.forEach(([x, y, r, f]) => { cx.globalAlpha = ver * (.55 + .45 * Math.sin(t * 1.6 + f)); cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); });
        // Luna
        cx.globalAlpha = ver; cx.fillStyle = '#e9ecff'; cx.beginPath(); cx.arc(150, 170, 21, 0, 7); cx.fill();
        cx.fillStyle = '#c3caf5'; [[144, 163, 5], [157, 176, 4], [147, 179, 3]].forEach(([x, y, r]) => { cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); });
        // Una estrella fugaz cada tanto
        const f = t % 11; if (f > 9.6 && f < 10.4) { const k = (f - 9.6) / .8, x = 40 + k * 230, y = 40 + k * 90, s = cx.createLinearGradient(x - 60, y - 24, x, y); s.addColorStop(0, '#fff0'); s.addColorStop(1, '#fff'); cx.globalAlpha = ver * Math.sin(k * Math.PI); cx.strokeStyle = s; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x - 60, y - 24); cx.lineTo(x, y); cx.stroke(); }
      }
      nubes.forEach(([x0, y, e]) => { const x = (x0 + t * 5 * e) % 460 - 70; cx.globalAlpha = .1 + (1 - ver) * .5; cx.fillStyle = '#fff'; cx.beginPath(); [[0, 0, 22], [24, -9, 26], [50, 0, 20], [24, 7, 24]].forEach(([dx, dy, r]) => { cx.moveTo(x + dx * e + r * e, y + dy * e); cx.ellipse(x + dx * e, y + dy * e, r * e, r * e * .62, 0, 0, 7); }); cx.fill(); });
      cx.globalAlpha = 1; texCielo.needsUpdate = true;
    }
    const cielo = new T.Mesh(new T.PlaneGeometry(2.9, 3.1), luzPlana('#fff', { map: texCielo, side: T.DoubleSide, toneMapped: false }));
    cielo.rotation.set(Math.PI / 2, 0, 0); cielo.position.set(mx, .5, mz); marco.add(cielo);

    /* ---------- luces ---------- */
    const ambiente = new T.HemisphereLight('#8f8cff', '#40308a', 1.2); mundo.add(ambiente);
    const relleno = new T.PointLight('#7a6bff', 5, 9, 1.4); relleno.position.set(-.6, 2.3, 2.2); mundo.add(relleno);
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
    const rayoLuz = new T.Mesh(geoRayo, luzPlana('#fff', { vertexColors: true, blending: T.AdditiveBlending, transparent: true, opacity: .035, depthWrite: false, side: T.DoubleSide })); mundo.add(rayoLuz);
    // Polvo flotando en el rayo
    const N = 70, polvo = Array.from({ length: N }, () => [azar(), azar(), azar(), azar() * 7]);
    const geoPolvo = new T.BufferGeometry(); geoPolvo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(N * 3), 3));
    const motas = new T.Points(geoPolvo, new T.PointsMaterial({ map: difuso, size: .035, transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false })); motas.frustumCulled = false; mundo.add(motas);
    const pv = new T.Vector3();
    function moverPolvo(t) {
      const p = geoPolvo.attributes.position;
      polvo.forEach(([u, v, w, f], i) => { const k = (w + t * .012) % 1; pv.set(V.x0 + u * an, 0, V.z0 + v * al).applyMatrix4(techo.matrixWorld).addScaledVector(dirV, -k * 2.6); p.setXYZ(i, pv.x + Math.sin(t * .4 + f) * .08, pv.y, pv.z + Math.cos(t * .3 + f) * .08); });
      p.needsUpdate = true;
    }

    // Guirnalda: un tramo en la pared del fondo y otro en la viga
    const guirnalda = grupo('luces', 0, 0, 0), focos = [];
    const tramo = (pts, n) => {
      const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
      const cable = poner(guirnalda, new T.TubeGeometry(cv, 80, .009, 5), 0, 0, 0, M.negro); cable.castShadow = false;
      for (let i = 0; i < n; i++) {
        const p = cv.getPointAt((i + .5) / n), m = luzPlana('#ffd9a0', { toneMapped: false });
        const b = poner(guirnalda, new T.SphereGeometry(.03, 12, 10), p.x, p.y - .045, p.z, m); b.scale.y = 1.25; b.castShadow = b.receiveShadow = false;
        const c = cilindro(guirnalda, .013, .013, .03, p.x, p.y - .01, p.z, M.negro, 8); c.castShadow = false;
        focos.push({ m, s: brillo(guirnalda, p.x, p.y - .045, p.z + .02, .34, '#ff9a45', .7), f: azar() * 7, golpe: 0 });
      }
    };
    tramo([[-3.2, 2.86, -1.93], [-2.6, 2.6, -1.9], [-1.95, 2.82, -1.93], [-1.25, 2.56, -1.9], [-.5, 2.82, -1.93], [.15, 2.6, -1.9], [.72, 2.84, -1.93]], 17);
    tramo([0, 1, 2, 3, 4, 5, 6].map(i => { const v = new T.Vector3(.3 + i * .5, i % 2 ? -.2 : -.14, .13).applyMatrix4(techo.matrixWorld); return v.toArray(); }), 12);
    const luzG1 = new T.PointLight('#ff9440', 4, 4, 1.6), luzG2 = new T.PointLight('#ff9440', 3.5, 3.6, 1.6); luzG1.position.set(-1.2, 2.45, -1.45); luzG2.position.set(1.7, 1.95, -.2); mundo.add(luzG1, luzG2);

    /* ---------- muebles y objetos ---------- */
    // Escritorio, laptop, lámpara y silla
    const mesa = new T.Group(); mesa.position.set(-2.48, 0, -1.6); mundo.add(mesa);
    caja(mesa, 1.4, .05, .72, 0, .76, 0, M.madera, .012); caja(mesa, .42, .66, .62, -.44, .4, 0, M.madera2, .01);
    [.24, .46, .66].forEach(y => { caja(mesa, .36, .17, .02, -.44, y - .03, .315, M.madera, .008); cilindro(mesa, .014, .014, .02, -.44, y - .03, .335, M.naranja, 12).rotation.x = Math.PI / 2; });
    [-.28, .28].forEach(z => cilindro(mesa, .022, .018, .74, .62, .37, z, M.madera2, 12));
    const trabajo = grupo('trabajo', -2.5, .785, -1.5);
    caja(trabajo, .62, .02, .4, 0, .012, 0, M.metal, .008); caja(trabajo, .54, .004, .2, 0, .024, -.04, M.negro).castShadow = false;
    const tapa = new T.Group(); tapa.position.set(0, .02, -.19); tapa.rotation.x = -.2; trabajo.add(tapa);
    caja(tapa, .62, .41, .014, 0, .205, 0, M.metal, .006);
    const matLaptop = luzPlana('#fff', { toneMapped: false, map: dibujo(580, 370, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#eaf1ff'); g.addColorStop(1, '#c9d6ff'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#5b2a86'; c.beginPath(); c.arc(112, 214, 16, 0, 7); c.fill(); c.font = '700 106px "Space Grotesk", sans-serif'; c.fillStyle = '#17123c'; c.fillText('jotapg', 136, 228);
    }) });
    const pantLaptop = new T.Mesh(new T.PlaneGeometry(.58, .37), matLaptop); pantLaptop.position.set(0, .207, .009); tapa.add(pantLaptop);
    brillo(trabajo, 0, .24, -.1, 1.7, '#4a78ff', .55);
    const luzLaptop = new T.PointLight('#6a93ff', 2.6, 2.6, 1.7); luzLaptop.position.set(-2.5, 1.05, -1.1); mundo.add(luzLaptop);
    cilindro(mesa, .045, .04, .1, .4, .835, .2, M.naranja, 24); caja(mesa, .24, .04, .17, -.55, .805, .14, M.verde, .004); caja(mesa, .22, .035, .16, -.54, .843, .14, M.morado, .004);
    const lampara = grupo('luces', -1.98, .785, -1.68); O.luces = guirnalda;
    cilindro(lampara, .09, .1, .025, 0, .012, 0, M.naranja); cilindro(lampara, .011, .011, .4, 0, .2, 0, M.naranja, 10);
    const pantallaL = cilindro(lampara, .075, .16, .19, 0, .45, 0, new T.MeshStandardMaterial({ color: '#ff9d42', emissive: '#ff7a1f', emissiveIntensity: .9, roughness: .7, side: T.DoubleSide }), 36); pantallaL.castShadow = false;
    const halo = brillo(lampara, 0, .42, .1, 1.5, '#ff8a35', .5);
    const luzLamp = new T.PointLight('#ff9a4a', 7, 4.6, 1.6); luzLamp.position.set(-1.98, 1.25, -1.45); luzLamp.castShadow = true; luzLamp.shadow.mapSize.set(1024, 1024); luzLamp.shadow.bias = -.004; luzLamp.shadow.radius = 5; mundo.add(luzLamp);
    const silla = new T.Group(); silla.position.set(-2.12, 0, -.72); silla.rotation.y = -.55; mundo.add(silla);
    caja(silla, .42, .05, .4, 0, .45, 0, M.azul, .02); caja(silla, .4, .2, .035, 0, .74, .2, M.azul, .015);
    [[-.17, -.16], [.17, -.16], [-.17, .18], [.17, .18]].forEach(([x, z]) => cilindro(silla, .014, .012, z > 0 ? .82 : .45, x, z > 0 ? .41 : .22, z, M.metal, 10));
    // Repisa con cámara, libros y una planta que cuelga
    caja(mundo, 1.1, .04, .24, -2.5, 1.68, -1.88, M.madera, .008);
    const camaraF = new T.Group(); camaraF.position.set(-2.78, 1.7, -1.86); camaraF.rotation.y = .25; mundo.add(camaraF);
    caja(camaraF, .2, .13, .09, 0, .065, 0, M.negro, .015); caja(camaraF, .2, .035, .092, 0, .115, 0, M.metal, .008); caja(camaraF, .07, .035, .06, 0, .145, 0, M.negro, .008);
    [[.052, .06, .06], [.044, .03, .1]].forEach(([r, l, z]) => cilindro(camaraF, r, r, l, 0, .06, z, M.gris).rotation.x = Math.PI / 2);
    const lente = new T.Mesh(new T.CircleGeometry(.036, 24), mat('#3a55d8', .1, { metalness: .4 })); lente.position.set(0, .06, .1161); camaraF.add(lente);
    [M.verde, M.naranja, M.azul, M.crema].forEach((m, i) => caja(mundo, .035 + i * .004, .2 + (i % 2) * .035, .15, -2.53 + i * .045, 1.8 + (i % 2) * .017, -1.87, m));
    const hoja = ['#4fc27f', '#3aa876', '#74dd92'].map(c => mat(c, .6, { side: T.DoubleSide, emissive: '#1f8a4a', emissiveIntensity: .28 }));
    const geoHoja = new T.SphereGeometry(.5, 10, 8);
    const ponerHoja = (padre, x, y, z, ancho, largo, rx, ry, rz, i) => { const h = poner(padre, geoHoja, x, y, z, hoja[i % 3]); h.scale.set(ancho, largo, .018); h.rotation.set(rx, ry, rz); return h; };
    cilindro(mundo, .08, .06, .12, -2.12, 1.76, -1.87, M.naranja);
    for (let i = 0; i < 5; i++) for (let k = 0; k < 4 + i % 3 * 2; k++) { const a = i * 1.1 - .9; ponerHoja(mundo, -2.12 + Math.sin(a) * (.07 + Math.min(k, 2) * .035), 1.84 - k * .085, -1.8 + Math.cos(a) * .05, .07, .09, .2, 0, a + (k % 2 ? .7 : -.7), i + k); }

    // Librero
    const libros = grupo('libros', -1.13, 0, -1.78);
    caja(libros, 1.1, 2.12, .03, 0, 1.06, -.16, M.madera2);
    [-.55, .55].forEach(x => caja(libros, .045, 2.12, .34, x, 1.06, 0, M.madera));
    [.05, .56, 1.07, 1.58, 2.1].forEach(y => caja(libros, 1.12, .045, .34, 0, y, 0, M.madera));
    const tonos = ['#4f7df0', '#8a5ae0', '#3fae74', '#f0913f', '#2f4bb0', '#d9d2f0', '#5c3fae', '#2f8f8a'].map(c => mat(c, .75));
    const llenar = (y, desde, hasta) => {
      let x = desde;
      while (x < hasta - .03) {
        const w = Math.min(.03 + azar() * .035, hasta - x), h = .29 + azar() * .13;
        const l = caja(libros, w - .003, h, .21, x + w / 2, y + h / 2, .02, tonos[azar() * tonos.length | 0]);
        if (azar() > .5) caja(libros, w - .002, .014, .213, x + w / 2, y + h * .8, .021, M.crema).castShadow = false;
        if (azar() > .94 && x > desde + .1) l.rotation.z = -.12;
        x += w;
      }
    };
    llenar(.075, -.52, .52); llenar(.585, -.04, .52); llenar(1.095, -.52, .05); llenar(1.605, -.02, .52);

    // Tele y mueble
    const cine = grupo('cine', .22, 0, -1.66);
    caja(cine, 1.55, .05, .5, .04, .5, 0, M.madera, .015); caja(cine, 1.55, .05, .5, .04, .12, 0, M.madera, .015);
    [-.71, .2, .79].forEach(x => caja(cine, .05, .42, .48, x, .3, 0, M.madera2));
    caja(cine, 1.02, .8, .5, -.17, .94, 0, M.negro, .08); caja(cine, .94, .71, .04, -.17, .95, .25, M.gris, .02);
    const matTele = luzPlana('#5b8cff'), pantalla = new T.Mesh(new T.PlaneGeometry(.82, .575), matTele); pantalla.position.set(-.17, .975, .273); cine.add(pantalla);
    [.09, .15, .21].forEach(x => cilindro(cine, .014, .014, .02, x, .63, .275, M.naranja, 16).rotation.x = Math.PI / 2);
    [-1, 1].forEach(s => { cilindro(cine, .006, .006, .42, -.17 + s * .11, 1.52, -.05, M.metal, 8).rotation.z = -s * .5; });
    const luzTele = new T.PointLight('#6f8cff', 4, 3.2, 1.6); luzTele.position.set(.05, .95, -.95); mundo.add(luzTele);
    brillo(cine, -.17, .97, .3, 1.9, '#4a6cff', .22);

    // Consola, control y cajas de juegos
    const juegos = grupo('juegos', .75, .53, -1.62);
    caja(juegos, .13, .36, .32, -.02, .18, 0, M.negro, .012);
    for (let i = 0; i < 5; i++) caja(juegos, .132, .008, .322, -.02, .05 + i * .03, 0, M.gris);
    const led = caja(juegos, .1, .014, .006, -.02, .3, .162, luzPlana(COLOR.verde, { toneMapped: false })); led.castShadow = false;
    const luzLed = brillo(juegos, -.02, .3, .18, .45, COLOR.verde, .6);
    const mando = new T.Group(); mando.position.set(-.15, -.475, 1.42); mando.rotation.y = .45; juegos.add(mando);
    caja(mando, .24, .05, .13, 0, 0, 0, M.crema, .024);
    [-1, 1].forEach(s => { caja(mando, .075, .05, .17, s * .105, -.004, .05, M.crema, .024).rotation.y = s * .28; cilindro(mando, .022, .02, .03, s * .045, .035, .04, M.negro, 20); });
    Object.values(COLOR).forEach((c, i) => cilindro(mando, .011, .011, .012, .092 + [0, .021, 0, -.021][i], .03, -.018 + [-.021, 0, .021, 0][i], mat(c, .4, { emissive: c, emissiveIntensity: .5 }), 12));
    tubo(juegos, [[-.18, -.48, 1.34], [-.22, -.505, 1.05], [.1, -.505, .85], [.16, -.505, .5], [0, -.4, .3], [-.02, .04, .17]], .007, M.negro, 50);

    // Alfombra
    const alfombra = dibujo(512, 512, (c, w) => {
      [['#3a2d86', 256], ['#5b8cff', 238], ['#33277c', 226], ['#8a5ae0', 176], ['#33277c', 164], ['#ff9d42', 104], ['#33277c', 94], ['#3fae74', 44]].forEach(([k, r]) => { c.fillStyle = k; c.beginPath(); c.arc(w / 2, w / 2, r, 0, 7); c.fill(); });
      for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(10,6,40,${azar() * .18})`; c.fillRect(azar() * w, azar() * w, 2, 2); }
    });
    const tapete = cilindro(mundo, 1.12, 1.12, .025, .2, .013, -.2, [M.morado, mat('#fff', 1, { map: alfombra }), M.morado], 64); tapete.castShadow = false;

    // Cama bajo el tragaluz
    const cama = new T.Group(); cama.position.set(2.2, 0, -1.48); mundo.add(cama);
    caja(cama, 1.95, .2, .98, 0, .2, 0, M.madera, .02); caja(cama, .06, .8, .98, -.96, .4, 0, M.madera, .02);
    [[-.9, .42], [.9, .42]].forEach(([x, z]) => cilindro(cama, .03, .025, .12, x, .06, z, M.madera2, 12));
    caja(cama, 1.86, .2, .92, .02, .38, 0, M.crema, .07);
    const pañoG = new T.PlaneGeometry(1.32, 1.34, 44, 40), pp = pañoG.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const u = pp.getX(i), v = .67 - pp.getY(i); // v: de la pared hacia el borde y luego cae
      const cae = Math.max(0, v - .94), dobl = Math.sin(u * 9 + v * 2.5) * .012 + Math.sin(u * 17 - v * 6) * .007;
      pp.setXYZ(i, u + (cae ? Math.sin(u * 7) * cae * .06 : 0), .525 - cae + dobl + (v < .94 ? Math.sin(v * 7 + u * 3) * .012 : 0) + Math.max(0, .06 - Math.abs(u + .6)) * .5, Math.min(v, .94) - .43 + (cae ? .02 + Math.sin(u * 19) * .018 * Math.min(1, cae * 6) : 0));
    }
    pañoG.computeVertexNormals(); poner(cama, pañoG, .32, 0, 0, mat('#4668e8', .95, { side: T.DoubleSide }));
    [[-.66, .58, -.12, M.morado, .1], [-.52, .6, .16, M.naranja, -.25]].forEach(([x, y, z, m, r]) => { const c = poner(cama, new T.SphereGeometry(.5, 24, 16), x, y, z, m); c.scale.set(.16, .38, .42); c.rotation.set(r, r * 2, -.45); });

    // Cajonera con el discman
    const cajon = new T.Group(); cajon.position.set(2.42, 0, -.55); cajon.rotation.y = -.18; mundo.add(cajon);
    caja(cajon, .66, .5, .42, 0, .29, 0, M.crema, .015); caja(cajon, .72, .035, .47, 0, .555, 0, M.madera, .01);
    [.18, .4].forEach(y => { caja(cajon, .58, .18, .02, 0, y, .213, M.crema, .008); caja(cajon, .12, .018, .02, 0, y + .02, .228, M.madera2, .006); });
    [-.28, .28].forEach(x => [-.16, .16].forEach(z => cilindro(cajon, .02, .015, .06, x, .02, z, M.madera2, 10)));
    const musica = grupo('musica', 2.36, .575, -.52); musica.rotation.y = -.22;
    const disca = new T.Group(); disca.position.set(-.08, .15, -.02); disca.rotation.x = Math.PI / 2 - .42; musica.add(disca);
    cilindro(disca, .155, .155, .045, 0, 0, 0, M.metal, 48); cilindro(disca, .147, .147, .012, 0, .026, 0, M.negro, 48);
    const disco = new T.Mesh(new T.CircleGeometry(.13, 48), mat('#fff', .25, { metalness: .35, map: dibujo(256, 256, (c, w) => {
      const g = c.createConicGradient(0, w / 2, w / 2); ['#dfe4ff', '#5b8cff', '#a06bff', '#dfe4ff', '#ff9d42', '#dfe4ff', '#4fd68a', '#5b8cff', '#dfe4ff'].forEach((k, i, a) => g.addColorStop(i / (a.length - 1), k));
      c.fillStyle = g; c.fillRect(0, 0, w, w); c.fillStyle = '#1c1838'; c.beginPath(); c.arc(w / 2, w / 2, 26, 0, 7); c.fill(); c.fillStyle = '#1c1838'; c.fillRect(121, 30, 14, 46);
    }) })); disco.rotation.x = -Math.PI / 2; disco.position.y = .034; disca.add(disco);
    caja(musica, .2, .03, .16, -.08, .012, -.03, M.madera2, .008);
    const audi = new T.Group(); audi.position.set(.2, .012, .07); audi.rotation.set(0, .5, 0); musica.add(audi);
    const aro = poner(audi, new T.TorusGeometry(.085, .01, 8, 30, Math.PI), 0, .03, 0, M.negro); aro.rotation.x = -1.25;
    [-1, 1].forEach(s => cilindro(audi, .042, .042, .03, s * .085, .03, .0, M.naranja, 22));
    tubo(musica, [[.12, .01, .1], [.05, .008, .16], [-.02, .008, .1], [-.05, .02, .02]], .004, M.negro, 24);
    const notas = ['♪', '♫', '♪'].map((n, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: dibujo(64, 64, c => { c.fillStyle = '#fff'; c.font = '52px sans-serif'; c.textAlign = 'center'; c.fillText(n, 32, 50); }), color: [COLOR.naranja, COLOR.verde, COLOR.morado][i], transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(.13); musica.add(s); return s; });

    // Planta grande
    const planta = grupo('planta', -2.52, 0, .02), hojas = new T.Group(); planta.add(hojas); hojas.position.y = .3;
    cilindro(planta, .19, .14, .34, 0, .17, 0, M.morado); cilindro(planta, .175, .175, .02, 0, .335, 0, M.negro);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26, inc = .08 + i * .035, alto = .55 + (i * 37 % 5) * .11, x = Math.sin(a) * inc * 2.4, z = Math.cos(a) * inc * 2.4;
      tubo(hojas, [[Math.sin(a) * .03, 0, Math.cos(a) * .03], [x * .4, alto * .5, z * .4], [x, alto, z]], .009, hoja[1], 12);
      for (let k = 0; k < 5; k++) { const f = .35 + k * .16, s = k % 2 ? 1 : -1; ponerHoja(hojas, x * f + s * .075, alto * f + .05, z * f + .02, .12, .24, -.25, a * .3, -s * (.95 - k * .13), i + k); }
      ponerHoja(hojas, x, alto + .1, z, .11, .24, -.2, a, x * .6, i);
    }
    // Mancuernas
    [[1.52, .02, .5], [1.42, .3, .25]].forEach(([x, z, r]) => { const g = new T.Group(); g.position.set(x, .08, z); g.rotation.y = r; mundo.add(g); cilindro(g, .015, .015, .28, 0, 0, 0, M.metal, 12).rotation.z = Math.PI / 2; [-.14, -.1, .1, .14].forEach(d => { const R = Math.abs(d) > .12 ? .06 : .078; cilindro(g, R, R, .034, d, 0, 0, M.gris, 8).rotation.z = Math.PI / 2; }); });
    // Fotos
    [['assets/photo-trekking.jpg', .1, 2.12, .44, .54, .25], ['assets/photo-running.jpg', 1.78, 1.42, .38, .46, .5]].forEach(([src, x, y, w, h, f]) => { caja(mundo, w + .07, h + .07, .035, x, y, -1.98, M.madera2, .008); lamina(mundo, w, h, x, y, -1.96, src, f); });

    /* ---------- lo que hay en la biblioteca ---------- */
    let canales = [], canal = 0, zap = 0; const portadas = [], estuches = [];
    Biblioteca.datos.then(items => {
      const de = id => items.filter(x => SALAS[id].tipos.includes(x.tipo) && x.imagen);
      const sitios = [[-.3, .585], [.29, 1.095], [-.3, 1.605]];
      de('libros').slice(0, 3).forEach((x, i) => {
        const [px, py] = sitios[i], g = new T.Group(); g.position.set(px, py, .1); g.rotation.x = -.05; libros.add(g); portadas.push(g);
        caja(g, .27, .4, .03, 0, .2, 0, M.crema); lamina(g, .27, .4, 0, .2, .017, x.imagen);
      });
      de('juegos').slice(0, 2).forEach((x, i) => {
        const g = new T.Group(); g.rotation.set(-.1, -.08, 0); estuches.push(g);
        g.position.set(-.17 + i * .23, -.23, .1); juegos.add(g); // en el estante de abajo del mueble
        caja(g, .2, .285, .025, 0, 0, 0, M.negro, .006); lamina(g, .182, .25, 0, -.008, .0135, x.imagen);
      });
      canales = de('cine');
      canales.forEach((x, i) => imagen(x.imagen, .82 / .575, t => { x.textura = t; if (!i) sintonizar(0); }, .72));
      marcar(); render.shadowMap.needsUpdate = true; pedir();
    }).catch(() => {});
    function sintonizar(i) {
      if (!canales.length) return;
      canal = i % canales.length;
      const t = canales[canal].textura;
      if (t) { matTele.map = t; matTele.color.set('#fff'); matTele.needsUpdate = true; zap = 1; pedir(); }
    }
    if (!quieto) setInterval(() => { if (activo()) sintonizar(canal + 1); }, 4000);

    /* ---------- cámara ---------- */
    const cerca = {
      cine: [[.05, 1.0, .2], [.05, .97, -1.4]], libros: [[-1.1, 1.3, .55], [-1.13, 1.2, -1.78]],
      juegos: [[.62, 1.0, .1], [.66, .62, -1.5]], musica: [[2.15, 1.02, .6], [2.36, .68, -.52]], trabajo: [[-2.4, 1.25, -.15], [-2.5, .98, -1.6]]
    };
    const ancla = { cine: [-.05, .31, -1.4], libros: [-1.13, 2.26, -1.6], juegos: [.95, 1.1, -1.6], musica: [2.36, 1.06, -.52], trabajo: [-2.5, 1.4, -1.6] };
    const actual = { pos: new T.Vector3(), mira: new T.Vector3() }, casa = { pos: new T.Vector3(), mira: new T.Vector3() };
    let recorrido = 0, giro = 0, giroMeta = 0, inclina = 0, vuelo = null, visible = true, pendiente = false;
    let px = 0, py = 0, sx = 0, sy = 0, gira = false, encima = null, empuje = 0, luzK = 1;
    const dialogoAbierto = () => document.getElementById('biblioteca').open;
    const activo = () => visible && !document.hidden && !dialogoAbierto();
    const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
    function situar() {
      const p = limitar(giro + inclina * .5, -1, 1) * recorrido;
      casa.pos.set(p * 1.02 + sx * .55, 1.38 - sy * .3, 4.35); casa.mira.set(p * .98 - .02, 1.17, -1.2);
    }

    /* ---------- tocar ---------- */
    const blancos = [], rayo = new T.Raycaster();
    const linterna = new T.PointLight('#fff', 0, 1.6, 1.3); mundo.add(linterna);
    function marcar() {
      [...Object.entries(O), ['luces', lampara]].forEach(([id, g]) => g.traverse(o => { if (o.isMesh && !blancos.includes(o)) { o.userData.id = id; blancos.push(o); } }));
    }
    marcar();
    function apuntar(e) {
      const r = lienzo.getBoundingClientRect();
      rayo.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camara);
      return rayo.intersectObjects(blancos, false)[0]?.object.userData.id || null;
    }
    function senalar(id) {
      if (id === encima) return;
      encima = id; lienzo.style.cursor = id ? 'pointer' : '';
      if (id && ancla[id]) { linterna.color.set(DE[id]); const [x, y, z] = ancla[id]; linterna.position.set(x, Math.min(y, 1.2), z + .55); }
      if (id === 'cine') sintonizar(canal + 1);
      Object.entries(enlaces).forEach(([k, a]) => a.classList.toggle('cerca', k === id));
      pedir();
    }
    Object.entries(enlaces).forEach(([id, a]) => {
      a.addEventListener('pointerenter', e => e.pointerType === 'mouse' && senalar(id)); a.addEventListener('pointerleave', () => senalar(null));
      a.addEventListener('focus', () => senalar(id)); a.addEventListener('blur', () => senalar(null));
    });
    let arrastre = null, corrido = false;
    lienzo.addEventListener('pointerdown', e => { corrido = false; barrido = null; if (recorrido > .05) arrastre = { x: e.clientX, giro: giroMeta }; });
    addEventListener('pointerup', () => arrastre = null); addEventListener('pointercancel', () => arrastre = null);
    addEventListener('pointermove', e => {
      if (!arrastre || vuelo) return;
      const d = e.clientX - arrastre.x; if (Math.abs(d) > 7) corrido = true;
      if (corrido) { giroMeta = limitar(arrastre.giro - d / (lienzo.clientWidth * .55), -1, 1); if (quieto) giro = giroMeta; pedir(); }
    });
    lienzo.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || vuelo) return;
      const r = lienzo.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5;
      if (!corrido || !arrastre) senalar(apuntar(e));
    });
    lienzo.addEventListener('pointerleave', () => { px = py = 0; senalar(null); });
    lienzo.addEventListener('click', e => {
      if (corrido) return;
      const id = apuntar(e);
      if (id === 'cielo') pasarHora(); else if (id === 'luces') prender(!luces); else if (id === 'planta') { empuje = 1; pedir(); } else if (id) enlaces[id].click();
    });
    // En celulares que lo permiten sin pedir permiso, inclinar el teléfono también mueve la vista
    let g0 = null;
    if (!quieto && !window.DeviceOrientationEvent?.requestPermission) addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      g0 = g0 == null ? e.gamma : g0 + (e.gamma - g0) * .01;
      inclina = limitar((e.gamma - g0) / 22, -1, 1);
    });

    const bLuces = document.getElementById('luces'), bHora = document.getElementById('hora');
    function prender(si) { luces = si; bLuces.setAttribute('aria-pressed', String(si)); if (quieto) luzK = +si; ajustar(); pedir(); }
    function pasarHora() {
      const sig = [6.7, 12, 18.7, 23].find(h => h > (destino ?? hora) % 24 + .8) ?? 6.7 + 24;
      destino = sig < hora ? sig + 24 : sig;
      if (quieto) { hora = destino; destino = null; ajustar(); pintarCielo(3); }
      pedir();
    }
    let mano = false;
    bLuces.addEventListener('click', () => prender(!luces));
    bHora.addEventListener('click', () => { mano = true; pasarHora(); });
    setInterval(() => { if (!mano && destino == null) { hora = reloj(); ajustar(); pintarCielo(3); pedir(); } }, 60000);

    function ajustar() {
      calcular();
      const c = ahoraCielo;
      astro.color.set(c.luz); astro.intensity = c.fuerza; rayoLuz.material.color.set(c.luz); motas.material.color.set(c.luz);
      ambiente.intensity = c.cuarto * (.62 + .38 * luzK); relleno.intensity = c.cuarto * 3;
      luzLamp.intensity = 7 * luzK; pantallaL.material.emissiveIntensity = .95 * luzK; halo.material.opacity = .5 * luzK;
    }

    /* ---------- cuadro a cuadro ---------- */
    const suave = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    function medir() {
      const w = lienzo.clientWidth, h = lienzo.clientHeight;
      if (!w || !h) return;
      render.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix();
      recorrido = Math.max(0, 2.95 - Math.tan(18 * Math.PI / 180) * 5.9 * camara.aspect);
      pedir();
    }
    function pedir() { if (!pendiente && visible) { pendiente = true; requestAnimationFrame(cuadro); } }
    // En pantallas angostas la vista recorre el cuarto una vez, para que se note que sigue a los lados
    let antes = 0, barrido = null, visto = false, lentos = 0;
    function cuadro(ahora) {
      pendiente = false;
      if (!quieto && !vuelo && !arrastre && ahora - antes < 24) return pedir(); // unos 30 cuadros por segundo bastan
      const dt = Math.min(.06, (ahora - antes) / 1000), t = quieto ? 3 : ahora / 1000;
      // Si el equipo no da abasto, baja la resolución
      const demora = ahora - antes; antes = ahora;
      if (!quieto && demora < 400) { lentos = demora > 48 ? lentos + 1 : Math.max(0, lentos - 1); if (lentos > 25 && render.getPixelRatio() > 1) { render.setPixelRatio(Math.max(1, render.getPixelRatio() * .7)); lentos = 0; medir(); } }
      if (barrido) { const k = Math.min(1, (ahora - barrido) / 3600); giroMeta = -1 + suave(k) * 1.05; if (k === 1) barrido = null; }
      const ir = (a, b, v) => quieto ? b : a + (b - a) * (1 - Math.exp(-dt * v));
      giro = ir(giro, giroMeta, 9); sx = ir(sx, px, 4); sy = ir(sy, py, 4);
      if (destino != null) { hora += Math.min(destino - hora, dt * Math.max(2.5, (destino - hora) * 1.6)); if (destino - hora < .02) { hora = destino % 24; destino = null; } ajustar(); }
      if (Math.abs(luzK - luces) > .004) { luzK = ir(luzK, +luces, 7); ajustar(); }
      situar();
      if (vuelo) {
        const k = suave(Math.min(1, (ahora - vuelo.t0) / vuelo.dur));
        actual.pos.lerpVectors(vuelo.desde.pos, vuelo.hasta.pos, k); actual.mira.lerpVectors(vuelo.desde.mira, vuelo.hasta.mira, k);
        if (k === 1) { const f = vuelo.fin; if (vuelo.vuelve) { vuelo = null; escena.classList.remove('volando'); } f?.(); if (vuelo) vuelo.fin = null; }
      } else { actual.pos.copy(casa.pos); actual.mira.copy(casa.mira); }
      camara.position.copy(actual.pos); camara.lookAt(actual.mira);

      // Guirnalda: parpadeo leve, y cada nota del bolero enciende algunos focos
      let suma = 0;
      focos.forEach(f => { f.golpe *= Math.exp(-dt * 4); const k = luzK * ((gira ? .45 : .85) + .12 * Math.sin(t * 1.3 + f.f) + f.golpe * 1.2); f.m.color.setRGB(.16 + k * .84, .13 + k * .46, .25 - k * .05); f.s.material.opacity = k * .62; suma += k; });
      suma /= focos.length; luzG1.intensity = 4.4 * suma; luzG2.intensity = 3.8 * suma;
      zap *= Math.exp(-dt * 7); luzTele.intensity = 3.6 + Math.sin(t * 7) * .15 + zap * 5; matTele.color.setScalar(1 + zap * 1.6);
      const E = id => encima === id ? 1 : 0;
      linterna.intensity = ir(linterna.intensity, encima && ancla[encima] ? 2.6 : 0, 9);
      portadas.forEach((g, i) => { g.position.z = ir(g.position.z, .1 + E('libros') * .09, 8 - i * 2); g.rotation.x = -.05 + (g.position.z - .1) * 1.2; });
      estuches.forEach((g, i) => { g.position.z = ir(g.position.z, .1 + E('juegos') * .1, 8 - i * 2); });
      mando.position.y = ir(mando.position.y, -.475 + E('juegos') * .1, 8); mando.rotation.z = (mando.position.y + .475) * Math.sin(t * 5) * 1.6;
      luzLed.material.opacity = .5 + .2 * Math.sin(t * 2) + E('juegos') * .3;
      tapa.rotation.x = ir(tapa.rotation.x, -.2 - E('trabajo') * .12, 8);
      if (gira || E('musica')) disco.rotation.z -= dt * (gira ? 5 : 2.4);
      notas.forEach((s, i) => { const k = (t * .35 + i / 3) % 1; s.position.set(-.05 + Math.sin(k * 6 + i * 2) * .1 + i * .05, .25 + k * .6, .1); s.material.opacity = gira ? Math.sin(k * Math.PI) : 0; });
      empuje *= Math.exp(-dt * 1.6); hojas.rotation.z = Math.sin(t * .9) * .012 + Math.sin(t * 7) * empuje * .14 + E('planta') * .03; hojas.rotation.x = Math.cos(t * .7) * .01;
      pintarCielo(t); moverPolvo(t);
      render.render(mundo, camara);
      if (!vuelo) colocar();
      if (!quieto && activo() || vuelo && !vuelo.vuelve && vuelo.fin) pedir();
    }
    const v3 = new T.Vector3(), movil = matchMedia('(max-width:700px)');
    function colocar() {
      const w = lienzo.clientWidth, h = lienzo.clientHeight;
      Object.entries(ancla).forEach(([id, p]) => {
        const e = enlaces[id];
        if (movil.matches) { e.style.transform = ''; return; }
        v3.set(...p).project(camara);
        const x = limitar((v3.x + 1) / 2 * w, e.offsetWidth / 2 + 12, w - e.offsetWidth / 2 - 12);
        e.style.transform = `translate(${x.toFixed(1)}px,${((1 - v3.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%)`;
      });
    }
    function volar(hasta, dur, fin, vuelve) {
      escena.classList.add('volando'); barrido = null; senalar(null);
      vuelo = { desde: { pos: actual.pos.clone(), mira: actual.mira.clone() }, hasta, dur: quieto ? 1 : dur, t0: performance.now(), fin, vuelve };
      pedir();
    }
    ajustar(); pintarCielo(3); moverPolvo(3); render.shadowMap.needsUpdate = true;
    new ResizeObserver(medir).observe(lienzo);
    new IntersectionObserver(es => {
      visible = es[0].isIntersecting; pedir();
      if (es[0].intersectionRatio > .5 && !visto) { visto = true; if (!quieto && recorrido > .4) { giro = giroMeta = -1; barrido = performance.now() + 300; } }
    }, { threshold: [0, .55] }).observe(lienzo);
    document.addEventListener('visibilitychange', pedir);
    document.getElementById('biblioteca').addEventListener('close', pedir);
    medir();
    Musica.oyentes.cuerda = (cuerda, vol) => focos.forEach((f, i) => { if (i % 6 === cuerda % 6) f.golpe = .5 + Math.min(1, vol || .5) * .5; });

    window.Cuarto = {
      // Si el cuarto no está a la vista no hay vuelo que ver, así que se abre de una
      acercar: id => new Promise(ok => {
        if (!visible || quieto) return ok();
        const [p, m] = cerca[id];
        volar({ pos: new T.Vector3(...p), mira: new T.Vector3(...m) }, 950, ok);
        setTimeout(ok, 1500);
      }),
      alejar: () => { if (vuelo) volar(casa, 800, null, true); },
      girar: si => { gira = si; pedir(); }
    };
    document.fonts?.ready.then(pedir);
  }
})();
