"""Taie o bucată mică din harta întreagă, pentru testele pe emulator.
python3 -I tools/topo-map/cut.py romania-topo.pmtiles bucata.pmtiles vest,sud,est,nord"""
import sys
from pmtiles.reader import MmapSource, Reader
from pmtiles.tile import Compression, TileType, zxy_to_tileid
from pmtiles.writer import Writer
import math

src, out, box = sys.argv[1:4]
w, s, e, n = map(float, box.split(','))


def at(lon, lat, z):
    k = 2 ** z
    return int((lon + 180) / 360 * k), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * k)


r = Reader(MmapSource(open(src, 'rb')))
h = r.header()
tiles = []
# plăcile de țară întreagă sunt mari și testele nu se uită de acolo
MIN = 11
for z in range(MIN, h['max_zoom'] + 1):
    (x0, y0), (x1, y1) = at(w, n, z), at(e, s, z)
    tiles += [(zxy_to_tileid(z, x, y), z, x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]
with open(out, 'wb') as f:
    to = Writer(f)
    for i, z, x, y in sorted(tiles):
        d = r.get(z, x, y)
        if d:
            to.write_tile(i, d)
    to.finalize({'tile_type': TileType.MVT, 'tile_compression': Compression.GZIP, 'min_zoom': MIN, 'max_zoom': h['max_zoom'], 'min_lon_e7': int(w * 1e7), 'min_lat_e7': int(s * 1e7), 'max_lon_e7': int(e * 1e7), 'max_lat_e7': int(n * 1e7), 'center_zoom': 12, 'center_lon_e7': int((w + e) / 2 * 1e7), 'center_lat_e7': int((s + n) / 2 * 1e7)}, r.metadata())
