import sys, math, xml.etree.ElementTree as ET
root=ET.parse(sys.argv[1]).getroot()
nodes={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in root.iter('node')}
def m(a,b):
    lat0=math.radians((a[0]+b[0])/2); return math.hypot((a[1]-b[1])*111320*math.cos(lat0),(a[0]-b[0])*110574)
def seg_d(p,a,b):  # point-segment distance in local metres
    lat0=math.radians(p[0]); f=lambda q:((q[1]-p[1])*111320*math.cos(lat0),(q[0]-p[0])*110574)
    A,B=f(a),f(b); vx,vy=B[0]-A[0],B[1]-A[1]; L=vx*vx+vy*vy
    t=0 if L==0 else max(0,min(1,-(A[0]*vx+A[1]*vy)/L)); x,y=A[0]+t*vx,A[1]+t*vy; return math.hypot(x,y)
plotB=[(13.73252,100.56539)]
ways=[]
for w in root.iter('way'):
    t={k.get('k'):k.get('v') for k in w.findall('tag')}
    if t.get('railway')=='platform' or (t.get('public_transport')=='platform' and t.get('railway')):
        pts=[nodes[nd.get('ref')] for nd in w.findall('nd') if nd.get('ref') in nodes]
        if len(pts)>1: ways.append((t.get('name','?'),w.get('id'),pts))
print("platform ways in extract:",len(ways))
for name,wid,pts in ways:
    d=min(seg_d(plotB[0],a,b) for a,b in zip(pts,pts[1:]))
    print(f"{d:7.0f} m  way/{wid}  {name}")
