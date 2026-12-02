import json, math, urllib.request, urllib.parse
BASE="https://cpudgiapp.bangkok.go.th/arcgis/rest/services/GI_Platform/BMAGI_Planing/MapServer/1/query"
def q(geom, gtype):
    p=dict(geometry=json.dumps(geom),geometryType=gtype,inSR=4326,outSR=4326,spatialRel="esriSpatialRelIntersects",
           outFields="LUP_SUBZON,LUP_FAR,LUP_OSR",returnGeometry="true",f="geojson")
    r=urllib.request.Request(BASE+"?"+urllib.parse.urlencode(p),headers={"User-Agent":"gm-research/0.1"})
    return json.loads(urllib.request.urlopen(r,timeout=60).read())
def to_m(pt, lat0):  # local equirectangular metres (fine at plot scale)
    return ((pt[0])*111320*math.cos(math.radians(lat0)), pt[1]*110574)
def area(ring): return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(ring,ring[1:]+ring[:1])))/2
def clip(subject, clipper):  # Sutherland–Hodgman; clipper must be convex CCW
    def inside(p,a,b): return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>=0
    def inter(p,q,a,b):
        x1,y1=p;x2,y2=q;x3,y3=a;x4,y4=b
        d=(x1-x2)*(y3-y4)-(y1-y2)*(x3-x4); t=((x1-x3)*(y3-y4)-(y1-y3)*(x3-x4))/d
        return (x1+t*(x2-x1),y1+t*(y2-y1))
    out=subject
    for a,b in zip(clipper,clipper[1:]+clipper[:1]):
        inp,out=out,[]
        for i,p in enumerate(inp):
            prev=inp[i-1]
            if inside(p,a,b):
                if not inside(prev,a,b): out.append(inter(prev,p,a,b))
                out.append(p)
            elif inside(prev,a,b): out.append(inter(prev,p,a,b))
        if not out: break
    return out
x0,x1,y0,y1=100.5625,100.5665,13.7360,13.7380   # rectangle straddling the P5-3 / Y10-4 boundary (from GIS bboxes)
rect=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]  # CCW
lat0=(y0+y1)/2
# centroid sample
c=q({"x":(x0+x1)/2,"y":(y0+y1)/2},"esriGeometryPoint")
print("centroid ->",[f["properties"]["LUP_SUBZON"] for f in c["features"]])
poly={"rings":[[list(p) for p in rect+[rect[0]]]]}
res=q(poly,"esriGeometryPolygon")
R=[to_m(p,lat0) for p in rect]; total=area(R)
for f in res["features"]:
    g=f["geometry"]; polys=g["coordinates"] if g["type"]=="Polygon" else [pp for pp in g["coordinates"]]
    rings=[polys[0]] if g["type"]=="Polygon" else [pp[0] for pp in polys]
    a=sum(area(clip([to_m(p,lat0) for p in ring[:-1]],R) or [(0,0)]) for ring in rings)  # outer rings only (holes ignored in this probe)
    print(f["properties"]["LUP_SUBZON"],f["properties"]["LUP_FAR"],f["properties"]["LUP_OSR"],f"{a:,.0f} m2 = {100*a/total:.1f}% of {total:,.0f} m2")
