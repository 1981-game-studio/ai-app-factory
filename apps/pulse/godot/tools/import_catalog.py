"""Convert reviewed stellar/line data into a deterministic game catalog.
Input JSON: {"constellations":[{"id":"Cyg","stars":[{"name":"...","ra":20.0,"dec":40.0,"mag":1.0}],"edges":[[0,1]]}],"source":"...","license":"..."}
RA in hours, declination in degrees. Input must be independently reviewed.
"""
import json
import math
import sys
from pathlib import Path

def generate(data):
    if not data.get("source") or not data.get("license"):
        raise ValueError("source and license required")
    result = {}
    for item in data["constellations"]:
        key = item["id"]
        if key in result:
            raise ValueError("duplicate constellation: " + key)
        stars = item["stars"]
        if not stars:
            raise ValueError("empty stars: " + key)
        for star in stars:
            ra, dec, mag = (float(star[k]) for k in ("ra", "dec", "mag"))
            if not all(map(math.isfinite, (ra, dec, mag))) or not 0 <= ra < 24 or not -90 <= dec <= 90:
                raise ValueError("invalid stellar coordinates: " + key)
        for a, b in item["edges"]:
            if not 0 <= a < len(stars) or not 0 <= b < len(stars) or a == b:
                raise ValueError("invalid edge: " + key)
        result[key] = {"stars": stars, "edges": item["edges"],
                       "levels": [min(10, 1 + i * 9 // max(1, len(stars)-1)) for i in range(len(stars))]}
    if len(result) != 88:
        raise ValueError("expected 88 constellations")
    return {"source": data["source"], "license": data["license"], "chapters": result}

if __name__ == "__main__":
    source, destination = map(Path, sys.argv[1:])
    destination.write_text(json.dumps(generate(json.loads(source.read_text(encoding="utf-8"))), ensure_ascii=False, sort_keys=True, indent=2)+"\n", encoding="utf-8")
