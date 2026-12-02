import json, urllib.request, urllib.parse
B="https://cpudgiapp.bangkok.go.th/arcgis/rest/services/ROAD/ROAD_BMA/MapServer/{}/query"
def near(x,y,d=0.0006):
    out=[]
    for L in (0,1,2):
        p=dict(geometry=f"{x-d},{y-d},{x+d},{y+d}",geometryType="esriGeometryEnvelope",inSR=4326,spatialRel="esriSpatialRelIntersects",outFields="*",returnGeometry="false",f="json")
        d_=json.loads(urllib.request.urlopen(urllib.request.Request(B.format(L)+"?"+urllib.parse.urlencode(p),headers={"User-Agent":"gm-research/0.1"}),timeout=60).read())
        for f in d_.get("features",[]):
            a=f["attributes"]; name=next((a[k] for k in a if "NAME" in k.upper() and a[k]),None)
            out.append((L,name,a.get("ROAD_WIDTH"),a.get("SURFACE_WIDTH"),a.get("PAVEMENT_LEFT"),a.get("PAVEMENT_RIGHT")))
    return out
print("fields:",[f["name"] for f in json.loads(urllib.request.urlopen(urllib.request.Request("https://cpudgiapp.bangkok.go.th/arcgis/rest/services/ROAD/ROAD_BMA/MapServer/1?f=json",headers={"User-Agent":"gm-research/0.1"}),timeout=60).read())["fields"]][:25])
for label,(y,x) in {"cand B / Soi 22 west edge":(13.73252,100.56495),"cand C service lane":(13.73809,100.56539)}.items():
    print(label); [print("  ",r) for r in near(x,y)]
