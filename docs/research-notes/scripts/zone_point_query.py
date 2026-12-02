import json, sys, urllib.request, urllib.parse
base="https://cpudgiapp.bangkok.go.th/arcgis/rest/services/GI_Platform/BMAGI_Planing/MapServer/1/query"
pts={"asok_east_N":(100.5615,13.7378),"soi31_N":(100.5665,13.7352),"phromphong_S":(100.5695,13.7302),"soi39_inner":(100.5735,13.7365),"soi23_inner":(100.5625,13.7420)}
for name,(x,y) in pts.items():
    q=urllib.parse.urlencode(dict(geometry=f"{x},{y}",geometryType="esriGeometryPoint",inSR=4326,spatialRel="esriSpatialRelIntersects",outFields="LUP_ZONE,LUP_SUBZON,LUP_FAR,LUP_OSR",returnGeometry="false",f="json"))
    req=urllib.request.Request(base+"?"+q,headers={"User-Agent":"gm-research/0.1"})
    raw=urllib.request.urlopen(req,timeout=30).read()
    try: d=json.loads(raw); print(name,[f["attributes"] for f in d.get("features",[])] or d)
    except Exception: print(name,"NONJSON",raw[:200])
