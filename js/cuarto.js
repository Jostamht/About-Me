// El cuarto en 3D. Lee biblioteca.json: lo último que se sube aparece también en la tele, el librero y los juegos.
window.Cuarto = null;
(() => {
  const escena = document.getElementById('escena'), lienzo = escena.querySelector('canvas');
  const enlaces = Object.fromEntries([...escena.querySelectorAll('a')].map(a => [a.dataset.objeto, a]));
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
    render.setPixelRatio(Math.min(devicePixelRatio, 2));
    render.shadowMap.enabled = true;
    render.toneMapping = T.ACESFilmicToneMapping;
    render.toneMappingExposure = 1.25;
    const mundo = new T.Scene(), camara = new T.PerspectiveCamera(28, 1, .1, 40);

    /* ---------- ayudas ---------- */
    const mat = (color, rough = .8, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, ...extra });
    const M = {
      nogal: mat('#6b3f27', .6), nogal2: mat('#4a2a1b', .7), negro: mat('#17141a', .45), gris: mat('#3a353c', .5),
      oro: mat('#d79b55', .35, { metalness: .55 }), rojo: mat('#96142a', .8), crema: mat('#e8dcc8', .85), papel: mat('#efe6d6', .95), metal: mat('#b9b2ae', .3, { metalness: .7 })
    };
    const caja = (padre, w, h, d, x, y, z, m, r = 0) => {
      const g = r ? new T.RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d);
      const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; padre.add(o); return o;
    };
    const cilindro = (padre, r1, r2, h, x, y, z, m, seg = 32) => {
      const o = new T.Mesh(new T.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; padre.add(o); return o;
    };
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
      const m = mat('#5a2a2c', .7), o = new T.Mesh(new T.PlaneGeometry(w, h), m);
      o.position.set(x, y, z); o.receiveShadow = true; padre.add(o);
      if (src) imagen(src, w / h, t => { m.map = t; m.color.set('#fff'); m.needsUpdate = true; }, foco);
      return o;
    };
    const grupo = (id, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); g.userData.id = id; mundo.add(g); return g; };

    /* ---------- cuarto ---------- */
    const piso = dibujo(512, 512, (c, w, h) => {
      for (let i = 0; i < 8; i++) {
        c.fillStyle = `hsl(${18 + azar() * 6} ${36 + azar() * 10}% ${19 + azar() * 6}%)`; c.fillRect(0, i * 64, w, 64);
        for (let k = 0; k < 26; k++) { c.fillStyle = `rgba(20,8,4,${azar() * .16})`; c.fillRect(azar() * w, i * 64 + azar() * 62, 60 + azar() * 220, 1 + azar() * 2); }
        c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, i * 64, w, 2); c.fillRect((i * 197) % w, i * 64, 2, 64);
      }
    }, 2, 2);
    caja(mundo, 4.2, .14, 3.7, 0, -.07, 0, [M.nogal2, M.nogal2, mat('#fff', .55, { map: piso }), M.nogal2, M.nogal2, M.nogal2]);
    const pared = mat('#5a2b30', .95);
    caja(mundo, 4.2, 2.75, .1, 0, 1.375, -1.8, pared);
    caja(mundo, .1, 2.75, 3.7, -2.05, 1.375, 0, pared);
    caja(mundo, 4.1, .12, .04, .05, .06, -1.73, M.nogal2);
    caja(mundo, .04, .12, 3.5, -1.98, .06, .05, M.nogal2);
    // Alfombra
    const alfombra = dibujo(512, 512, (c, w) => {
      [['#7d1224', 256], ['#d79b55', 226], ['#4b0b18', 214], ['#8f1a2c', 150], ['#d79b55', 84], ['#4b0b18', 76]].forEach(([k, r]) => { c.fillStyle = k; c.beginPath(); c.arc(w / 2, w / 2, r, 0, 7); c.fill(); });
      for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(0,0,0,${azar() * .16})`; c.fillRect(azar() * w, azar() * w, 2, 2); }
    });
    const tapete = new T.Mesh(new T.CylinderGeometry(1.05, 1.05, .025, 64), [M.rojo, mat('#fff', 1, { map: alfombra }), M.rojo]);
    tapete.position.set(.45, .013, .35); tapete.receiveShadow = true; mundo.add(tapete);

    // Ventana con La Paz de noche: laderas llenas de luces
    const paz = dibujo(512, 420, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1230'); g.addColorStop(.6, '#33284f'); g.addColorStop(1, '#5b3246'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#cfd6ea'; c.beginPath(); c.moveTo(262, 262); c.lineTo(322, 128); c.lineTo(344, 146); c.lineTo(372, 112); c.lineTo(408, 160); c.lineTo(486, 262); c.fill();
      c.fillStyle = '#6f7597'; c.beginPath(); c.moveTo(372, 112); c.lineTo(408, 160); c.lineTo(486, 262); c.lineTo(392, 262); c.lineTo(384, 190); c.fill();
      const loma = (y0, amp, k) => { c.fillStyle = k; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, y0 + Math.sin(x / 90 + y0) * amp - Math.abs(x - 256) * .22); c.lineTo(w, h); c.fill(); };
      loma(250, 12, '#1c1730'); loma(310, 10, '#15111f');
      for (let i = 0; i < 900; i++) { const x = azar() * w, y = 205 + azar() * 215; if (y < 232 - Math.abs(x - 256) * .2) continue; c.fillStyle = ['#ffd9a0', '#ffb45e', '#fff1d6', '#ff9a4d'][i % 4]; c.globalAlpha = .45 + azar() * .55; c.fillRect(x, y, 2.4, 2.4); }
    });
    const vista = new T.Mesh(new T.PlaneGeometry(1.25, 1), new T.MeshBasicMaterial({ map: paz })); vista.rotation.y = Math.PI / 2; vista.position.set(-1.985, 1.72, .35); mundo.add(vista);
    [[0, .53, 1.37, .07], [0, -.53, 1.37, .07]].forEach(([, y, l, a]) => caja(mundo, .07, a, l, -1.97, 1.72 + y, .35, M.nogal));
    [-.65, 0, .65].forEach(z => caja(mundo, .07, 1.0, z ? .07 : .035, -1.97, 1.72, .35 + z, M.nogal));

    /* ---------- objetos ---------- */
    const O = {};
    // Librero
    const libros = O.libros = grupo('libros', -1.28, 0, -1.55);
    caja(libros, 1.22, 2.2, .03, 0, 1.1, -.17, M.nogal2);
    [-.6, .6].forEach(x => caja(libros, .045, 2.2, .36, x, 1.1, 0, M.nogal));
    [.05, .58, 1.11, 1.64, 2.18].forEach(y => caja(libros, 1.22, .045, .36, 0, y, 0, M.nogal));
    const tonos = ['#96142a', '#d79b55', '#e8dcc8', '#2d4a4e', '#5e1c2a', '#b5673a', '#24202a', '#7f8a6a'].map(c => mat(c, .75));
    const llenar = (y, desde, hasta) => {
      let x = desde;
      while (x < hasta - .03) {
        const w = Math.min(.028 + azar() * .035, hasta - x), h = .3 + azar() * .13, m = tonos[azar() * tonos.length | 0];
        const l = caja(libros, w - .003, h, .22, x + w / 2, y + h / 2, .02, m);
        if (azar() > .55) { const f = caja(libros, w - .002, .014, .223, x + w / 2, y + h * .8, .021, M.oro); f.castShadow = false; }
        if (azar() > .94 && x > desde + .1) l.rotation.z = -.12;
        x += w;
      }
    };
    llenar(.075, -.56, .56); llenar(.605, -.05, .56); llenar(1.135, -.56, .05); llenar(1.665, -.02, .56);

    // Mueble y tele
    const cine = O.cine = grupo('cine', .55, 0, -1.42);
    caja(cine, 1.95, .05, .5, .1, .5, 0, M.nogal, .015); caja(cine, 1.95, .05, .5, .1, .12, 0, M.nogal, .015);
    [-.85, .1, 1.05].forEach(x => caja(cine, .05, .42, .48, x, .3, 0, M.nogal2));
    caja(cine, 1.12, .86, .5, -.22, .97, 0, M.negro, .07);
    caja(cine, 1.02, .76, .04, -.22, .98, .25, M.gris, .02);
    const luzTele = new T.MeshBasicMaterial({ color: '#3a4a66' });
    const pantalla = new T.Mesh(new T.PlaneGeometry(.88, .62), luzTele); pantalla.position.set(-.22, 1.0, .273); cine.add(pantalla);
    [-.02, .04, .1].forEach(x => { const b = cilindro(cine, .014, .014, .02, x, .635, .275, M.oro, 16); b.rotation.x = Math.PI / 2; });
    [-.34, -.1].forEach((x, i) => { const a = cilindro(cine, .006, .006, .55, x + (i ? .1 : -.1), 1.62, -.05, M.metal, 8); a.rotation.z = i ? -.4 : .4; });

    // Consola, control y cajas de juegos
    const juegos = O.juegos = grupo('juegos', 1.3, .53, -1.4);
    caja(juegos, .15, .4, .34, -.12, .2, .02, M.negro, .012);
    for (let i = 0; i < 5; i++) caja(juegos, .152, .008, .342, -.12, .06 + i * .032, .02, M.gris);
    caja(juegos, .012, .1, .006, -.155, .3, .193, M.oro);
    const luzConsola = caja(juegos, .03, .012, .006, -.1, .33, .193, new T.MeshBasicMaterial({ color: '#7fd0ff' }));
    luzConsola.castShadow = false;
    const mando = new T.Group(); mando.position.set(-.35, -.475, 1.35); mando.rotation.y = .5; juegos.add(mando);
    caja(mando, .24, .05, .13, 0, 0, 0, M.negro, .024);
    [-1, 1].forEach(s => { const m = caja(mando, .075, .05, .17, s * .105, -.004, .05, M.negro, .024); m.rotation.y = s * .28; cilindro(mando, .022, .02, .03, s * .045, .035, .04, M.gris, 20); });
    ['#d3162f', '#edb577', '#7fd0ff', '#8fce9a'].forEach((c, i) => cilindro(mando, .01, .01, .012, .092 + [0, .02, 0, -.02][i], .03, -.018 + [-.02, 0, .02, 0][i], mat(c, .4), 12));
    const cable = new T.CatmullRomCurve3([[-.38, -.48, 1.27], [-.42, -.505, 1.0], [-.05, -.505, .8], [.05, -.505, .45], [-.1, -.4, .3], [-.12, .04, .2]].map(p => new T.Vector3(...p)));
    const hilo = new T.Mesh(new T.TubeGeometry(cable, 50, .007, 6), M.negro); hilo.castShadow = true; juegos.add(hilo);

    // Escritorio con laptop, lámpara y discman
    const mueble = new T.Group(); mueble.position.set(-1.62, 0, .42); mundo.add(mueble);
    caja(mueble, .72, .05, 1.75, 0, .76, 0, M.nogal, .012);
    [[-.3, -.8], [.3, -.8], [-.3, .8], [.3, .8]].forEach(([x, z]) => cilindro(mueble, .025, .018, .74, x, .37, z, M.nogal2, 16));
    const trabajo = O.trabajo = grupo('trabajo', -1.62, .785, .2);
    caja(trabajo, .36, .018, .5, .04, .012, 0, M.metal, .008);
    const teclas = caja(trabajo, .16, .004, .44, .0, .023, 0, M.negro); teclas.castShadow = false;
    const tapa = new T.Group(); tapa.position.set(-.13, .02, 0); tapa.rotation.z = .22; trabajo.add(tapa);
    caja(tapa, .014, .34, .5, 0, .17, 0, M.metal, .006);
    const laptop = new T.Mesh(new T.PlaneGeometry(.47, .31), new T.MeshBasicMaterial({ map: dibujo(470, 310, (c, w, h) => {
      c.fillStyle = '#faf7f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#5b2a86'; c.beginPath(); c.arc(78, 182, 13, 0, 7); c.fill();
      c.fillStyle = '#0f0f10'; c.font = '700 88px "Space Grotesk", sans-serif'; c.fillText('jotapg', 98, 194);
    }), color: '#d8d0c8' })); laptop.rotation.y = Math.PI / 2; laptop.position.set(.009, .172, 0); tapa.add(laptop);
    const lampara = new T.Group(); lampara.position.set(-1.78, .785, -.28); mundo.add(lampara);
    cilindro(lampara, .09, .1, .025, 0, .012, 0, M.oro);
    const brazo = cilindro(lampara, .01, .01, .46, .03, .24, 0, M.oro, 12); brazo.rotation.z = -.14;
    const pantallaL = cilindro(lampara, .07, .15, .17, .1, .5, 0, new T.MeshStandardMaterial({ color: '#c33a2e', emissive: '#ff6a2a', emissiveIntensity: .55, roughness: .7, side: T.DoubleSide }), 40); pantallaL.castShadow = false;
    const foco = new T.Mesh(new T.SphereGeometry(.045, 16, 12), new T.MeshBasicMaterial({ color: '#ffe2b0' })); foco.position.set(.1, .45, 0); lampara.add(foco);

    const musica = O.musica = grupo('musica', -1.52, .785, .92);
    cilindro(musica, .155, .155, .045, 0, .024, 0, M.gris, 48);
    cilindro(musica, .147, .147, .012, 0, .05, 0, M.negro, 48);
    const disco = new T.Mesh(new T.CircleGeometry(.128, 48), mat('#fff', .25, { metalness: .5, map: dibujo(256, 256, (c, w) => {
      const g = c.createConicGradient(0, w / 2, w / 2); ['#e8dcd0', '#9a8a90', '#edb577', '#8a7a88', '#fff4e4', '#a78f86', '#c9485a', '#9a8a90', '#e8dcd0'].forEach((k, i, a) => g.addColorStop(i / (a.length - 1), k));
      c.fillStyle = g; c.fillRect(0, 0, w, w); c.fillStyle = '#17141a'; c.beginPath(); c.arc(w / 2, w / 2, 26, 0, 7); c.fill(); c.fillStyle = '#96142a'; c.fillRect(120, 40, 16, 44);
    }) })); disco.rotation.x = -Math.PI / 2; disco.position.y = .058; musica.add(disco);
    const aro = new T.Mesh(new T.TorusGeometry(.115, .011, 10, 40, Math.PI), M.negro); aro.position.set(.12, .03, -.21); aro.rotation.set(-Math.PI / 2 + .12, 0, -.7); aro.castShadow = true; musica.add(aro);
    [0, Math.PI].forEach(a => { const p = cilindro(musica, .046, .046, .035, .12 + Math.cos(a - .7 * -1) * .115, .032, -.21 - Math.sin(a + .7) * .115 * -1, M.rojo, 24); p.position.set(.12 + Math.cos(a - .7) * .115, .032, -.21 - Math.sin(a - .7) * .115); });

    // Fotos sobre la tele
    [['assets/photo-trekking.jpg', .1, 1.98, .5, .62, .25], ['assets/photo-running.jpg', .78, 2.04, .42, .52, .5]].forEach(([src, x, y, w, h, f]) => {
      caja(mundo, w + .07, h + .07, .035, x, y, -1.73, M.oro, .008); lamina(mundo, w, h, x, y, -1.71, src, f);
    });
    // Mancuernas y planta
    [[1.62, -.35, .5], [1.5, -.05, .3]].forEach(([x, z, r]) => { const g = new T.Group(); g.position.set(x, .085, z); g.rotation.y = r; mundo.add(g); const b = cilindro(g, .016, .016, .3, 0, 0, 0, M.metal, 12); b.rotation.z = Math.PI / 2; [-.15, -.11, .11, .15].forEach(d => { const p = cilindro(g, Math.abs(d) > .12 ? .066 : .083, Math.abs(d) > .12 ? .066 : .083, .036, d, 0, 0, M.negro, 8); p.rotation.z = Math.PI / 2; }); });
    const planta = new T.Group(); planta.position.set(1.82, 0, -1.42); mundo.add(planta);
    cilindro(planta, .14, .1, .28, 0, .14, 0, M.crema);
    const hoja = mat('#4e6b4a', .7, { side: T.DoubleSide });
    for (let i = 0; i < 15; i++) { const h = new T.Mesh(new T.SphereGeometry(.5, 8, 8), hoja), a = i * 2.4, l = .45 + azar() * .4; h.scale.set(.09, l, .02); const e = new T.Group(); e.position.y = .26; e.rotation.set(0, a, .22 + azar() * .4); h.position.y = l / 2; h.castShadow = true; e.add(h); planta.add(e); }

    // Contenido real de la biblioteca
    let canales = [], canal = 0;
    Biblioteca.datos.then(items => {
      const de = id => items.filter(x => SALAS[id].tipos.includes(x.tipo) && x.imagen);
      const tapas = de('libros').slice(0, 4), sitios = [[-.38, .605], [.3, 1.135], [-.37, 1.665], [.49, 1.135]];
      tapas.slice(0, 3).forEach((x, i) => {
        const [px, py] = sitios[i];
        caja(libros, .27, .4, .03, px, py + .2, .1, M.papel).rotation.x = -.05;
        lamina(libros, .27, .4, px, py + .2, .117, x.imagen, .5).rotation.x = -.05;
      });
      de('juegos').slice(0, 2).forEach((x, i) => {
        const g = new T.Group(); g.position.set(.1 + i * .2, .15, .07 - i * .02); g.rotation.set(-.1, -.12, 0); juegos.add(g);
        caja(g, .2, .285, .025, 0, 0, 0, M.negro, .006); lamina(g, .182, .25, 0, -.008, .0135, x.imagen, .5);
      });
      canales = de('cine');
      canales.forEach((x, i) => imagen(x.imagen, .88 / .62, t => { x.textura = t; if (!i) sintonizar(0); }, .72));
      marcar(); pedir();
    }).catch(() => {});
    function sintonizar(i) {
      if (!canales.length) return;
      canal = i % canales.length;
      const t = canales[canal].textura;
      if (t) { luzTele.map = t; luzTele.color.set('#ffffff'); luzTele.needsUpdate = true; pedir(); }
    }
    if (!quieto) setInterval(() => { if (visible && !document.hidden && !dialogoAbierto()) sintonizar(canal + 1); }, 3500);

    /* ---------- luces ---------- */
    mundo.add(new T.HemisphereLight('#8a7fb0', '#3a1a14', .75));
    const lamp = new T.SpotLight('#ffb670', 26, 7, 1.15, .75, 1.6); lamp.position.set(-1.55, 2.3, -.1); lamp.target.position.set(-.6, .2, .2); mundo.add(lamp, lamp.target);
    const calida = new T.PointLight('#ff9a4a', 2.6, 3.2, 1.7); calida.position.set(-1.62, 1.22, -.28); mundo.add(calida);
    const clave = new T.DirectionalLight('#ffd3a6', 1.5); clave.position.set(3.2, 4.6, 3.4); clave.castShadow = true; clave.shadow.mapSize.set(2048, 2048); clave.shadow.bias = -.0004; clave.shadow.normalBias = .02;
    Object.assign(clave.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 12 }); mundo.add(clave);
    const tele = new T.PointLight('#8fb4ff', 3.2, 3.4, 1.6); tele.position.set(.35, 1.0, -.72); mundo.add(tele);

    /* ---------- cámara y clics ---------- */
    const centro = new T.Vector3(-.05, .84, 0), dir = new T.Vector3(.62, .42, .8).normalize();
    const casa = { pos: new T.Vector3(), mira: centro.clone() };
    const cerca = {
      cine: [[.33, 1.05, .9], [.33, .98, -1.4]], libros: [[-1.0, 1.35, .9], [-1.28, 1.2, -1.55]],
      juegos: [[1.35, 1.05, .35], [1.3, .72, -1.4]], musica: [[-.85, 1.45, 1.25], [-1.52, .8, .88]], trabajo: [[-.6, 1.2, .3], [-1.62, .95, .2]]
    };
    const ancla = { cine: [.3, .3, -1.1], libros: [-1.28, 2.3, -1.35], juegos: [1.35, 1.12, -1.3], musica: [-1.25, .6, 1.02], trabajo: [-1.62, 1.28, .2] };
    const actual = { pos: new T.Vector3(), mira: centro.clone() };
    let vuelo = null, visible = true, pendiente = false, px = 0, py = 0, sx = 0, sy = 0, gira = false, encima = null;
    const dialogoAbierto = () => document.getElementById('biblioteca').open;

    const blancos = [], rayo = new T.Raycaster();
    function marcar() {
      Object.values(O).forEach(g => g.traverse(o => { if (o.isMesh && !blancos.includes(o)) { o.userData.id = g.userData.id; blancos.push(o); } }));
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
      Object.entries(enlaces).forEach(([k, a]) => a.classList.toggle('cerca', k === id));
    }
    lienzo.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || vuelo) return;
      const r = lienzo.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5;
      senalar(apuntar(e)); if (!quieto) pedir();
    });
    lienzo.addEventListener('pointerleave', () => { px = py = 0; senalar(null); pedir(); });
    lienzo.addEventListener('click', e => { const id = apuntar(e); if (id) enlaces[id].click(); });

    function medir() {
      const w = lienzo.clientWidth, h = lienzo.clientHeight;
      if (!w || !h) return;
      render.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix();
      // Distancia para que el cuarto entre completo, a lo ancho o a lo alto
      const v = Math.tan(camara.fov * Math.PI / 360), d = Math.max(2.42 / v, 3.02 / (v * camara.aspect));
      casa.pos.copy(centro).addScaledVector(dir, d);
      if (!vuelo) { actual.pos.copy(casa.pos); actual.mira.copy(casa.mira); }
      pedir();
    }
    const suave = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    function pedir() { if (!pendiente && visible) { pendiente = true; requestAnimationFrame(cuadro); } }
    let antes = 0;
    function cuadro(ahora) {
      pendiente = false;
      const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora;
      let seguir = gira;
      if (vuelo) {
        const t = Math.min(1, (ahora - vuelo.t0) / vuelo.dur), k = suave(t);
        actual.pos.lerpVectors(vuelo.desde.pos, vuelo.hasta.pos, k); actual.mira.lerpVectors(vuelo.desde.mira, vuelo.hasta.mira, k);
        if (t === 1) { const f = vuelo.fin; if (vuelo.vuelve) { vuelo = null; escena.classList.remove('volando'); } else vuelo.t0 = -1e9; f?.(); } else seguir = true;
      }
      sx += (px - sx) * .08; sy += (py - sy) * .08;
      if (Math.abs(px - sx) + Math.abs(py - sy) > .002) seguir = true;
      camara.position.copy(actual.pos); if (!vuelo) { camara.position.x += sx * .7; camara.position.y -= sy * .45; }
      camara.lookAt(actual.mira);
      if (gira) disco.rotation.z -= dt * 3.2;
      render.render(mundo, camara);
      if (!vuelo) colocar();
      if (seguir) pedir();
    }
    const v3 = new T.Vector3(), movil = matchMedia('(max-width:700px)');
    function colocar() {
      const w = lienzo.clientWidth, h = lienzo.clientHeight;
      Object.entries(ancla).forEach(([id, p]) => {
        if (movil.matches) { enlaces[id].style.transform = ''; return; }
        v3.set(...p).project(camara);
        enlaces[id].style.transform = `translate(${((v3.x + 1) / 2 * w).toFixed(1)}px,${((1 - v3.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%)`;
      });
    }
    function volar(hasta, dur, fin, vuelve) {
      escena.classList.add('volando');
      vuelo = { desde: { pos: actual.pos.clone(), mira: actual.mira.clone() }, hasta, dur: quieto ? 1 : dur, t0: performance.now(), fin, vuelve };
      pedir();
    }
    new ResizeObserver(medir).observe(lienzo);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; pedir(); }).observe(lienzo);
    medir();

    window.Cuarto = {
      // Si el cuarto no está a la vista no hay vuelo que ver, así que se abre de una
      acercar: id => new Promise(ok => {
        if (!visible || quieto) return ok();
        const [p, m] = cerca[id];
        volar({ pos: new T.Vector3(...p), mira: new T.Vector3(...m) }, 950, ok);
        setTimeout(ok, 1500);
      }),
      alejar: () => volar(casa, 800, null, true),
      girar: si => { gira = si && !quieto; pedir(); }
    };
    document.fonts?.ready.then(pedir);
  }
})();
