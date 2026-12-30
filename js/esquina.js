// El cuarto dibujado. Cada mueble es un dibujo (herramientas/capas.js) puesto en su lugar en el espacio,
// así la cámara puede acercarse a un objeto y volver sin cortes. WebGL directo, sin librerías.
(() => {
  const $ = id => document.getElementById(id), raiz = document.documentElement, seccion = $('gustos'), lienzo = $('cuarto'), ficha = $('ficha');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = lienzo.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  const falla = () => { raiz.classList.add('sin3d'); };
  if (!gl) return falla();

  /* ---------- cuentas ---------- */
  const resta = (a, b) => a.map((v, i) => v - b[i]), mas = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), mez = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
  const nor = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, pun = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), suave = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, paso = t => t * t * (3 - 2 * t);
  let W = 1, H = 1, base = null; // base: ejes de la cámara de este cuadro
  // Cámara: pos, mira, fov vertical en grados, y cuánto se corre la imagen (ox, oy en fracción de pantalla)
  function matriz(c) {
    const f = nor(resta(c.mira, c.pos)), r = nor(cruz(f, [0, 1, 0])), u = cruz(r, f), t = 1 / Math.tan(c.fov * Math.PI / 360), a = W / H, n = .05, l = 40;
    base = { f, r, u, t, a, c };
    const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -pun(r, c.pos), -pun(u, c.pos), pun(f, c.pos), 1], P = [t / a, 0, 0, 0, 0, t, 0, 0, -c.ox * 2, -c.oy * 2, (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0], M = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + j] * V[i * 4 + k]; M[i * 4 + j] = s; }
    return M;
  }
  const enPantalla = p => { const { f, r, u, t, a, c } = base, d = resta(p, c.pos), z = pun(d, f); return [(1 + pun(d, r) * t / a / z + c.ox * 2) * W / 2, (1 - pun(d, u) * t / z - c.oy * 2) * H / 2, z]; };
  // Se para donde w por h metros entran en la parte libre de la pantalla
  function encuadre(mira, de, w, h, { arriba = 0, abajo = 0, lado = 0 } = {}, fov = 46) {
    const t = Math.tan(fov * Math.PI / 360), fh = (H - arriba - abajo) / H, fw = (W - lado) / W, d = Math.max(h / 2 / t / fh, w / 2 / t / (W / H) / fw);
    return { pos: mas(mira, nor(de), d), mira, fov, ox: -lado / 2 / W, oy: (abajo - arriba) / 2 / H };
  }
  const mezcla = (a, b, k) => ({ pos: mez(a.pos, b.pos, k), mira: mez(a.mira, b.mira, k), fov: mez(a.fov, b.fov, k), ox: mez(a.ox, b.ox, k), oy: mez(a.oy, b.oy, k) });

  /* ---------- pintura ---------- */
  const VS = `#version 300 es
  in vec3 p;in vec2 uv;in vec3 at;uniform mat4 M;uniform vec3 mueve,cam;uniform float fig,alto;out vec2 t;out vec3 w;out vec2 q;
  void main(){vec3 v=p;if(fig>.5){vec2 d=normalize(cam.xz-at.xz);v=at+vec3(d.y,0.,-d.x)*p.x+vec3(0.,p.y*alto,0.);}v+=mueve;w=v;t=uv;q=p.xy;gl_Position=M*vec4(v,1.);}`;
  const FS = `#version 300 es
  precision highp float;in vec2 t;in vec3 w;in vec2 q;uniform sampler2D im;uniform float n,emi,op,modo,puntos,prende;uniform vec3 cam,color;out vec4 o;
  float franja(float v,float k){float f=fract(v*k);return smoothstep(.0,.07,f)*(1.-smoothstep(.55,.62,f));}
  float sol(vec3 p){float s=p.z/1.12,y=p.y+s,x=p.x-.34*s;float a=smoothstep(.52,.56,x)*(1.-smoothstep(1.94,1.98,x))*smoothstep(.96,.99,y)*(1.-smoothstep(2.26,2.3,y))*franja(y-.98,6.92);
    float b=smoothstep(3.3,3.36,p.x)*(1.-smoothstep(.13,.2,p.z))*smoothstep(1.06,1.1,p.y+p.x*.1)*(1.-smoothstep(2.62,2.66,p.y+p.x*.1))*franja(p.y+p.x*.1,5.6);return max(a,b);}
  float cae(vec3 c,float r){vec3 d=(w-c)/r;return 1./(1.+dot(d,d)*4.)*smoothstep(1.9,.4,length(d));}
  void main(){
    if(modo>1.5){float d=length(t);o=vec4(color*pow(max(0.,1.-d),2.2)*op,0.);return;}
    vec4 c=modo>.5?vec4(color,1.):texture(im,t);if(c.a<.004)discard;
    float s=sol(w),cielo=cae(vec3(.3,1.6,.4),3.4);
    vec3 dia=vec3(.90,.79,.71)+cielo*vec3(.26,.20,.12)+s*vec3(.42,.27,.02);
    vec3 noc=vec3(.42,.39,.70)+cielo*vec3(.10,.07,.16)+s*vec3(.62,.26,.46)+cae(vec3(.75,1.05,1.25),1.7)*vec3(.40,.30,.80)*1.5+cae(vec3(1.2,1.05,.55),1.5)*vec3(.25,.42,.85)*1.4+cae(vec3(3.3,.85,.42),1.7)*vec3(1.3,.66,.20)*1.5;
    noc+=puntos*(cae(vec3(.35,2.45,3.),1.7)+cae(vec3(1.3,2.45,.3),1.6)+cae(vec3(3.2,2.45,.3),1.7))*vec3(.85,.50,.34);
    vec3 L=mix(mix(dia,noc,n),vec3(1.),emi);
    float cerca=smoothstep(.45,1.0,distance(w,cam));
    o=vec4(min(c.rgb*L,vec3(c.a)),c.a)*op*mix(cerca,1.,prende);
  }`;
  const prog = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(x)); return falla(); } gl.attachShader(prog, x); }
  ['p', 'uv', 'at'].forEach((a, i) => gl.bindAttribLocation(prog, i, a)); gl.linkProgram(prog); gl.useProgram(prog);
  const U = Object.fromEntries('M mueve cam fig alto n emi op modo color puntos prende'.split(' ').map(k => [k, gl.getUniformLocation(prog, k)]));
  gl.enable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  function textura(img, t = gl.createTexture(), lamina) {
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (lamina) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(e => gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE)); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
  }
  // Ocho números por vértice: posición, lugar en la lámina, base de la figura
  function malla(v, uso = gl.STATIC_DRAW, m = { b: gl.createBuffer(), a: gl.createVertexArray() }) {
    gl.bindVertexArray(m.a); gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), uso); m.n = v.length / 8;
    [[0, 3, 0], [1, 2, 12], [2, 3, 20]].forEach(([i, k, d]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, d); }); return m;
  }
  const cuad = (a, b, c, d, at = [0, 0, 0]) => [a, b, c, a, c, d].flatMap(v => [...v, ...at]); // cada esquina: x y z u v
  const uni = o => { for (const k in o) { const v = o[k]; k === 'M' ? gl.uniformMatrix4fv(U.M, false, v) : Array.isArray(v) ? gl.uniform3fv(U[k], v) : gl.uniform1f(U[k], v); } };
  const aditiva = si => si ? gl.blendFunc(gl.ONE, gl.ONE) : gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  function dibujar(m, tex, o) { if (tex) gl.bindTexture(gl.TEXTURE_2D, tex); uni({ mueve: [0, 0, 0], fig: 0, alto: 1, emi: 0, op: 1, modo: 0, prende: 0, ...o }); gl.bindVertexArray(m.a); gl.drawArrays(gl.TRIANGLES, 0, m.n); }

  /* ---------- lugares ---------- */
  const LUGARES = {
    cine: { ancla: [.3, 1.5, 1.25], caja: [.18, .6, .6, .5, 1.42, 1.9], ver: l => encuadre([.3, .92, 1.25], [1, .1, .03], 1.42, 1.0, l) },
    juegos: { ancla: [.52, .3, 1.5], caja: [0, 0, .5, .54, .6, 2.04], ver: l => encuadre([.4, .74, 1.27], [1, .3, .04], 1.62, 1.34, l) },
    libros: { ancla: [2.7, 1.3, .34], caja: [2.3, 0, 0, 3.1, 1.75, .36], ver: l => encuadre([2.7, 1.0, .33], [.05, .1, 1], 1.0, 1.62, l) },
    musica: { ancla: [1.98, .46, 2.15], caja: [1.62, 0, 1.95, 2.34, .46, 2.35], ver: l => encuadre([2.05, .2, 2.2], [.42, .62, 1], 1.06, .7, l) }
  };
  const angosto = () => W / H < .85;
  function camaras() {
    const lejos = encuadre([2.35, .95, 2.15], [1, .74, 1], 6.4, angosto() ? 4.4 : 6.1, angosto() ? { arriba: H * .16 } : { lado: W * .36, arriba: 50 }, 34), sale = encuadre([2.35, .7, 2.2], [.62, 1.25, 1], 7.6, 5.6, {}, 34), c = (pos, mira, fov) => ({ pos, mira, fov, ox: 0, oy: 0 });
    if (!angosto()) lejos.ox *= -1; // a la izquierda va el título
    if (!angosto()) { const m = c([4.45, 2.1, 4.95], [1.5, .98, 1.2], W / H > 1.5 ? 44 : 50); return [[0, lejos], [.34, m], [.7, m], [1, sale]]; }
    const a = c([4.5, 1.75, 3.75], [.2, 1.08, 1.75], 50), b = c([4.0, 1.95, 4.75], [1.15, .92, 1.0], 52), d = c([3.75, 1.8, 5.25], [3.3, .92, .4], 50);
    return [[0, lejos], [.2, a], [.29, a], [.44, b], [.54, b], [.69, d], [.79, d], [1, sale]];
  }
  let claves = [], avance = 0;
  function delScroll(p) { let i = 1; while (i < claves.length - 1 && claves[i][0] < p) i++; const [a, x] = claves[i - 1], [b, y] = claves[i]; return mezcla(x, y, paso(lim((p - a) / (b - a || 1)))); }

  /* ---------- estado ---------- */
  let capas = [], laminas = [], noche = 0, nocheMeta = 0, lugar = null, sel = 0, filtro = null, items = [], cam = null, viaje = null, silla = 0, musica = false, golpes = [0, 0, 0, 0, 0, 0], listo = false, visible = false, sigue = 0;
  const huecos = () => ficha.hidden ? {} : W >= 900 || (W > H && H < 520) ? { lado: ficha.offsetWidth + 40, arriba: H < 520 ? 0 : 20 } : { abajo: ficha.offsetHeight + 24, arriba: 76 };
  const meta = () => lugar ? LUGARES[lugar].ver(huecos()) : delScroll(avance);
  const volar = ms => { viaje = { de: cam || meta(), t0: performance.now(), ms: quieto ? 1 : ms }; };

  /* ---------- pantalla de la tele ---------- */
  const tele = document.createElement('canvas'); tele.width = 696; tele.height = 400; const tc = tele.getContext('2d'); let texTele, texLibro, libro = null, zap = 0;
  const tapaDe = it => (it?.imagen || '').replace('assets/biblioteca/', 'assets/tapas/');
  const cargar = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const portada = it => cargar(tapaDe(it)).catch(() => cargar(it.imagen));
  let pedidoTele = 0;
  async function sintonizar(it) {
    const mio = ++pedidoTele; if (!it?.imagen) return; const i = await portada(it).catch(() => null); if (!i || mio !== pedidoTele) return;
    const w = 696, h = 400, k = w / i.width; tc.filter = 'blur(9px) brightness(.62) saturate(1.2)'; tc.drawImage(i, 0, h / 2 - i.height * k * .42, w, i.height * k); tc.filter = 'none';
    const ph = 356, pw = Math.min(330, ph * i.width / i.height); tc.save(); tc.translate(w / 2, h / 2); tc.rotate(-.018); tc.fillStyle = '#1c0f2e99'; tc.fillRect(-pw / 2 + 9, -ph / 2 + 11, pw, ph); tc.drawImage(i, -pw / 2, -ph / 2, pw, ph); tc.strokeStyle = '#24121f'; tc.lineWidth = 5; tc.lineJoin = 'round'; tc.strokeRect(-pw / 2, -ph / 2, pw, ph); tc.restore();
    tc.fillStyle = '#ffffff18'; tc.beginPath(); tc.moveTo(60, 0); tc.lineTo(230, 0); tc.lineTo(60, h); tc.lineTo(-110, h); tc.fill();
    texTele = textura(tele, texTele); zap = 1;
  }
  async function sacarLibro(it) {
    const i = await portada(it).catch(() => null); if (!i || lugar !== 'libros') return;
    const c = document.createElement('canvas'), w = 360, h = Math.round(w * lim(i.height / i.width, 1.25, 1.6)), x = c.getContext('2d'), k = Math.max(w / i.width, h / i.height); c.width = w + 80; c.height = h;
    x.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k);
    const m = document.createElement('canvas'); m.width = m.height = 1; const mx = m.getContext('2d'); mx.drawImage(i, 0, 0, 1, 1); const [r, g, b] = mx.getImageData(0, 0, 1, 1).data;
    x.fillStyle = `rgb(${r * .8 | 0},${g * .75 | 0},${b * .85 | 0})`; x.fillRect(w, 0, 40, h); x.fillStyle = '#f3e6cf'; x.fillRect(w + 40, 0, 40, h); x.strokeStyle = '#24121f'; x.globalAlpha = .4; x.lineWidth = 1.5; for (let q = 6; q < 40; q += 6) { x.beginPath(); x.moveTo(w + 40 + q, 0); x.lineTo(w + 41 + q, h); x.stroke(); }
    x.globalAlpha = 1; x.lineWidth = 7; [[0, w], [w, 40], [w + 40, 40]].forEach(([a, l]) => x.strokeRect(a + 2, 2, l - 4, h - 4));
    texLibro = textura(c, texLibro); libro = { t0: performance.now(), ph: h / w, sx: w / (w + 80), it };
  }
  const mLibro = { b: gl.createBuffer(), a: gl.createVertexArray() };
  // El libro sale del estante hacia la cámara y se mece un poco
  function verLibro(t) {
    if (!libro || !texLibro) return;
    libro.k = lim((t - libro.t0) / (quieto ? 1 : 900)); if (libro.vuelve) { libro.k = 1 - lim((t - libro.vuelve) / (quieto ? 1 : 500)); if (libro.k <= 0) { libro = null; return; } }
    const k = suave(libro.k), { f, r, u, c } = base, l = huecos(), fr = (H - (l.arriba || 0) - (l.abajo || 0)) / H, d = 1.15, alto = Math.min(2 * d * Math.tan(c.fov * Math.PI / 360) * fr * .7, 2 * d * Math.tan(c.fov * Math.PI / 360) * W / H * ((W - (l.lado || 0)) / W) * .56 * libro.ph), a1 = alto / libro.ph;
    const h = mez(.27, alto, k), w = mez(.18, a1, k), g = w * .13, fin = mas(c.pos, f, d), centro = mez([2.62, 1.03, .36], mas(mas(fin, r, 0), u, 0), k), giro = (1 - k) * -1.1 + (quieto ? .28 : Math.sin(t / 1600) * .3) * k, cs = Math.cos(giro), sn = Math.sin(giro);
    const X = mas(r.map(v => v * cs), f, -sn), N = mas(r.map(v => v * -sn), f, -cs), en = (x, y, z) => mas(mas(mas(centro, X, x * w / 2), u, y * h / 2), N, z * g / 2);
    const cara = (p0, p1, u0, u1) => cuad([...en(p0[0], 1, p0[1]), u0, 0], [...en(p1[0], 1, p1[1]), u1, 0], [...en(p1[0], -1, p1[1]), u1, 1], [...en(p0[0], -1, p0[1]), u0, 1]), s = libro.sx, e = (1 - s) / 2;
    const v = []; if (sn > 0) v.push(...cara([1, 1], [1, -1], s + e, 1)); else v.push(...cara([-1, -1], [-1, 1], s, s + e)); v.push(...cara([-1, 1], [1, 1], 0, s));
    dibujar(malla(v, gl.DYNAMIC_DRAW, mLibro), texLibro, { emi: .55 + .3 * k, prende: 1 });
  }

  /* ---------- guirnalda ---------- */
  const focos = [], cable = [];
  (() => {
    const seg = (a, b, n, c) => { const pts = []; for (let i = 0; i <= n * 8; i++) { const t = i / n / 8, j = t * n % 1; pts.push([a[0] + (b[0] - a[0]) * t, a[1] - c * 4 * j * (1 - j) - (Math.sin(t * 9) * .01), a[2] + (b[2] - a[2]) * t]); } pts.forEach((p, i) => { if (i) { const q = pts[i - 1], e = .007; cable.push(...cuad([q[0], q[1] + e, q[2], 0, 0], [p[0], p[1] + e, p[2], 0, 0], [p[0], p[1] - e, p[2], 0, 0], [q[0], q[1] - e, q[2], 0, 0])); } if (i % 4 === 2) focos.push({ at: p, c: focos.length % 5 }); }); };
    seg([.05, 2.6, 4.3], [.05, 2.6, .36], 5, .12); seg([.36, 2.6, .05], [4.65, 2.6, .05], 6, .12);
  })();
  const TONO = [[1, .78, .42], [1, .52, .18], [.36, .95, .6], [.42, .62, 1], [.76, .5, 1]];
  let mCable, mBrillo;

  /* ---------- armar ---------- */
  async function armar() {
    const datos = await (await fetch('assets/cuarto/capas.json')).json();
    const [ims] = await Promise.all([Promise.all(Array.from({ length: datos.laminas }, (_, i) => cargar(`assets/cuarto/lamina${i}.webp`))), Biblioteca.datos.then(d => items = d).catch(() => 0)]);
    laminas = ims.map(i => textura(i, undefined, true));
    capas = datos.capas.map(c => {
      const [l, sx, sy, sw, sh] = c.s, u = (a, b) => [sx + a * sw, sy + b * sh]; let v = [];
      if (c.fig) { const { at, x0, x1, y0, y1 } = c.fig; v = cuad([x0, y1, 0, ...u(0, 0)], [x1, y1, 0, ...u(1, 0)], [x1, y0, 0, ...u(1, 1)], [x0, y0, 0, ...u(0, 1)], at); }
      else c.q.forEach(q => v.push(...cuad(...q.map(([x, y, z, a, b]) => [x, y, z, ...u(a, b)]))));
      return { ...c, l, m: malla(v) };
    });
    capas.sort((a, b) => (b.antes || 0) - (a.antes || 0));
    focos.forEach(f => { const c = capas.find(k => k.id === 'bomb' + f.c), [l, sx, sy, sw, sh] = c.s, g = c.fig; f.l = l; f.capa = c; f.m = malla(cuad([g.x0, g.y1, 0, sx, sy], [g.x1, g.y1, 0, sx + sw, sy], [g.x1, g.y0, 0, sx + sw, sy + sh], [g.x0, g.y0, 0, sx, sy + sh], f.at)); });
    mCable = malla(cable); mBrillo = malla(cuad([-.5, .5, 0, 0, 0], [.5, .5, 0, 0, 0], [.5, -.5, 0, 0, 0], [-.5, -.5, 0, 0, 0]));
    const p = [.297, 0, 0]; panTele = malla(cuad([p[0], 1.385, 1.835, 0, 0], [p[0], 1.385, .665, 1, 0], [p[0], .715, .665, 1, 1], [p[0], .715, 1.835, 0, 1]));
    medir(); listo = true; raiz.classList.add('con3d'); sintonizar(items.find(i => i.titulo.includes('Mandalorian')) || Biblioteca.deSala(items, 'cine')[0]);
    puntos.forEach(b => b.hidden = false); requestAnimationFrame(cuadro); if (LUGARES[location.hash.slice(1)]) { irAlCuarto(); setTimeout(ruta, 60); }
  }
  let panTele;
  const mBr = { b: gl.createBuffer(), a: gl.createVertexArray() };
  function brillo(c, tam, color, op) { const { r, u } = base, e = (a, b) => mas(mas(c, r, a * tam / 2), u, b * tam / 2); // usa la posición como distancia al centro
    const v = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [...e(a, b), a, b]); gl.bindVertexArray(mBr.a); malla(cuad(...v), gl.DYNAMIC_DRAW, mBr); dibujar(mBr, null, { modo: 2, color, op }); }

  /* ---------- cuadro a cuadro ---------- */
  let antes = 0;
  function cuadro(t) {
    requestAnimationFrame(cuadro); const dt = Math.min(.05, (t - antes) / 1000 || .016); antes = t; if (!visible || document.hidden) return;
    const r = seccion.getBoundingClientRect(), p = lim(-r.top / Math.max(1, r.height - H)); avance += (p - avance) * (quieto ? 1 : 1 - Math.exp(-dt * 11));
    if (viaje) { const k = lim((t - viaje.t0) / viaje.ms), m = meta(); cam = mezcla(viaje.de, m, suave(k)); if (k < 1) { const arco = Math.sin(k * Math.PI) * .12; cam.pos = mas(cam.pos, [0, arco, 0]); } else viaje = null; } else cam = meta();
    noche += (nocheMeta - noche) * (quieto ? 1 : 1 - Math.exp(-dt * 3.2)); if (Math.abs(noche - nocheMeta) < .002) noche = nocheMeta;
    silla += ((lugar === 'cine' || lugar === 'juegos' ? 1 : 0) - silla) * (1 - Math.exp(-dt * 4)); zap *= Math.exp(-dt * 5); golpes = golpes.map(g => g * Math.exp(-dt * 4));
    const M = matriz(cam); gl.viewport(0, 0, lienzo.width, lienzo.height); gl.clear(gl.COLOR_BUFFER_BIT);
    uni({ M, cam: cam.pos, n: noche, puntos: .75 + golpes.reduce((a, b) => a + b) * .12 }); aditiva(false);
    for (const c of capas) {
      if (c.suelta || (c.perro && sinPerros)) continue; const o = { fig: c.fig ? 1 : 0, emi: c.emi || (c.emiN || 0) * noche }; if (c.noche === 1) { if (noche < .01) continue; o.op = noche; }
      if (c.silla) o.mueve = [silla * .55, 0, silla * -.58]; if (c.perro && !quieto) o.alto = 1 + Math.sin(t / 900 + (c.id === 'perro2' ? 1.7 : 0)) * .018; if (c.id === 'radio' && musica && !quieto) o.alto = 1 + Math.max(...golpes) * .03;
      dibujar(c.m, laminas[c.l], o);
      if (c.id === 'tele' && texTele) dibujar(panTele, texTele, { emi: 1, op: 1 });
      if (c.id === 'pilar') { dibujar(mCable, null, { modo: 1, color: [.16, .09, .16] }); focos.forEach(f => dibujar(f.m, laminas[f.l], { fig: 1, emi: noche })); }
    }
    verLibro(t);
    if (noche > .01) { aditiva(true); focos.forEach((f, i) => brillo(mas(f.at, [0, -.055, 0]), .62, TONO[f.c], noche * (.5 + golpes[i % 6] * .6))); brillo([.34, 1.05, 1.25], 2.5, [.35, .3, .85], noche * .34); brillo([3.3, .83, .24], 1.5, [1, .55, .2], noche * .55); brillo([1.2, 1.05, .32], 1.7, [.35, .45, 1], noche * .28); }
    if (zap > .02) { aditiva(true); dibujar(panTele, null, { modo: 1, color: [.8, .8, 1], op: zap * .6, emi: 1 }); }
    $('rotulo').style.opacity = lim(1 - (avance - .03) * 12);
    // etiquetas sobre los objetos
    const dentro = !lugar && !viaje && avance > .1 && avance < .93;
    puntos.forEach(b => { const [x, y, z] = enPantalla(LUGARES[b.hash.slice(1)].ancla), m = b.offsetWidth / 2 + 8, ve = dentro && z > 0 && x > 4 && x < W - 4 && y > 60 && y < H - 30; b.style.transform = `translate(${lim(x, m, W - m).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; b.classList.toggle('ve', ve); });
  }

  /* ---------- medidas y luz del día ---------- */
  function medir() { const r = lienzo.getBoundingClientRect(); W = r.width; H = r.height; const d = Math.min(devicePixelRatio || 1, W < 800 ? 2.2 : 2); lienzo.width = Math.round(W * d); lienzo.height = Math.round(H * d); claves = camaras(); }
  addEventListener('resize', medir); new IntersectionObserver(e => { visible = e[0].isIntersecting; }, { rootMargin: '15%' }).observe(seccion);
  const h = new Date().getHours(), boton = $('hora'); let deNoche = h < 6 || h >= 18;
  function luz(ya) { nocheMeta = deNoche ? 1 : 0; if (ya) noche = nocheMeta; raiz.classList.toggle('noche', deNoche); boton.setAttribute('aria-label', deNoche ? 'Ver de día' : 'Ver de noche'); document.querySelector('meta[name=theme-color]').content = deNoche ? '#3a2a6b' : '#f6dfbb'; }
  luz(true); boton.addEventListener('click', () => { deNoche = !deNoche; luz(); });
  const sinPerros = new URLSearchParams(location.search).has('sinperros');

  /* ---------- ficha ---------- */
  const puntos = [...document.querySelectorAll('.punto')], tira = $('tira');
  const deLugar = id => id === 'musica' ? [{ titulo: 'Bolero del cuarto', tipo: 'Pieza original en la menor', nota: 'La toca la propia página, sin grabaciones.', bolero: true }, ...Biblioteca.deSala(items, 'musica')] : Biblioteca.deSala(items, id);
  const vistos = () => deLugar(lugar).filter(i => !filtro || i.tipo === filtro);
  function elegir(i, sinViaje) {
    const lista = vistos(), it = lista[i]; sel = i; $('ficha-titulo').textContent = it ? it.titulo : SALAS[lugar].titulo; $('ficha-tipo').textContent = it ? it.tipo + (it.momento ? ', ' + it.momento.toLowerCase() : '') : 'Todavía no hay nada aquí.'; $('ficha-nota').textContent = it?.nota || '';
    const acc = $('ficha-acciones'); acc.replaceChildren(); if (it?.bolero) { const b = crear('button', { type: 'button', className: 'boton', id: 'bolero', textContent: musica ? 'Parar' : 'Tocar' }); b.addEventListener('click', () => Musica.alternar()); acc.append(b); } else if (it && Biblioteca.enlaceSano(it)) acc.append(crear('a', { className: 'boton', href: it.enlace, target: '_blank', rel: 'noopener noreferrer', textContent: 'Ver más' }));
    if (it) { if (lugar === 'libros') { it.imagen && sacarLibro(it); } else if (lugar !== 'musica') sintonizar(it); }
    [...tira.children].forEach((b, k) => { b.setAttribute('aria-pressed', String(k === i)); if (k === i) tira.scrollTo({ left: b.offsetLeft - tira.clientWidth / 2 + b.offsetWidth / 2, behavior: quieto ? 'auto' : 'smooth' }); });
  }
  function armarFicha() {
    const sala = SALAS[lugar], lista = vistos();
    $('filtros').replaceChildren(...(sala.tipos.length > 1 ? [null, ...sala.tipos].map((t, k) => { const b = crear('button', { type: 'button', textContent: t ? sala.plural[k - 1] : 'Todo' }); b.setAttribute('aria-pressed', String(filtro === t)); b.addEventListener('click', () => { filtro = t; armarFicha(); elegir(0); }); return b; }) : []));
    tira.replaceChildren(...(lista.length > 1 ? lista.map((it, i) => { const b = crear('button', { type: 'button', ariaLabel: it.titulo }); if (it.imagen) { const im = crear('img', { src: tapaDe(it), alt: '', draggable: false }); im.onerror = () => { im.onerror = null; im.src = it.imagen; }; b.append(im); } else b.append(crear('span', { textContent: it.titulo })); b.addEventListener('click', () => elegir(i)); return b; }) : []));
  }
  function abrir(id) {
    if (lugar === id) return; if (libro && id !== 'libros') libro.vuelve = performance.now();
    lugar = id; filtro = null; ficha.hidden = false; $('volver').hidden = false; ficha.style.animation = 'none'; void ficha.offsetWidth; ficha.style.animation = ''; armarFicha(); elegir(0); raiz.classList.add('cerca'); volar(1500); $('ficha-titulo').focus({ preventScroll: true });
  }
  function cerrar() { if (!lugar) return; const era = lugar; lugar = null; if (libro) libro.vuelve = performance.now(); volar(1250); ficha.hidden = true; $('volver').hidden = true; raiz.classList.remove('cerca'); puntos.find(b => b.hash === '#' + era)?.focus({ preventScroll: true }); }
  // Cada objeto tiene su dirección: el botón atrás del teléfono vuelve al cuarto
  let propio = false; const ruta = () => { const id = location.hash.slice(1); LUGARES[id] ? abrir(id) : cerrar(); };
  function irAlCuarto() { const r = seccion.getBoundingClientRect(), y = scrollY + r.top + (r.height - H) * (angosto() ? .49 : .5); if (-r.top < (r.height - H) * .12 || -r.top > (r.height - H) * .92) scrollTo({ top: y, behavior: 'instant' }); }
  const ir = id => { if (lugar) { history.replaceState(null, '', '#' + id); ruta(); } else { propio = true; history.pushState(null, '', '#' + id); ruta(); } };
  const salir = () => { if (propio) { propio = false; history.back(); } else { history.replaceState(null, '', location.pathname + location.search); cerrar(); } };
  addEventListener('popstate', () => { if (listo) { if (!LUGARES[location.hash.slice(1)]) propio = false; ruta(); } });
  puntos.forEach(b => b.addEventListener('click', e => { e.preventDefault(); if (listo) { irAlCuarto(); ir(b.hash.slice(1)); } }));
  $('volver').addEventListener('click', salir);
  addEventListener('keydown', e => { if (!lugar) return; if (e.key === 'Escape') salir(); const n = vistos().length; if (n > 1 && e.key === 'ArrowRight') elegir((sel + 1) % n); if (n > 1 && e.key === 'ArrowLeft') elegir((sel + n - 1) % n); });
  // También se puede tocar el objeto mismo
  function tocado(e) {
    const { f, r, u, t, a, c } = base, b = lienzo.getBoundingClientRect(), x = ((e.clientX - b.left) / W * 2 - 1 - c.ox * 2) * a / t, y = (1 - (e.clientY - b.top) / H * 2 - c.oy * 2) / t, d = mas(mas(f, r, x), u, y); let mejor = null, dist = 1e9;
    for (const id in LUGARES) { const q = LUGARES[id].caja; let n = 0, l = 1e9; for (let i = 0; i < 3; i++) { const t1 = (q[i] - c.pos[i]) / d[i], t2 = (q[i + 3] - c.pos[i]) / d[i]; n = Math.max(n, Math.min(t1, t2)); l = Math.min(l, Math.max(t1, t2)); } if (n < l && n < dist) { dist = n; mejor = id; } }
    return mejor;
  }
  lienzo.addEventListener('click', e => { if (!base || viaje) return; const id = tocado(e); if (lugar) { if (lugar === 'musica' && id === 'musica') Musica.alternar(); else if (libro && lugar === 'libros') elegir((sel + 1) % vistos().length); } else if (id) ir(id); });
  lienzo.addEventListener('pointermove', e => { if (base && e.pointerType === 'mouse') { const id = lugar ? null : tocado(e); lienzo.style.cursor = id ? 'pointer' : ''; puntos.forEach(b => b.classList.toggle('encima', b.hash === '#' + id)); } });
  Musica.oyentes.estado = si => { musica = si; const b = $('bolero'); if (b) b.textContent = si ? 'Parar' : 'Tocar'; };
  Musica.oyentes.cuerda = (c, v) => { golpes[c % 6] = .5 + Math.min(1, v || .5) * .5; };
  window.Esquina = { info: () => ({ lugar, avance, noche, cam, viaje: !!viaje, listo }), LUGARES };
  armar().catch(e => { console.warn(e); falla(); });
})();
