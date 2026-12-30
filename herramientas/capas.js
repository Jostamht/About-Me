// Dibuja cada mueble del cuarto por separado. js/esquina.js los coloca en el espacio y herramientas/armar.py los junta.
const Q=new URLSearchParams(location.search),PASA=Q.get('p')||'color',U=190,TINTA='#24121f';
let sem=9;const az=()=>(sem=sem*16807%2147483647)/2147483647,rg=(a,b)=>a+(b-a)*az(),f1=n=>+n.toFixed(1);
const RA='../assets/';let out=[],P;
const CAPAS=[],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nor=a=>{const l=Math.hypot(...a);return a.map(v=>v/l);},cru=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function trazo(d,c,w=1.5,o={}){const n=o.loc?' vector-effect="non-scaling-stroke"':'',op=o.op!=null?` opacity="${o.op}"`:'';
 if(PASA==='color')return c==='none'?(o.tinta?`<path d="${d}" fill="none" stroke="${o.tinta}" stroke-width="${w}"${n}${op} stroke-linecap="round"/>`:''):`<path d="${d}" fill="${c}"${op} stroke="${o.op!=null||c.startsWith('url')?'none':c}" stroke-width=".8"${n}/>`;
 if(o.op!=null||o.tinta)return'';const f=c==='none'?'none':'#fff';return o.sin?(f==='none'?'':`<path d="${d}" fill="${f}" stroke="${f}" stroke-width="1"${n}/>`):`<path d="${d}" fill="${f}" stroke="${TINTA}" stroke-width="${w}"${n} stroke-linejoin="round" stroke-linecap="round"/>`;}
const add=(...a)=>out.push(trazo(...a));
const onda=(p,cerr=true,am=1)=>{let d=`M${p[0].map(f1)}`;const n=p.length;for(let i=1;i<n+(cerr?1:0);i++){const a=p[i-1],b=p[i%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(L/130)),nx=-(b[1]-a[1])/(L||1),ny=(b[0]-a[0])/(L||1);for(let k=1;k<=m;k++){const t=k/m,u=(k-.5)/m,s=rg(-1,1)*Math.min(2.4,L*.012)*am,e=k<m?rg(-.7,.7)*am:0;d+=`Q${f1(a[0]+(b[0]-a[0])*u+nx*s)} ${f1(a[1]+(b[1]-a[1])*u+ny*s)} ${f1(a[0]+(b[0]-a[0])*t+nx*e)} ${f1(a[1]+(b[1]-a[1])*t+ny*e)}`;}}return d+(cerr?'Z':'');};
const pol=(q,c,w,o)=>add(onda(q.map(p=>P(...p))),c,w,o),lin=(q,w=1.2,o={})=>add(onda(q.map(p=>P(...p)),false),'none',w,o);
const pasa=(a,b,w=1.1)=>{const A=P(...a),B=P(...b),L=Math.hypot(B[0]-A[0],B[1]-A[1])||1,e=rg(-1,2),x=(B[0]-A[0])/L,y=(B[1]-A[1])/L;add(onda([[A[0]-x*e,A[1]-y*e+rg(-1,1)],[B[0]+x*e,B[1]+y*e+rg(-1,1)]],false),'none',w);};
function caja(x,y,z,w,h,d,[t,fx,fz],g=1.7){const X=x+w,Y=y+h,Z=z+d;pol([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],t,g);pol([[X,y,Z],[X,y,z],[X,Y,z],[X,Y,Z]],fx,g);pol([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],fz,g);if(h>.12){pasa([X,Y,Z],[X,y,Z],1.2);pasa([X,Y,z],[X,Y,Z],1);pasa([x,Y,Z],[X,Y,Z],1);}}
function plano(o,du,dv,s){const a=P(...o),b=P(...o.map((v,i)=>v+du[i])),c=P(...o.map((v,i)=>v+dv[i]));out.push(`<g transform="matrix(${[(b[0]-a[0])/100,(b[1]-a[1])/100,(c[0]-a[0])/100,(c[1]-a[1])/100,a[0],a[1]].map(n=>n.toFixed(4))})">${s}</g>`);}
const enX=(x,y,z,s)=>plano([x,y,z],[0,0,-1],[0,-1,0],s),enZ=(x,y,z,s)=>plano([x,y,z],[1,0,0],[0,-1,0],s),enY=(x,y,z,s)=>plano([x,y,z],[1,0,0],[0,0,1],s);
const p=(d,c,w=1.3,o={})=>trazo(d,c,w,{...o,loc:true}),el=(x,y,a,b,c,w=1.3,o={})=>p(`M${x-a} ${y}A${a} ${b} 0 1 1 ${x+a} ${y}A${a} ${b} 0 1 1 ${x-a} ${y}Z`,c,w,o),re=(x,y,w,h,c,g=1.3,o={})=>p(`M${x} ${y}H${x+w}V${y+h}H${x}Z`,c,g,o),ra=(d,w=1.1,o={})=>p(d,'none',w,o);
const tx=(x,y,s,c,t,e='')=>`<text x="${x}" y="${y}" font-family="Space Grotesk" font-weight="700" font-size="${s}" fill="${PASA==='color'?c:'#fff'}" ${e}>${t}</text>`;
const im=(n,x,y,w,h)=>PASA==='color'?`<image href="${RA}tapas/${n}.jpg" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`:re(x,y,w,h,'#000',.01,{sin:1});
const sombra=(q,b=9,op=.42)=>{if(PASA==='color')out.push(`<path d="${onda(q.map(q=>P(...q)))}" fill="#3a1626" opacity="${op}" filter="url(#b${b})"/>`);};
const HT=2.8,LZ=4.4,LX=4.75,MAD=['#d59a5e','#c3834a','#a5673a'],CAO=['#8d4838','#743429','#552420'];

/* ---------- tipos de capa ---------- */
// Plana: un dibujo pegado a una pared, al piso o a una pantalla
function plana(id,o,du,dv,w,h,res,fn,ex={}){CAPAS.push({id,res,...ex,m:ex.m??0,W:(w+2*(ex.m??0))*U,H:(h+2*(ex.m??0))*U,P:(x,y,z)=>{const q=[x-o[0],y-o[1],z-o[2]];return[(dot(q,du)+(ex.m??0))*U,(dot(q,dv)+(ex.m??0))*U];},fn,caras:()=>{const m=ex.m??0,at=(a,b)=>o.map((v,i)=>v+du[i]*a+dv[i]*b);return[[at(-m,-m),at(w+m,-m),at(w+m,h+m),at(-m,h+m)]];}});}
// Volumen: cajas vistas en diagonal, de modo que se dibujan su frente, su costado y su tapa
function volumen(id,n,cajas,res,fn,ex={}){n=nor(n);const r=nor(cru([0,1,0],n)),u=cru(n,r),e=.014,caras=[];
 cajas.forEach(([x,y,z,w,h,d])=>{const X=x+w,Y=y+h,Z=z+d;caras.push([[x-e,Y,z-e],[X+e,Y,z-e],[X+e,Y,Z+e],[x-e,Y,Z+e]],[[X,Y+e,Z+e],[X,Y+e,z-e],[X,y-e,z-e],[X,y-e,Z+e]],[[x-e,Y+e,Z],[X+e,Y+e,Z],[X+e,y-e,Z],[x-e,y-e,Z]]);});
 const q=caras.flat().map(v=>[dot(v,r),-dot(v,u)]),x0=Math.min(...q.map(v=>v[0])),x1=Math.max(...q.map(v=>v[0])),y0=Math.min(...q.map(v=>v[1])),y1=Math.max(...q.map(v=>v[1])),g=.012;
 CAPAS.push({id,res,...ex,W:(x1-x0+2*g)*U,H:(y1-y0+2*g)*U,P:(x,y,z)=>[(dot([x,y,z],r)-x0+g)*U,(-dot([x,y,z],u)-y0+g)*U],fn,caras:()=>caras});}
// Figura: recorte vertical que siempre mira a la cámara. Medidas en cm alrededor de su base.
function figura(id,at,[iz,de,arr,aba],res,fn,ex={}){const e=ex.e||1;CAPAS.push({id,res,...ex,fig:{at,x0:-iz*e/100,x1:de*e/100,y0:-aba*e/100,y1:arr*e/100},W:(iz+de)*e/100*U,H:(arr+aba)*e/100*U,P:()=>[0,0],fn:()=>out.push(`<g transform="scale(${U/100*e}) translate(${iz} ${arr})">${fn()}</g>`)});}

/* ---------- piso y paredes ---------- */
const S=[];// sombras de apoyo, se pintan en el piso
plana('piso',[0,0,0],[1,0,0],[0,0,1],LX,LZ,300,()=>{
 pol([[0,0,0],[LX,0,0],[LX,0,LZ],[0,0,LZ]],'#c98a56',.1,{sin:1});
 const r=.205,dx=r*Math.sqrt(3),dz=r*1.5;for(let j=0;j*dz<LZ+.3;j++)for(let i=0;i*dx<LX+.3;i++){const cx=i*dx+(j%2)*dx/2,cz=j*dz,v=(k,q=r)=>[cx+Math.sin(k*Math.PI/6)*q,0,cz+Math.cos(k*Math.PI/6)*q];
  for(let k=0;k<6;k++){const a=k*2;pol([v(a),v(a+1,r*.866),v(a+1,r*.5),v(a,r*.32)],['#d49461','#c4804f','#e0a26a'][k%3],.6);pol([v(a+1,r*.866),v(a+2),v(a+2,r*.32),v(a+1,r*.5)],['#ca8854','#d8985f','#bc7a4a'][k%3],.6);}
  const s=[];for(let k=0;k<12;k++)s.push(v(k+1,k%2?r*.30:r*.55));pol(s,'#93502f',.8);}
 S.forEach(a=>sombra(...a));
 // alfombra
 const cx=1.98,cz=2.2,E=(q,c,w)=>{const s=[];for(let a=0;a<40;a++){const t=a/40*6.2832;s.push(P(cx+Math.cos(t)*q*.98,0,cz+Math.sin(t)*q*.92));}add(onda(s,true,.5),c,w);};sombra([[1,0,1.3],[2.96,0,1.3],[2.96,0,3.15],[1,0,3.15]],9,.3);
 for(let a=0;a<64;a++){const t=a/64*6.2832,q=e=>[cx+Math.cos(t)*e*.98,0,cz+Math.sin(t)*e*.92];lin([q(.98),q(1.05)],1.4);}
 [['#4a63c8',1,1.9],['#f3dcb6',.9,1.2],['#7f59d0',.82,1.2],['#f0913c',.58,1.2],['#f3dcb6',.46,1.1],['#3f9a78',.38,1.1]].forEach(a=>E(a[1],a[0],a[2]));
 for(let a=0;a<48;a++){const t=a/48*6.2832,q=e=>[cx+Math.cos(t)*e*.98,0,cz+Math.sin(t)*e*.92];lin([q(.62),q(.78)],2,{tinta:a%2?'#c9adff':'#6a45b8'});}
 for(let a=0;a<24;a++){const t=a/24*6.2832,q=(e,o=0)=>[cx+Math.cos(t+o)*e*.98,0,cz+Math.sin(t+o)*e*.92];pol([q(.92),q(.955,.05),q(.985),q(.955,-.05)],'#9db8ff',.8);}
 // cuaderno de dibujo
 enY(2.95,0,2.55,`<g transform="rotate(24)">`+re(0,0,24,32,'#fbf0dc',1.2)+re(-24,1,24,31,'#f3e4c8',1.2)+ra('M5 24Q12 6 19 22M8 12Q12 4 16 12',1)+ra('M-20 8H-6M-20 13H-8M-20 18H-10',.8)+p('M10 34L30 26L31 28L11 36Z','#f0913c',1)+'</g>');
});
// Canto del piso: el cuarto se ve como una maqueta cortada
volumen('losa',[1,.4,1],[[0,-.16,0,LX,.158,LZ]],120,()=>{caja(0,-.16,0,LX,.158,LZ,['#c98a56','#8a5038','#7a4632'],2);for(let i=1;i<9;i++){lin([[i*.52,-.01,LZ],[i*.52,-.15,LZ]],1);lin([[LX,-.01,i*.5],[LX,-.15,i*.5]],1);}},{antes:1});
const vent=(a,b)=>({a,b,y0:.92,y1:2.34});
function pared(L,c,der){const q=der?(u,y)=>[u,y,0]:(u,y)=>[0,y,u];
 pol([q(0,0),q(L,0),q(L,HT),q(0,HT)],c,.1,{sin:1});
 [[0,.13,'#8a5038'],[.13,.03,'#a5673a'],[HT-.2,.05,'#efd9bd'],[HT-.15,.06,'#d9bd9c'],[HT-.09,.09,'#f3e1c8']].forEach(([y,h,k])=>pol([q(0,y),q(L,y),q(L,y+h),q(0,y+h)],k,1.3));
 pol([q(0,0),q(L,0),q(L,HT),q(0,HT)],'none',2.2);
 const a=.5,b=2.02,y0=.92,y1=2.34;pol([q(a-.08,y0-.08),q(b+.08,y0-.08),q(b+.08,y1+.06),q(a-.08,y1+.06)],'#b98458',1.8);pol([q(a-.12,y0-.09),q(b+.12,y0-.09),q(b+.12,y0-.02),q(a-.12,y0-.02)],'#d59a5e',1.5);
 for(let i=0;i<9;i++){const u=rg(.3,L-.2),y=rg(.4,2.4);if(u>a-.2&&u<b+.3&&y>.7)continue;lin([q(u,y),q(u+.03,y-.02),q(u+.02,y-.06)],.8);}}
plana('muroI',[0,HT,LZ],[0,0,-1],[0,-1,0],LZ,HT,260,()=>{pared(LZ,'url(#gi)',false);
 enX(0,2.25,3.95,re(0,0,46,64,'#5b7be0',1.4)+el(23,27,17,17,'#f0b659',1)+p('M16 52L21 28H25L30 52Z','#33225a',1.1)+el(23,19,8,9.500,'#d9cfee',1.2)+ra('M16 16Q23 20 30 16M15.500 20Q23 24 30.500 20M20 10.500V27M26 10.500V27',.8)+re(6,56,34,4,'#fbf0dc',.7)+p('M18 -3H28V2H18Z','#fff6d8',.8));
 enX(0,1.45,3.9,re(0,0,24,28,'#f6ecd9',1.1)+re(2,2,20,18,'#e8904a',.8)+p('M2 20L9 10L14 15L18 11L22 20Z','#a34a5c',.8)+re(30,4,24,19,'#8fc9d8',1.1)+p('M30 23L39 10L45 17L49 13L54 23Z','#3f8a6a',.8));
 enX(0,2.2,3.36,re(0,0,20,26,'#f6ecd9',1.1)+re(2,2,16,17,'#a272ea',.8)+el(10,9,4,4,'#ffd98f',.8));});
plana('muroD',[0,HT,0],[1,0,0],[0,-1,0],LX,HT,260,()=>{pared(LX,'url(#gd)',true);
 // afiches propios: carrera, ola y concierto
 enZ(3.12,2.34,0,re(0,0,46,64,'#3f9a78',1.4)+el(23,24,15,15,'#ffe0a0',1.1)+p('M0 47Q8 34 17 42Q24 28 32 40Q38 34 46 44V64H0Z','#35688a',1.1)+p('M0 55Q10 44 20 52Q30 44 46 54V64H0Z','#2b4a7a',1)+tx(23,12,8.5,'#fbf0dc','MONTAÑA','text-anchor="middle"')+p('M18 -3H28V3H18Z','#fff6d8',.8));
 enZ(3.74,2.42,0,re(0,0,72,50,'#a34a5c',1.4)+p('M36 28L0 6V0H14ZM36 28L28 0H44ZM36 28L58 0H72V6ZM36 28L72 20V34ZM36 28L72 50H56ZM36 28L44 50H28ZM36 28L16 50H0ZM36 28L0 34V20Z','#c95a62',.01,{sin:1})+p('M20 50Q18 30 28 27Q26 12 36 12Q46 12 44 27Q54 30 52 50Z','#33225a',1.2)+re(27,17,18,5.500,'#8fd8ff',1)+tx(36,45,7.5,'#ffd98f','JUGADOR 1','text-anchor="middle"')+re(0,0,72,50,'none',1.4)+p('M4 -3L12 -1L10 5L2 3ZM60 -1L68 -3L70 3L62 5Z','#fff6d8',.8));
 enZ(3.76,1.82,0,re(0,0,20,25,'#fbf0dc',1)+re(2,2,16,16,'#5b8cff',.8)+p('M2 18L8 9L12 13L15 10L18 18Z','#33225a',.7)+re(26,3,20,25,'#fbf0dc',1)+re(28,5,16,16,'#f0913c',.8)+el(36,13,4.500,4.500,'#fff2c9',.8)+re(52,-1,20,25,'#fbf0dc',1)+re(54,1,16,16,'#a272ea',.8)+p('M56 15Q62 2 68 15Z','#4fae72',.7));});
[['I',0],['D',1]].forEach(([l,der])=>[0,1].forEach(noc=>{const a=.5,b=2.02,y0=.92,y1=2.34,q=der?(u,y)=>[u,y,0]:(u,y)=>[0,y,u];
 plana('ven'+l+(noc?'N':'D'),der?[a-.14,y1+.3,.02]:[.02,y1+.3,b+.14],der?[1,0,0]:[0,0,-1],[0,-1,0],b-a+.28,y1-y0+.32,300,()=>{sem=77+der;
  pol([q(a,y0),q(b,y0),q(b,y1),q(a,y1)],noc?'url(#cieloN)':'url(#cieloD)',1.6);
  if(noc)for(let i=0;i<22;i++){const[x,y]=P(...q(rg(a,b),rg(1.5,2.3)));add(`M${x-1.6} ${y}L${x} ${y-1.6}L${x+1.6} ${y}L${x} ${y+1.6}Z`,'#fff',0,{op:.9});}
  const s=[[0,.5],[.1,.62],[.2,.55],[.34,.8],[.46,.92],[.54,.78],[.66,.86],[.8,.6],[.92,.7],[1,.58]];pol([...s.map(([t,h])=>q(a+(b-a)*t,y0+h*.75)),q(b,y0),q(a,y0)],noc?'#7a56c8':'#f2b36e',.9);
  for(let i=0;i<13;i++){const u=a+(b-a)*i/13,h=.16+az()*.24,w=(b-a)/13*1.02;pol([q(u,y0),q(u+w,y0),q(u+w,y0+h),q(u,y0+h)],noc?['#4b3a9c','#5a45ac'][i%2]:['#d98a58','#e39c66'][i%2],.8);if(az()>.35)pol([q(u+w*.3,y0+h*.45),q(u+w*.6,y0+h*.45),q(u+w*.6,y0+h*.75),q(u+w*.3,y0+h*.75)],noc?'#ffc46b':'#fbe0a8',.5);}
  const u=(a+b)/2;pol([q(u-.025,y0),q(u+.025,y0),q(u+.025,y1),q(u-.025,y1)],noc?'#6a4a8a':'#c4936a',1.2);
  const fin=der?1.3:1.42;for(let i=0;i<9;i++){const t=y1-(y1-fin)*i/9,h=(y1-fin)/9;pol([q(a,t-h*.58),q(b,t-h*.58),q(b,t),q(a,t)],noc?['#6a59b8','#6250ae'][i%2]:['#cfa79a','#c59b90'][i%2],1);}
  pol([q(a-.01,fin-.04),q(b+.01,fin-.04),q(b+.01,fin),q(a-.01,fin)],noc?'#4a3480':'#8a5a5f',1.2);
  const z=[];for(let i=0;i<=8;i++)z.push(q(a-.1+(b-a+.2)*i/8,y1-.04-(i%2?.02:0)));pol([q(a-.1,y1+.24),...z,q(b+.1,y1+.24)],noc?'#7d3f78':'#b34a5c',1.8);for(let i=1;i<8;i++){const u=a-.1+(b-a+.2)*i/8;lin([q(u,y1+.2-az()*.08),q(u+.01,y1)],.9);}
 },{emi:.72,noche:noc});}));
volumen('pilar',[1,.4,1],[[0,0,0,.34,HT,.34]],230,()=>{caja(0,0,0,.34,HT,.34,['#fbeed8','url(#pil)','#efd3b0'],1.8);
 enX(.34,1.98,.31,re(0,0,28,34,'#5a2f2a')+re(3,3,22,28,'#f3e6cf')+tx(7.5,26,23,'#c9543f','P'));enX(.34,1.5,.29,re(1,0,20,15,'#fbeecd',1)+ra('M4 11L9 5L13 9L16 6')+re(6,20,17,13,'#ffd98f')+ra('M9 24H20M9 28H17',.8));
 enZ(.05,1.86,.34,re(0,0,25,32,'#e9a24f')+p('M3 27Q12 9 22 27Z','#a34a5c',1)+el(12.5,9,4.5,4.5,'#fff2c9',1)+re(3,27,19,2,'#5a2f2a',.7));enZ(.08,1.42,.34,re(0,0,16,20,'#f5ead8',1)+ra('M3 5H12M3 9H13M3 13H9',.8));});

/* ---------- tele y consola ---------- */
S.push([[[.2,0,.45],[.75,0,.45],[.75,0,2.1],[.2,0,2.1]]]);
volumen('mueble',[1,.42,.35],[[.03,0,.48,.5,.605,1.54]],560,()=>{const x=.04,w=.46,z0=.5,z1=2.0;
 caja(x,.0,z0,w,.58,z1-z0,MAD);caja(x-.01,.56,z0-.02,w+.03,.045,z1-z0+.04,MAD,1.8);
 enX(x+w,.55,z1-.03,[0,1,2].map(i=>re(0,1+i*16.5,36,15,'#cf9156')+re(13,7+i*16.5,10,2.5,'#6b3a24',1)).join('')+re(39,1,66,49,'#5d2f26')+re(39,1,66,8,'#43201d',.01,{sin:1})
  +['yakuza','deathstranding'].map((n,i)=>re(43+i*17,21,14,28,'#3b6fd0',1.1)+im(n,43.8+i*17,24,12.4,24.5)+re(43.8+i*17,24,12.4,24.5,'none',.8)).join('')
  +['#3fae7c','#e8703f','#8a5fd6','#f1e3c8','#4a7af0'].map((c,i)=>re(78+i*4.6,23+i%2*2,4.2,26-i%2*2,c,.9)).join('')+[0,1,2].map(i=>re(108,1+i*16.5,33,15,'#cf9156')+re(119,7+i*16.5,10,2.5,'#6b3a24',1)).join(''));},{lugar:'juegos'});
volumen('tele',[1,.42,.35],[[.2,.605,1.05,.2,.02,.45],[.24,.69,.64,.05,.72,1.22]],420,()=>{caja(.2,.605,1.05,.2,.02,.45,['#4a3f50','#2a2230','#221b28']);pol([[.29,.62,1.2],[.29,.62,1.36],[.29,.72,1.36],[.29,.72,1.2]],'#2a2230',1.2);caja(.24,.69,.64,.05,.72,1.22,['#5a4d62','#1f1826','#332a3a'],2);},{lugar:'cine'});
volumen('consola',[1,.42,.35],[[.18,.605,1.70,.22,.09,.26]],420,()=>{caja(.18,.605,1.70,.22,.09,.26,['#fbf6ff','#e2d6ec','#c4b4d2'],1.6);enX(.4,.68,1.93,ra('M3 2H14',1.3)+el(19,2.5,1.6,1.6,'#66e0a0',.8));},{lugar:'juegos'});
figura('cactus',[.34,.605,.62],[14,15,30,1],380,()=>p('M-5 0L-6 -11Q0 -14 6 -11L5 0Z','#e8703f')+p('M0 -11Q-8 -20 -12 -17Q-7 -11 0 -11Q-2 -26 2 -27Q6 -20 0 -11Q8 -22 13 -18Q9 -11 0 -11','#4fae72'));

/* ---------- ropero ---------- */
const talla=(w,h)=>{const c=w/2;return re(0,0,w,h,'#9a4c3a',1.4)+re(3,3,w-6,h-6,'#7a352a',1)+ra(`M${c} ${h-7}Q${c-1} ${h*.5} ${c} ${h*.3}M${c} ${h*.72}Q${c-w*.3} ${h*.72} ${c-w*.26} ${h*.42}Q${c-w*.18} ${h*.36} ${c-w*.13} ${h*.5}M${c} ${h*.72}Q${c+w*.3} ${h*.72} ${c+w*.26} ${h*.42}Q${c+w*.18} ${h*.36} ${c+w*.13} ${h*.5}M${c} ${h*.3}Q${c-w*.16} ${h*.24} ${c} ${h*.12}Q${c+w*.16} ${h*.24} ${c} ${h*.3}`,1.1);};
const cajon=(w,h)=>{const c=w/2,m=h/2;return re(0,0,w,h,'#9a4c3a',1.4)+re(2.5,2.5,w-5,h-5,'#7a352a',.9)+el(c,m,3.6,3.2,'#b0654a',1)+el(c,m,1.2,1.2,'#e0a24e',.7)+ra([-1,1].map(s=>`M${c+s*5} ${m}Q${c+s*w*.25} ${m-h*.28} ${c+s*w*.4} ${m}Q${c+s*w*.25} ${m+h*.28} ${c+s*5} ${m}M${c+s*w*.18} ${m}L${c+s*w*.24} ${m-h*.16}M${c+s*w*.26} ${m}L${c+s*w*.31} ${m-h*.12}`).join(''),.9);};
S.push([[[.3,0,2.05],[.9,0,2.05],[.94,0,3.25],[.3,0,3.25]]]);
volumen('ropero',[1,.4,.7],[[0,0,2.12,.6,1.98,.98],[0,1.98,2.09,.65,.05,1.04]],300,()=>{const z0=2.12,z1=3.10,X=.6,h=1.98;caja(0,0,z0,X,h,z1-z0,CAO,2);
 enX(X,h-.04,z1-.05,talla(42,50)+'<g transform="translate(45 0)">'+talla(42,50)+'</g>'+el(39,30,1.3,2.6,'#e0a24e',.8)+el(48,30,1.3,2.6,'#e0a24e',.8)+[0,1,2,3,4,5].map(i=>[0,1].map(j=>`<g transform="translate(${j*45} ${54+i*22.5})">${cajon(42,20)}</g>`).join('')).join(''));
 enZ(.07,1.78,z1,re(0,0,46,64,'#f0b659',1.4)+p('M23 40L-0 8V0H9ZM23 40L16 0H30ZM23 40L37 0H46V8ZM23 40L46 18V32ZM23 40L0 32V18Z','#e58a3e',.01,{sin:1})+el(23,26,13,13,'#fbe3a6',1)+p('M4 56Q12 38 18 47Q24 34 31 45Q37 39 42 56Z','#a34a5c',1)+p('M12 33Q23 27 34 33Q30 36 23 35.500Q16 36 12 33ZM17 32Q18 23 23 24.500Q28 23 29 32Q23 29.500 17 32Z','#5a2f2a',1)+tx(23,12,8.2,'#7a2f3a','AVENTURA','text-anchor="middle"')+re(3,57,40,4,'#7a2f3a',.01,{sin:1})+re(0,0,46,64,'none',1.4)+p('M18 -3H28V3H18Z','#fff6d8',.8));
 enZ(.1,1.02,z1,re(0,0,19,15,'#8fc9d8',1)+p('M0 15L7 6L12 11L15 8L19 15Z','#3f8a6a',.8)+re(23,3,16,20,'#f6ecd9',1)+re(25,5,12,11,'#8a5fd6',.8)+re(2,21,17,20,'#f6ecd9',1)+re(4,23,13,12,'#e8703f',.8));
 caja(0,h,z0-.03,.65,.05,z1-z0+.06,['#b0654a','#9a4c3a','#7a352a'],1.7);});
{const y=2.03,bl=(c1,c2)=>(w,h)=>re(0,0,w,h*.2,c1,.8)+re(w*.18,h*.55,w*.64,h*.38,c2,1)+[.26,.44,.62].map(t=>re(w*t,h*.45,w*.13,h*.1,c2,.8)).join(''),to=(c1,c2)=>(w,h)=>re(0,0,w*.3,h,c1,.8)+p(`M${w*.4} ${h*.9}V${h*.5}L${w*.52} ${h*.25}L${w*.64} ${h*.5}V${h*.35}L${w*.76} ${h*.15}L${w*.88} ${h*.35}V${h*.9}Z`,c2,.9);
 [['cj1',.08,y,2.16,.36,.3,.24,['#6fc3a0','#3f9a78','#2f7a60'],to('#f0b659','#f6ecd9')],['cj2',.1,y,2.42,.34,.42,.2,['#5a6ac8','#3f4aa8','#2f3888'],to('#e8703f','#8fc9f0')],['cj3',.06,y,2.64,.4,.2,.42,['#ffd07a','#e8a23e','#c07c30'],bl('#c9543f','#4a7af0')],['cj4',.1,y+.2,2.68,.32,.2,.32,['#d87a8a','#b34a62','#8c3850'],bl('#ffd07a','#6fc3a0')]].forEach(([id,x,yy,z,w,h,d,c,ic])=>volumen(id,[1,.35,.6],[[x,yy,z,w,h,d]],280,()=>{caja(x,yy,z,w,h,d,c,1.6);enX(x+w,yy+h-.02,z+d-.02,ic(d*100-4,h*100-4));}));
 figura('globo',[.36,y+.3,2.28],[9,9,17,3],280,()=>el(0,-7,6.5,6.5,'#6fb6e8',1.2)+p('M-4 -10Q0 -13 3 -9Q0 -6 -3 -7ZM1 -5Q5 -7 5 -4Q3 -1 1 -3Z','#4fae72',.7)+ra('M-7 -1Q0 3 7 -2M0 -.5V1',1.2));}

/* ---------- escritorio ---------- */
S.push([[[.5,0,.3],[2.3,0,.3],[2.32,0,1.0],[.5,0,1.0]]]);
volumen('mesa',[.55,.5,1],[[.47,.69,.03,1.76,.055,.72],[1.7,0,.1,.48,.69,.58],[.52,0,.1,.05,.69,.58]],340,()=>{const x0=.5,x1=2.2,z1=.72,h=.74;
 caja(x1-.5,0,.1,.48,h-.05,z1-.14,['#f3ead9','#eadcc8','#d8c6b0']);enZ(x1-.47,h-.09,z1-.04,[0,1,2,3].map(i=>re(0,i*15.5,42,14,'#f3e8d6')+ra(`M16 ${5+i*15.5}Q21 ${8+i*15.5} 26 ${5+i*15.5}`,1.3)).join(''));caja(x0+.02,0,.1,.05,h-.05,z1-.14,MAD);caja(x0-.03,h-.05,.03,x1-x0+.06,.055,z1,['#e2a566','#c3834a','#b57743'],1.9);
 const y=h+.005;enY(.86,y,.46,re(0,0,46,14,'#4a3f50',1.2)+[2,5.500,9].map(v=>ra(`M2 ${v+1}H44`,.8)).join('')+el(55,7,3.2,4.6,'#efe6f5',1));},{lugar:'mesa'});
[['mon1',.66],['mon2',1.22]].forEach(([id,x],i)=>{volumen(id,[.5,.3,1],[[x+.16,.745,.2,.2,.015,.16],[x,.875,.24,.52,.36,.035]],400,()=>{const w=.52,y=.745;caja(x+w/2-.1,y,.2,.2,.015,.16,['#5a4d62','#2a2230','#332a3a'],1.1);pol([[x+w/2-.025,y+.01,.275],[x+w/2+.025,y+.01,.275],[x+w/2+.025,y+.2,.275],[x+w/2-.025,y+.2,.275]],'#332a3a',1.1);caja(x,y+.13,.24,w,.36,.035,['#5a4d62','#2a2230','#2a2230'],1.8);});
 plana('pan'+(i+1),[x+.015,1.22,.277],[1,0,0],[0,-1,0],.49,.33,440,()=>enZ(x+.015,1.22,.277,i?re(0,0,49,33,'#3a2f6e',1.4)+re(0,0,7,33,'#574a9c',.6)+re(11,4,34,25,'#f3ecff',.8)+p('M14 26L22 11L29 22L33 17L41 26Z','#ff9d42',.8)+el(36,10,3.5,3.5,'#4fd68a',.8)+[5,10,15,20].map(v=>re(2,v,3,3,'#c9bff0',.5)).join('')
  :re(0,0,49,33,'#2b3fa0',1.4)+p('M0 21L9 13L16 19L25 9L36 20L42 15L49 21V33H0Z','#6a45c8',.8)+p('M0 27H12V23H20V27H49V33H0Z','#4fae72',.8)+[[15,16],[27,20],[33,20]].map(([a,b])=>re(a,b,3,3,'#ffd98a',.6)).join('')+p('M22 27V22H25V20H28V27Z','#ff7a4a',.7)+tx(3,6,4,'#fff','x 3')+tx(46,6,4,'#fff','100','text-anchor="end"')),{emi:.95});});
volumen('torre',[.8,.4,1],[[1.9,.745,.12,.24,.5,.42]],340,()=>{caja(1.9,.745,.12,.24,.5,.42,['#5a4d62','#3a3044','#4a3f56'],1.7);enX(2.14,1.215,.5,re(4,3,28,40,'#241a3a',1)+[11,23,35].map(v=>el(18,v,5,5,'#9a6ff5',1)+el(18,v,2,2,'#241a3a',.7)).join(''));});
figura('taza',[1.3,.745,.52],[6,9,18,2],340,()=>re(-3.500,-8,7,8,'#5b8cff')+ra('M3.500 -6.500Q7 -6 6 -3.500Q5.500 -1.500 3.500 -2',1.3)+ra('M-1 -10Q-3 -13 0 -15M2 -10Q0 -13 3 -16',.7));
figura('flexo',[.56,.745,.32],[12,24,55,4],340,()=>el(0,-1,7,2.2,'#3f9a78')+ra('M0 -2L-6 -24L10 -42',2.6)+p('M4 -44Q12 -52 19 -45L22 -34L8 -34Z','#4fae8a')+el(15,-34,7,2,'#ffe7b0',.9));
S.push([[[1.0,0,1.0],[1.6,0,1.0],[1.62,0,1.55],[1.0,0,1.55]],9,.35]);
figura('silla',[1.32,0,1.22],[37,37,126,3],330,()=>ra('M0 -10V-32',5)+[-24,-13,0,14,25].map((a,i)=>p(`M-1.500 -11L${a-1.5} ${[-6,-2,0,-2,-6][i]}H${a+1.5}L1.500 -11Z`,'#3a3044',1.1)+el(a,[-4,0,2,0,-4][i],2.3,2.3,'#241a2e',1)).join('')+p('M-25 -36Q0 -30 25 -36L23 -46H-23Z','#5a4884',1.6)+ra('M-24 -42Q-31 -46 -30 -60M24 -42Q31 -46 30 -60',2.4)+p('M-34 -62H-25V-59H-34ZM25 -62H34V-59H25Z','#2b2333',1.2)
 +p('M-19 -44Q-25 -66 -23 -92Q-22 -101 -14 -106Q-12 -122 -8 -123H8Q12 -122 14 -106Q22 -101 23 -92Q25 -66 19 -44Q0 -39 -19 -44Z','#5a4884',1.9)+p('M-12 -46Q-15 -76 -11 -103Q0 -106 11 -103Q15 -76 12 -46Q0 -43 -12 -46Z','#7d5cc8',1.3)+p('M-7 -108H7V-112Q0 -114 -7 -112Z','#f0913c',1)+ra('M-19 -60Q-20 -80 -17 -96M19 -60Q20 -80 17 -96',1)+p('M-16 -103Q-26 -99 -27 -84Q-29 -62 -26 -52Q-21 -48 -17 -53Q-14 -46 -7 -50Q-3 -56 -4 -72Q-2 -92 4 -105Q-6 -100 -16 -103Z','#e8854a',1.6)+ra('M-20 -92Q-22 -72 -20 -58M-12 -94Q-13 -74 -11 -56M-26 -78Q-23 -74 -22 -66',1),{silla:1});

/* ---------- biblioteca ---------- */
S.push([[[2.4,0,.2],[3.2,0,.2],[3.16,0,.6],[2.34,0,.6]]]);
const VE=['#4fae72','#3f9a6a','#78c98a'],hoja=(x,y,l,a,i)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${l})">${p('M0 2C-6 -2 -6 -10 0 -17C6 -10 6 -2 0 2Z',VE[i%3],1.1)}${ra('M0 1V-12',.7)}</g>`;
volumen('librero',[.3,.32,1],[[2.32,0,0,.76,1.74,.33]],600,()=>{const x0=2.32,x1=3.08,D=.33,h=1.74;caja(x0,0,0,x1-x0,h,D,MAD,2);const cs=['#c9543f','#4a63c8','#3f9a78','#f0b659','#8a5fd6','#f1e3c8','#e8803f','#35688a','#b34a72'];let j=0;
 [1.3,.88,.47,.06].forEach((y,f)=>{const hh=.375;pol([[x0+.045,y,D],[x1-.045,y,D],[x1-.045,y+hh,D],[x0+.045,y+hh,D]],'#6b372b',1.4);pol([[x0+.045,y+hh-.06,D],[x1-.045,y+hh-.06,D],[x1-.045,y+hh,D],[x0+.045,y+hh,D]],'#4d2620',.1,{sin:1});
  let s='',u=1;const cv=[['boxer',22],['hclw',4],['muscle',38],['beauty',12]][f];while(u<62){if(u>=cv[1]&&!cv[2]){cv[2]=1;s+=im(cv[0],u,-27,18,26.5)+re(u,-27,18,26.5,'none',1.3);u+=19.5;continue;}
   if(az()>.87&&u<46){let q=0;for(let i=0;i<3;i++){const g=rg(3,4.5);s+=re(u+rg(0,2),-q-g,15,g,cs[j++%9],1.1);q+=g;}u+=18;continue;}
   const g=rg(3.2,5.4),a=rg(21,31),c=cs[j++%9];if(u+g>66)break;s+=re(u,-a,g,a,c,1.2)+re(u+.7,-a+1.5,.8,a-3,'#fff',0,{op:.35})+ra(`M${u} ${-a*.82}H${u+g}M${u} ${-a*.74}H${u+g}`,.7);u+=g+.2;}
  enZ(x0+.05,y+.005,D,s);});},{lugar:'libros'});
figura('potus',[2.5,1.74,.18],[26,28,60,46],330,()=>p('M-9 -13H9L7 0H-7Z','#e0733f')+[[-9,-30,-40],[-3,-38,-10],[5,-36,18],[11,-28,46],[-14,-20,-75],[15,-18,78],[1,-28,4]].map(([a,b,g],i)=>ra(`M0 -13Q${a*.3} ${b*.6} ${a} ${b}`,1.3)+hoja(a,b,.95,g,i)).join('')+[[8,-8,110],[11,2,160],[9,12,200],[12,22,165],[9,31,195]].map(([a,b,g],i)=>hoja(a,b,.6,g,i)).join(''));
figura('camara',[2.88,1.74,.2],[16,16,25,2],330,()=>re(-14,-4,26,4,'#4a63c8')+re(-12,-8,23,4,'#e8803f')+p('M-10 -8V-19H-5L-3 -22H4L6 -19H10V-8Z','#4a3f56')+el(0,-13.5,4.3,4.3,'#8fb4d8')+el(0,-13.5,2,2,'#241a2e',.8)+re(-9,-18,4,2,'#f0b659',.7));

/* ---------- velador y cama ---------- */
S.push([[[3.1,0,.2],[3.6,0,.2],[3.56,0,.55],[3.1,0,.55]]]);S.push([[[3.35,0,.3],[LX,0,.3],[LX,0,2.75],[3.35,0,2.7]],14,.5]);
volumen('velador',[.4,.6,1],[[3.13,0,.04,.32,.55,.34]],260,()=>{caja(3.13,0,.04,.32,.55,.34,CAO,1.7);enZ(3.15,.5,.38,re(0,0,28,16,'#9a4c3a',1.2)+el(14,8,2,2,'#e0a24e',.8)+re(0,19,28,28,'#9a4c3a',1.2)+el(5,33,1.6,2.2,'#e0a24e',.8));});
figura('lampara',[3.28,.55,.2],[14,14,38,3],300,()=>el(0,-1,6,1.8,'#e0a24e')+ra('M0 -2V-17',2.6)+p('M-6 -35H6L12 -16H-12Z','#ffd08a',1.5)+ra('M-2 -34L-4 -17M3 -34L5 -17',.7),{emiN:1});
volumen('cabecera',[.4,.4,1],[[3.5,0,.02,1.2,1.02,.09]],240,()=>{caja(3.5,0,.02,1.2,1.02,.09,CAO,1.9);enZ(3.54,.98,.11,re(0,0,53,40,'#9a4c3a',1.3)+re(4,4,45,32,'#7a352a',1)+re(58,0,53,40,'#9a4c3a',1.3)+re(62,4,45,32,'#7a352a',1)+ra('M26 32Q24 18 26 10M26 26Q14 26 16 16M26 26Q38 26 36 16M84 32Q82 18 84 10M84 26Q72 26 74 16M84 26Q96 26 94 16',1.1));});
volumen('cama',[.55,.75,1],[[3.52,.06,.12,1.16,.5,2.42]],300,()=>{const x0=3.52,X=4.68,z0=.12,Z=2.54,Y=.56;caja(x0,.06,z0,X-x0,.2,Z-z0,CAO,1.8);caja(x0+.01,.24,z0,X-x0-.02,.31,Z-z0-.02,['#fbf0dc','#eadcc8','#f3e4cc'],1.5);
 // almohadas
 [[3.6,.52],[4.12,.5]].forEach(([x,w],i)=>pol([[x,Y,.2],[x+w*.5,Y+.02,.16],[x+w,Y,.2],[x+w+.02,Y,.42],[x+w,Y,.62],[x+w*.5,Y,.66],[x,Y,.62],[x-.02,Y,.42]],i?'#c9d8ff':'#fdf6e8',1.6));
 // colcha con caída a los pies y al costado
 const o=(n,a,b,f)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n,i));const pt=[[x0,Y,.72],[X,Y,.7],...o(9,.7,Z,(z,i)=>[X+.001,.2+(i%2?.05:0),z]),...o(6,X,x0,(x,i)=>[x,.15+(i%2?.05:0),Z])];pol(pt,'#4a6fd0',2.1);
 out.push(`<clipPath id="col"><path d="${onda(pt.map(q=>P(...q)),true,0)}"/></clipPath><g clip-path="url(#col)">`);
 for(let i=0;i<4;i++)for(let j=0;j<6;j++){const x=x0+i*.29,z=.72+j*.3;if((i+j)%2)pol([[x,Y,z],[x+.29,Y,z],[x+.29,Y,z+.3],[x,Y,z+.3]],'#eef0fa',.9);else{const s=[];for(let a=0;a<12;a++)s.push([x+.145+Math.cos(a/12*6.283)*.075,Y,z+.15+Math.sin(a/12*6.283)*.075]);pol(s,'#8fb0f0',.9);}}
 for(let i=0;i<4;i+=2)pol([[x0+i*.29,.0,Z],[x0+i*.29+.29,.0,Z],[x0+i*.29+.29,Y,Z],[x0+i*.29,Y,Z]],'#6f90e0',.9);for(let j=0;j<6;j+=2)pol([[X,0,.72+j*.3],[X,0,1.02+j*.3],[X,Y,1.02+j*.3],[X,Y,.72+j*.3]],'#3f5fc0',.9);
 out.push('</g>');lin([[x0,Y,Z],[X,Y,Z]],1.5);lin([[X,Y,.7],[X,Y,Z]],1.5);[3.75,4.05,4.4].forEach(x=>lin([[x,Y-.03,Z],[x+.02,.25,Z]],1.2));[1.1,1.6,2.1].forEach(z=>lin([[X,Y-.03,z],[X,.28,z+.02]],1.2));[[[3.6,Y,1.0],[3.8,Y,1.1],[4.0,Y,1.02]],[[4.2,Y,1.9],[4.4,Y,2.0],[4.6,Y,1.9]]].forEach(q=>lin(q,1.3));
 // manta naranja doblada a los pies
 const m=[[x0,Y+.002,1.96],[X,Y+.002,1.92],[X,.3,1.93],[X,.33,2.42],[X,Y+.002,2.4],[x0,Y+.002,2.44]];pol(m,'#f0913c',1.9);[2.02,2.3].forEach(z=>pol([[x0,Y+.002,z],[X,Y+.002,z-.03],[X,Y+.002,z+.05],[x0,Y+.002,z+.08]],'#f6dcae',1));pol([[x0,Y+.002,2.16],[X,Y+.002,2.13],[X,Y+.002,2.2],[x0,Y+.002,2.23]],'#b34a5c',1);});
function rizo(cx,cy,a,b,n){let d='';for(let i=0;i<=n;i++){const t=i/n*6.2832,r=1+.06*Math.sin(i*2.7),x=cx+Math.cos(t)*a*r,y=cy+Math.sin(t)*b*r;d+=i?`Q${f1(cx+Math.cos(t-Math.PI/n)*a*1.17)} ${f1(cy+Math.sin(t-Math.PI/n)*b*1.2)} ${f1(x)} ${f1(y)}`:`M${f1(x)} ${f1(y)}`;}return d+'Z';}
[['perro1',3.98,1.05,1,1,'#e0573f'],['perro2',4.2,1.62,1.12,-1,'#4fae72']].forEach(([id,x,z,e,v,col])=>figura(id,[x,.56,z],[40,40,34,7],320,()=>{const r=[];for(let i=0;i<16;i++){const t=az()*6.28,q=Math.sqrt(az()),u=Math.cos(t)*q*17,w=-13+Math.sin(t)*q*7.5;r.push(`M${f1(u)} ${f1(w)}q2.5 -3 4 0q-.5 2.5 -2.5 1.5`);}
 return `<g transform="scale(${v} 1)">`+(PASA==='color'?'<ellipse rx="30" ry="5" cy="0" fill="#3a1626" opacity=".4" filter="url(#b2)"/>':'')+p(rizo(0,-12,24,12.5,17),'#51445a',1.7)+p(rizo(-4,-17,14,6,11),'#6a5a76',.01,{sin:1})+ra(r.join(''),1)+p('M13 -2Q24 3 28 -5Q27 -9 21 -7Q17 -5 12 -7Z','#41354a',1.4)+p(rizo(-19,-9,10,8.5,11),'#5c4e66',1.6)+p('M-28 -8Q-35 -7 -34 -3Q-30 0 -23 -1Z','#74647e',1.4)+el(-33.5,-4.8,1.7,1.4,'#1a1220',.6)+ra('M-25 -8.5Q-23 -6.8 -21 -8',1.5)+p('M-15 -15Q-7 -16 -7 -7Q-8 -1 -12 -2Q-17 -6 -15 -15Z','#3a2f42',1.4)+p('M-12.5 -2Q-9 1.5 -4 .5L-5 -2Q-8 -1.5 -11 -4Z',col,.9)+'</g>';},{e,perro:1}));

/* ---------- cosas del piso ---------- */
S.push([[[.95,0,1.75],[1.3,0,1.75],[1.3,0,1.95],[.95,0,1.95]],5,.35]);S.push([[[2.5,0,.75],[2.85,0,.75],[2.85,0,1.0],[2.5,0,1.0]],5,.35]);
figura('mando',[1.02,0,1.72],[36,16,24,3],400,()=>ra('M-10 -7C-24 -10 -18 -20 -34 -20',1.2)+p('M-11 -3C-14 -10 -10 -13 -6 -11.5H6C10 -13 14 -10 11 -3C10 0 7 0 5.5 -4H-5.5C-7 0 -10 0 -11 -3Z','#f6eefc',1.5)+ra('M-7 -10v4M-9 -8h4',1)+el(6,-9,1.1,1.1,'#e8703f',.6)+el(8.5,-7.5,1.1,1.1,'#4fae72',.6)+el(-3,-6,1.6,1.6,'#3a3044',.8)+el(3,-6,1.6,1.6,'#3a3044',.8),{lugar:'juegos'});
figura('pila',[2.68,0,.88],[16,17,21,2],280,()=>re(-13,-5,26,5,'#3f9a78',1.2)+re(-11,-9.5,23,4.5,'#e8803f',1.2)+re(-12,-14,22,4.5,'#4a63c8',1.2)+re(-10,-18,21,4,'#f1e3c8',1.2)+ra('M-13 -3.5H9M-12 -12.5H7',.7));
[['pesa1',.98,2.42,20],['pesa2',.86,2.2,-6]].forEach(([id,x,z,g])=>figura(id,[x,0,z],[18,18,16,8],280,()=>`<g transform="rotate(${g})">`+re(-8,-6,16,2.6,'#c9b8d8',1)+[-13,-9.5,7,10.5].map((v,i)=>p(`M${v} ${i%3?-10.5:-9}h3v${i%3?11:8}h-3Z`,'#5f4d74',1.1)).join('')+'</g>'));
[['tenis1',1.2,3.3,-8],['tenis2',1.45,3.42,12]].forEach(([id,x,z,g])=>figura(id,[x,0,z],[17,17,18,6],280,()=>`<g transform="rotate(${g})">`+p('M-13 0V-4H13V0Q0 2 -13 0Z','#fbf0dc',1.2)+p('M-13 -4Q-14 -13 -8 -13Q-5 -9 0 -9Q6 -7 12 -6Q14 -5 13 -4Z','#4a63c8',1.4)+p('M9 -6.5Q14 -6 13 -4H7Z','#fbf0dc',.8)+ra('M-3 -9.5L-1 -6.5M0 -9L2 -6M3 -8L4.5 -5.5',1)+'</g>'));
figura('radio',[1.98,0,2.15],[33,33,46,4],600,()=>(PASA==='color'?'<ellipse rx="31" ry="4" cy="-1" fill="#3a1626" opacity=".4" filter="url(#b2)"/>':'')+p('M-27 -24Q0 -27 27 -24L29 -4Q0 1 -29 -4Z','#5b7be0',1.8)+p('M-29 -4Q0 1 29 -4L28.5 -9Q0 -4 -28.5 -9Z','#3f58b0',.01,{sin:1})+el(-18,-14,7.5,7.5,'#33225a',1.3)+el(-18,-14,3.5,3.5,'#8a78c8',1)+el(18,-14,7.5,7.5,'#33225a',1.3)+el(18,-14,3.5,3.5,'#8a78c8',1)+re(-7,-16,14,8,'#2a1f4a',1)+tx(0,-10.5,4.2,'#7dffb0','CD 01','text-anchor="middle"')
 +p('M-15 -25Q0 -30 15 -25Q14 -20 0 -19.5Q-14 -20 -15 -25Z','#d9cfee',1.2)+el(0,-24.5,11,3.2,'#f3f0ff',1)+p('M0 -24.5L9 -26.3A11 3.2 0 0 1 10.5 -23.7Z','#f0b659',.01,{sin:1})+p('M0 -24.5L-9 -22.7A11 3.2 0 0 1 -10.8 -25Z','#78c9e8',.01,{sin:1})+el(0,-24.5,2,.8,'#e8703f',.7)+p('M-14 -27Q-13 -42 0 -42Q13 -42 14 -27Q0 -31 -14 -27Z','#a9bcf5',1.4)+ra('M-9 -30Q-6 -38 2 -39',.8)+ra('M-24 -25Q-24 -35 -16 -35M24 -25Q24 -35 16 -35',2),{lugar:'musica'});
figura('audif',[2.5,0,2.4],[42,18,22,12],420,()=>ra('M-9 -4C-11 -18 11 -20 10 -5',4.2)+p('M-9 -4C-11 -18 11 -20 10 -5','none',2,{tinta:'#f0913c'})+el(-9,-3,3.8,5,'#f0913c',1.3)+el(10,-4,3.8,5,'#f0913c',1.3)+el(-8,-3,2,3.6,'#33225a',.9)+el(9,-4,2,3.6,'#33225a',.9)+ra('M-9 2Q-18 8 -26 2Q-32 -3 -38 -2',1.2),{lugar:'musica'});
[['cd1',1.52,2.62,'#e8703f',-14],['cd2',1.4,2.4,'#f3e6cf',10]].forEach(([id,x,z,c,g])=>figura(id,[x,0,z],[12,12,11,6],420,()=>`<g transform="rotate(${g})">`+re(-8,-6,16,8,c,1.2)+el(0,-2,3.4,1.7,'#d9d2f5',.8)+'</g>',{lugar:'musica'}));
S.push([[[.4,0,3.35],[.95,0,3.35],[.95,0,3.9],[.4,0,3.9]]]);
figura('planta',[.66,0,3.62],[62,64,118,3],280,()=>[[-24,-58,-44],[-8,-80,-12],[14,-74,14],[28,-54,42],[-34,-36,-70],[36,-34,66],[-14,-62,-24],[8,-56,10],[22,-40,38],[-20,-40,-46],[2,-90,2]].map(([a,b,g],i)=>ra(`M0 -26Q${a*.25} ${b*.65} ${a} ${b}`,1.7)+hoja(a,b+3,1.45,g,i)).join('')+p('M-17 -28H17L12 0H-12Z','#7a56c8',1.7)+p('M-19 -34H19V-26H-19Z','#9474dc',1.6)+ra('M-11 -20Q0 -16 13 -20M-10 -12Q0 -8 11 -12',.9));

['#ffd98a','#ff9d42','#7fe8a8','#8fb4ff','#d0a2ff'].forEach((c,i)=>figura('bomb'+i,[0,0,0],[6,6,4,14],300,()=>re(-1.200,-2,2.400,3,'#3a3044',.9)+p('M0 1C4 3 4 7.500 0 10C-4 7.500 -4 3 0 1Z',c,1.3)+ra('M-1.500 4q-.8 1.500 0 3',.8,{}),{emiN:1,suelta:1}));

/* ---------- salida ---------- */
const G=(i,a,b,c,d,...k)=>`<linearGradient id="${i}" x1="${a}" y1="${b}" x2="${c}" y2="${d}">${k.map((q,j)=>`<stop offset="${j/(k.length-1)}" stop-color="${q}"/>`).join('')}</linearGradient>`;
const dz=(s,e,f)=>`<filter id="m${s}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="2" seed="${s}"/><feDisplacementMap in="SourceGraphic" scale="${e}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
const DEF=[2,5,9,14].map(b=>`<filter id="b${b}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${b}"/></filter>`).join('')+G('gi',1,0,0,0,'#f6e0bd','#f0cfa5','#e6bb94')+G('gd',0,0,1,0,'#f6dfbc','#f3d3a9','#eabf98')+G('pil',0,0,0,1,'#fbe9cd','#eccaa4')+G('cieloD',0,0,0,1,'#fff0c4','#ffdf96','#ffc46f')+G('cieloN',0,0,0,1,'#3448c0','#8a5fe0','#ff8fc4')+dz(3,4,.02)+dz(8,5,.026);
window.lista=()=>CAPAS.map(c=>({id:c.id,W:c.W,H:c.H,res:c.res,emi:c.emi||0,emiN:c.emiN||0,noche:c.noche,lugar:c.lugar,silla:c.silla,perro:c.perro,antes:c.antes,suelta:c.suelta,fig:c.fig,q:c.fig?null:c.caras().map(q=>q.map(v=>[...v,...c.P(...v).map((n,i)=>n/(i?c.H:c.W))]))}));
window.mostrar=i=>{const c=CAPAS[i],k=c.res/U,w=Math.round(c.W*k),h=Math.round(c.H*k);out=[];P=c.P;sem=101+i*37;c.fn();document.body.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${c.W} ${c.H}" style="position:absolute;left:0;top:0;width:${w}px;height:${h}px"><defs>${DEF}</defs><g ${/^(ven|pan)/.test(c.id)?'':`filter="url(#m${Q.get('s')||3})"`}>${out.join('')}</g></svg>`;return[w,h];};
document.fonts.load('700 20px "Space Grotesk"').then(()=>document.body.dataset.listo=1);
