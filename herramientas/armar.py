"""python3 herramientas/armar.py carpeta: une pintura y tinta de cada capa y las acomoda en láminas para js/esquina.js"""
import json,sys,numpy as np
from PIL import Image
d,out=sys.argv[1],sys.argv[2];L=json.load(open(d+'/capas.json'));rng=np.random.default_rng(4)
TINTA=np.array([.19,.09,.16],np.float32)
def ruido(h,w,n,a):
    r=rng.random((h//n+3,w//n+3));im=np.asarray(Image.fromarray((r*255).astype('uint8')).resize(((w//n+3)*n,(h//n+3)*n),Image.BICUBIC),np.float32)/255
    return ((im[:h,:w]-.5)*2*a)[...,None]
piezas=[]
for c in L:
    A=[np.asarray(Image.open(f"{d}/{c['id']}-{m}.png").convert('RGBA'),np.float32)/255 for m in('color3','linea3','linea8')]
    base,l1,l2=A;h,w=base.shape[:2];pap=1+ruido(h,w,60,.035)+ruido(h,w,9,.03)+ruido(h,w,1,.02) if not c['id'].startswith('pan') else 1
    a=base[...,3:];rgb=np.clip(base[...,:3]*pap,0,1)
    t=np.clip(l1[...,3:]*(1-l1[...,:3].mean(2,keepdims=True))*.86+l2[...,3:]*(1-l2[...,:3].mean(2,keepdims=True))*.36,0,.95)
    if not c['id'].startswith('pan'):t=np.clip(t*(1+ruido(h,w,10,.2)),0,.95)
    al=np.maximum(a,t);al=1-(1-a)*(1-t);col=(rgb*a*(1-t)+TINTA*t)/np.maximum(al,1e-4)
    piezas.append((c,np.dstack([col,al])))
# láminas de 2048
N=2048;hojas=[];orden=sorted(piezas,key=lambda p:-p[1].shape[0]);sitio={}
def nueva():hojas.append({'im':np.zeros((N,N,4),np.float32),'f':[],'y':2})
for c,im in orden:
    h,w=im.shape[:2];ok=False
    for k,H in enumerate(hojas):
        for f in H['f']:
            if h<=f['h'] and f['x']+w+4<=N:pos=(k,f['x'],f['y']);f['x']+=w+4;ok=True;break
        if ok:break
        if H['y']+h+4<=N and w+4<=N:H['f'].append({'x':2+w+4,'y':H['y'],'h':h});pos=(k,2,H['y']);H['y']+=h+4;ok=True;break
    if not ok:nueva();H=hojas[-1];H['f'].append({'x':2+w+4,'y':2,'h':h});pos=(len(hojas)-1,2,2);H['y']+=h+4
    k,x,y=pos
    for ex in(2,1,0):  # borde repetido para que no se filtre la vecina
        g=np.pad(im,((ex,ex),(ex,ex),(0,0)),'edge') if c['id'] in('piso','muroI','muroD') or c['emi'] else np.pad(im,((ex,ex),(ex,ex),(0,0)));hojas[k]['im'][y-ex:y+h+ex,x-ex:x+w+ex]=g
    sitio[c['id']]=[k,x/N,y/N,w/N,h/N]
tot=0;import os
for k,H in enumerate(hojas):
    ult=int(min(N,(max(f['y']+f['h'] for f in H['f'])+3)));im=H['im']
    # color bajo lo transparente, para que los bordes no se oscurezcan
    rgb=im[...,:3].copy();m=im[...,3:]>.02;rgb=np.where(m,rgb,TINTA)
    Image.fromarray((np.clip(np.dstack([rgb,im[...,3]]),0,1)*255+.5).astype('uint8'),'RGBA').save(f'{out}/lamina{k}.webp',quality=86,method=5);s=os.path.getsize(f'{out}/lamina{k}.webp');tot+=s;print(k,ult,s)
r=lambda v:round(v,4);J=[]
for c in L:
    J.append({k:v for k,v in dict(id=c['id'],s=[r(v) for v in sitio[c['id']]],emi=c['emi'] or None,emiN=c['emiN'] or None,noche=c.get('noche'),lugar=c.get('lugar'),silla=c.get('silla'),perro=c.get('perro'),suelta=c.get('suelta'),antes=c.get('antes'),fig=c.get('fig') and {'at':c['fig']['at'],**{k:r(c['fig'][k]) for k in('x0','x1','y0','y1')}},q=c['q'] and [[[r(n) for n in v] for v in q] for q in c['q']]).items() if v is not None})
json.dump({'laminas':len(hojas),'capas':J},open(out+'/capas.json','w'),separators=(',',':'));print('total KB',tot/1024,'json',os.path.getsize(out+'/capas.json'))
