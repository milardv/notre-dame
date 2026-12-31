# Projette OSM dans le repère de la cathédrale : x vers le chevet, y vers le sud, origine au milieu de la façade.
import json, math, sys
d=json.load(open(sys.argv[1])); out=sys.argv[2]
LAT,LON=48.85293,2.34990
kx=math.cos(math.radians(LAT))*111320; ky=111195
P={}
for e in d['elements']:
    if e['type']=='way' and 'geometry' in e: P[e['id']]=e
en=lambda g:[((p['lon']-LON)*kx,(p['lat']-LAT)*ky) for p in g]
# axe : du milieu entre tours vers le centre du choeur
def cen(i):
    q=en(P[i]['geometry'])[:-1]; xs=[a for a,_ in q]; ys=[b for _,b in q]; return (min(xs)+max(xs))/2,(min(ys)+max(ys))/2
n,s=cen(201754180),cen(201611269)
mx,my=(n[0]+s[0])/2,(n[1]+s[1])/2
ax,ay=n[1]-s[1],-(n[0]-s[0]); L=math.hypot(ax,ay); ax/=L; ay/=L   # perpendiculaire à la ligne des tours
if ax<0: ax,ay=-ax,-ay
def loc(p): 
    dx,dy=p[0]-mx,p[1]-my; return (dx*ax+dy*ay, dx*ay-dy*ax)
f=[loc(p) for p in en(P[201611269]['geometry'])+en(P[201754180]['geometry'])]
x0=min(a for a,_ in f)
res=[]
for e in d['elements']:
    g=[]
    if e['type']=='way' and 'geometry' in e: g=[en(e['geometry'])]
    elif e['type']=='node': g=[[((e['lon']-LON)*kx,(e['lat']-LAT)*ky)]]
    elif e['type']=='relation': g=[en([p for p in m['geometry'] if p]) for m in e['members'] if m.get('geometry') and m.get('role')in('outer','')]
    for r in g:
        r=[loc(p) for p in r]; res.append(dict(id=e['id'],t=e.get('tags',{}),p=[[round(a-x0,2),round(b,2)] for a,b in r]))
json.dump(res,open(out,'w')); print('axe',math.degrees(math.atan2(ay,ax)),len(res))
